using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Sonivo.Api.Auth;
using Sonivo.Application.Abstractions;
using Sonivo.Domain.Notifications;
using Sonivo.Domain.Tenancy;
using Sonivo.Infrastructure.Identity;

namespace Sonivo.Api.Endpoints.V1.Auth;

internal static class AuthEndpoints
{
    internal static void MapCsrfEndpoint(this RouteGroupBuilder v1)
    {
        v1.MapGet("/auth/csrf", (HttpContext http, IAntiforgery antiforgery) =>
        {
            var tokens = antiforgery.GetAndStoreTokens(http);
            return Results.Ok(new { token = tokens.RequestToken });
        })
        .WithName("GetCsrfToken")
        .AllowAnonymous();
    }

    internal static void MapAuthEndpoints(this RouteGroupBuilder v1, ILogger logger)
    {
        v1.MapPost("/auth/register", async (
            RegisterRequest request,
            UserManager<ApplicationUser> users,
            IEmailSender email,
            IPublicOrigin origin,
            CancellationToken cancellationToken) =>
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
            {
                return Results.Problem(
                    detail: "Email and password are required.",
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Validation failed");
            }

            var user = new ApplicationUser
            {
                Id = Guid.NewGuid(),
                UserName = request.Email.Trim(),
                Email = request.Email.Trim(),
                DisplayName = string.IsNullOrWhiteSpace(request.DisplayName)
                    ? null
                    : request.DisplayName.Trim()
            };

            var result = await users.CreateAsync(user, request.Password);
            if (!result.Succeeded)
            {
                var duplicate = result.Errors.Any(e =>
                    e.Code is "DuplicateUserName" or "DuplicateEmail");
                return Results.Problem(
                    detail: string.Join(" ", result.Errors.Select(e => e.Description)),
                    statusCode: duplicate ? StatusCodes.Status409Conflict : StatusCodes.Status400BadRequest,
                    title: duplicate ? "Conflict" : "Validation failed");
            }

            // T-AU-01: register never signs in; it mails a confirmation link
            // best-effort (mailed=false degrades to the login resend affordance).
            // Register-409 contract UNCHANGED (ADR-0038).
            var mailed = false;
            try
            {
                var token = await users.GenerateEmailConfirmationTokenAsync(user);
                mailed = await VerificationMail.TrySendConfirmationAsync(
                    email, origin, logger, user.Email!, token, cancellationToken);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Verification email could not be sent (best-effort).");
            }

            return Results.Created($"/api/v1/auth/me", new
            {
                id = user.Id,
                email = user.Email,
                displayName = user.DisplayName,
                emailConfirmed = user.EmailConfirmed,
                mailed
            });
        })
        .WithName("Register")
        .AllowAnonymous()
        .RequireRateLimiting("auth-register");

        v1.MapPost("/auth/login", async (
            LoginRequest request,
            UserManager<ApplicationUser> users,
            SignInManager<ApplicationUser> signInManager) =>
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
            {
                return Results.Problem(
                    detail: "Email and password are required.",
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Validation failed");
            }

            var user = await users.FindByEmailAsync(request.Email.Trim());
            if (user is null)
            {
                // SECURITY-AUDIT-2026-10 (A1): burn a password-hash verification so a
                // missing account is not measurably faster than a wrong password, and
                // return the IDENTICAL 401 shape as bad credentials.
                AuthUniformity.BurnPasswordVerification(users, request.Password);
                return Results.Problem(
                    detail: "Invalid email or password.",
                    statusCode: StatusCodes.Status401Unauthorized,
                    title: "Unauthorized");
            }

            // T-AU-02 (ADR-0038 S2): PasswordSignInAsync signs the app session
            // itself, except when 2FA is enabled — then it stores only the temp 2FA
            // cookie (TwoFactorUserIdScheme, NOT the app cookie) and reports
            // RequiresTwoFactor. The second step completes the session.
            var result = await signInManager.PasswordSignInAsync(
                user,
                request.Password,
                isPersistent: request.RememberMe,
                lockoutOnFailure: true);

            if (result.IsLockedOut)
            {
                logger.LogWarning(
                    "Security event: account lockout (login). UserId: {UserId}",
                    user.Id);
                // SECURITY-AUDIT-2026-10 (A1): lockout must not reveal account
                // existence — same 401 shape as bad credentials.
                return Results.Problem(
                    detail: "Invalid email or password.",
                    statusCode: StatusCodes.Status401Unauthorized,
                    title: "Unauthorized");
            }

            if (result.IsNotAllowed)
            {
                // T-AU-01 (Q-AU-1): unverified mailbox denied with the IDENTICAL
                // 401 status/title/detail as bad credentials — no new oracle.
                //
                // Identity returns NotAllowed before checking the password for an
                // unconfirmed account. Mirror its lockout handling around this
                // credential check so failed attempts still consume the account's
                // normal lockout budget, while a locked account never receives the
                // verification marker.
                var lockoutEnabled = users.SupportsUserLockout
                    && await users.GetLockoutEnabledAsync(user);
                var passwordMatched = false;
                if (!await users.IsLockedOutAsync(user))
                {
                    passwordMatched = await users.CheckPasswordAsync(user, request.Password);
                    if (lockoutEnabled)
                    {
                        var lockoutUpdate = passwordMatched
                            ? await users.ResetAccessFailedCountAsync(user)
                            : await users.AccessFailedAsync(user);
                        passwordMatched &= lockoutUpdate.Succeeded;
                    }

                    // A concurrent failed attempt may have locked the account while
                    // the password hash was being verified.
                    if (passwordMatched && await users.IsLockedOutAsync(user))
                    {
                        passwordMatched = false;
                    }
                }

                var extensions = passwordMatched && !user.EmailConfirmed
                    ? new Dictionary<string, object?>
                    {
                        ["reason"] = "email_unverified",
                    }
                    : null;

                return Results.Problem(
                    detail: "Invalid email or password.",
                    statusCode: StatusCodes.Status401Unauthorized,
                    title: "Unauthorized",
                    extensions: extensions);
            }

            if (result.RequiresTwoFactor)
            {
                // 2FA presence is visible only AFTER a correct password (standard,
                // documented S2 decision — no oracle for unauthenticated callers).
                return Results.Ok(new { requiresTwoFactor = true });
            }

            if (!result.Succeeded)
            {
                return Results.Problem(
                    detail: "Invalid email or password.",
                    statusCode: StatusCodes.Status401Unauthorized,
                    title: "Unauthorized");
            }

            return Results.Ok(ApiEndpointHelpers.ToUserResponse(user));
        })
        .WithName("Login")
        .AllowAnonymous()
        .RequireRateLimiting("auth-login");

        // ADR-0047: members without an email sign in as handle@slug. The handle and the
        // group id are resolved separately; this endpoint never consults the email column,
        // so a handle can never collide with a real address. Unknown slug/handle and wrong
        // password return the same 401, and an unknown identifier burns a password hash so
        // the response time does not reveal whether the account exists.
        v1.MapPost("/auth/login/handle/{slug}", async (
            string slug,
            HandleLoginRequest request,
            UserManager<ApplicationUser> users,
            SignInManager<ApplicationUser> signInManager,
            IGroupStore groups,
            IMembershipStore memberships,
            IGroupDatabaseScope databaseScope,
            IGroupDataOperation groupDataOperation,
            IConfiguration configuration,
            CancellationToken cancellationToken) =>
        {
            if (!configuration.GetValue("Features:ManagedAccounts", false))
            {
                return Results.NotFound();
            }

            if (string.IsNullOrWhiteSpace(request.Handle) || string.IsNullOrWhiteSpace(request.Password))
            {
                return Results.Problem(
                    detail: "Identificador y contraseña son obligatorios.",
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Validation failed");
            }

            var normalized = MembershipHandles.Normalize(request.Handle);
            var lookup = normalized is null || string.IsNullOrWhiteSpace(slug)
                ? (UserId: (Guid?)null, GroupId: (Guid?)null)
                : await groupDataOperation.ExecuteInTransactionAsync(async operationToken =>
                {
                    await databaseScope.SetHandleLoginLookupAsync(slug, normalized, operationToken);
                    var group = await groups.GetBySlugAsync(slug.Trim(), operationToken);
                    if (group is null)
                    {
                        return (UserId: (Guid?)null, GroupId: (Guid?)null);
                    }

                    var membership = await memberships.GetByHandleAsync(group.Id, normalized, operationToken);
                    return (UserId: membership?.UserId, GroupId: group.Id);
                }, cancellationToken);
            var user = lookup.UserId is { } userId
                ? await users.FindByIdAsync(userId.ToString("D"))
                : null;

            if (user is null)
            {
                AuthUniformity.BurnPasswordVerification(users, request.Password);
                return AuthUniformity.InvalidLogin();
            }

            var result = await signInManager.PasswordSignInAsync(
                user,
                request.Password,
                isPersistent: request.RememberMe,
                lockoutOnFailure: true);

            if (result.IsLockedOut)
            {
                logger.LogWarning(
                    "Security event: account lockout (handle login). UserId: {UserId}", user.Id);
                return Results.Problem(
                    detail: "Account temporarily locked.",
                    statusCode: StatusCodes.Status401Unauthorized,
                    title: "Unauthorized");
            }

            if (result.RequiresTwoFactor)
            {
                return Results.Ok(new { requiresTwoFactor = true });
            }

            if (!result.Succeeded)
            {
                logger.LogWarning(
                    "Security event: failed handle login. GroupId: {GroupId}", lookup.GroupId);
                return AuthUniformity.InvalidLogin();
            }

            return Results.Ok(ApiEndpointHelpers.ToUserResponse(user, handle: normalized));
        })
        .WithName("HandleLogin")
        .AllowAnonymous()
        .RequireRateLimiting("auth-login-handle");


        v1.MapGet("/auth/me", async (ClaimsPrincipal principal, UserManager<ApplicationUser> users) =>
        {
            if (principal.Identity?.IsAuthenticated != true)
            {
                return Results.Unauthorized();
            }

            var appUser = await users.GetUserAsync(principal);
            if (appUser is null)
            {
                return Results.Unauthorized();
            }

            return Results.Ok(ApiEndpointHelpers.ToUserResponse(appUser));
        })
        .WithName("GetCurrentUser")
        .RequireAuthorization();

        v1.MapGet("/auth/sessions", async (
            ClaimsPrincipal principal,
            HttpContext http,
            UserManager<ApplicationUser> users,
            IdentitySessionRegistry registry,
            CancellationToken cancellationToken) =>
        {
            var user = await users.GetUserAsync(principal);
            if (user is null)
            {
                return Results.Unauthorized();
            }

            var authentication = await http.AuthenticateAsync(IdentityConstants.ApplicationScheme);
            string? currentSessionId = null;
            authentication.Properties?.Items.TryGetValue(IdentitySessionRegistry.SessionIdProperty, out currentSessionId);
            var sessions = await registry.ListAsync(user.Id, currentSessionId, DateTimeOffset.UtcNow, cancellationToken);
            return Results.Ok(sessions);
        })
        .WithName("ListIdentitySessions")
        .RequireAuthorization();

        v1.MapPost("/auth/sessions/{sessionKey}/revoke", async (
            string sessionKey,
            ClaimsPrincipal principal,
            UserManager<ApplicationUser> users,
            IdentitySessionRegistry registry,
            CancellationToken cancellationToken) =>
        {
            var user = await users.GetUserAsync(principal);
            if (user is null)
            {
                return Results.Unauthorized();
            }

            var revoked = await registry.RevokeAsync(user.Id, sessionKey, cancellationToken);
            return revoked ? Results.NoContent() : Results.NotFound();
        })
        .WithName("RevokeIdentitySession")
        .RequireAuthorization();

        // ADR-0053 addendum: profile display name edit ("Editar perfil"). Cookie + antiforgery
        // (unsafe method, so the global CSRF middleware applies); no AuthZ/session change.
        v1.MapPatch("/auth/me", async (
            UpdateProfileRequest request,
            ClaimsPrincipal principal,
            UserManager<ApplicationUser> users) =>
        {
            var appUser = await users.GetUserAsync(principal);
            if (appUser is null)
            {
                return Results.Unauthorized();
            }

            var displayName = request.DisplayName?.Trim();
            if (string.IsNullOrWhiteSpace(displayName) || displayName.Length > 200)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["displayName"] = new[] { "Display name is required and must be 200 characters or fewer." }
                });
            }

            appUser.DisplayName = displayName;
            var result = await users.UpdateAsync(appUser);
            if (!result.Succeeded)
            {
                return Results.ValidationProblem(
                    result.Errors.GroupBy(e => e.Code).ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray()));
            }

            return Results.Ok(ApiEndpointHelpers.ToUserResponse(appUser));
        })
        .WithName("UpdateCurrentUser")
        .RequireAuthorization();

        // ADR-0047: a temporary credential must be replaced before any other API call.
        v1.MapPost("/auth/change-password", async (
            ChangePasswordRequest request,
            ClaimsPrincipal principal,
            UserManager<ApplicationUser> users,
            SignInManager<ApplicationUser> signInManager,
            IAccountAuditStore audit,
            INotificationStore notifications,
            INotificationPublisher publisher,
            HttpContext http,
            IdentitySessionRegistry sessions,
            IClock clock,
            CancellationToken cancellationToken) =>
        {
            var appUser = await users.GetUserAsync(principal);
            if (appUser is null)
            {
                return Results.Unauthorized();
            }

            var newPassword = request.NewPassword ?? string.Empty;
            var result = await users.ChangePasswordAsync(appUser, request.CurrentPassword ?? string.Empty, newPassword);
            if (!result.Succeeded)
            {
                // SECURITY-AUDIT-2026-10 (A5): a stolen session must not get unlimited
                // password guesses — count failures toward the shared lockout budget.
                await users.AccessFailedAsync(appUser);
                return Results.ValidationProblem(
                    result.Errors.GroupBy(e => e.Code).ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray()));
            }

            await users.ResetAccessFailedCountAsync(appUser);

            if (appUser.MustChangePassword)
            {
                appUser.MustChangePassword = false;
                await users.UpdateAsync(appUser);
            }

            await audit.AddAsync(
                AccountAudit.Create(
                    AccountAudit.ActionPasswordChanged,
                    clock.UtcNow,
                    actorUserId: appUser.Id,
                    targetUserId: appUser.Id),
                cancellationToken);
            await audit.SaveChangesAsync(cancellationToken);

            // Account-scoped security notification.
            await notifications.AddAsync(
                Notification.Create(
                    appUser.Id,
                    NotificationScope.Account,
                    Notification.KindPasswordChanged,
                    clock.UtcNow,
                    actorUserId: appUser.Id),
                cancellationToken);
            await notifications.SaveChangesAsync(cancellationToken);
            await publisher.PublishAsync(appUser.Id, Notification.KindPasswordChanged, null, cancellationToken);

            var authentication = await http.AuthenticateAsync(IdentityConstants.ApplicationScheme);
            string? currentSessionId = null;
            authentication.Properties?.Items.TryGetValue(IdentitySessionRegistry.SessionIdProperty, out currentSessionId);
            await sessions.RevokeOtherSessionsAsync(appUser.Id, currentSessionId, cancellationToken);

            // Rotate the session cookie so the new security stamp is honoured.
            await signInManager.RefreshSignInAsync(appUser);

            return Results.Ok(new { ok = true });
        })
        .WithName("ChangePassword")
        .RequireAuthorization()
        .RequireRateLimiting("auth-change-password");

        v1.MapPost("/auth/logout", async (
            ClaimsPrincipal principal,
            HttpContext http,
            UserManager<ApplicationUser> users,
            IdentitySessionRegistry sessions,
            SignInManager<ApplicationUser> signInManager,
            CancellationToken cancellationToken) =>
        {
            try
            {
                var user = await users.GetUserAsync(principal);
                var authentication = await http.AuthenticateAsync(IdentityConstants.ApplicationScheme);
                string? currentSessionId = null;
                authentication.Properties?.Items.TryGetValue(IdentitySessionRegistry.SessionIdProperty, out currentSessionId);
                if (user is not null)
                {
                    await sessions.RevokeCurrentAsync(user.Id, currentSessionId, cancellationToken);
                }
            }
            finally
            {
                await signInManager.SignOutAsync();
            }

            return Results.NoContent();
        })
        .WithName("Logout")
        .RequireAuthorization();

        // T-AU-01 (Q-AU-2): single-use expiring DataProtection tokens via UserManager.
        // Invalid/expired/unknown → 400 with the frozen Spanish copy.
        v1.MapPost("/auth/confirm-email", async (
            ConfirmEmailRequest request,
            UserManager<ApplicationUser> users) =>
        {
            var email = request.Email?.Trim();
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(request.Token))
            {
                return Results.Problem(
                    detail: "Enlace expirado o inválido — solicita uno nuevo",
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Bad Request");
            }

            var user = await users.FindByEmailAsync(email);
            if (user is null)
            {
                return Results.Problem(
                    detail: "Enlace expirado o inválido — solicita uno nuevo",
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Bad Request");
            }

            var result = await users.ConfirmEmailAsync(user, request.Token);
            if (!result.Succeeded)
            {
                return Results.Problem(
                    detail: "Enlace expirado o inválido — solicita uno nuevo",
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Bad Request");
            }

            // Rotate the stamp so the token is single-use (reuse → 400).
            await users.UpdateSecurityStampAsync(user);
            return Results.Ok(new { emailConfirmed = true });
        })
        .WithName("ConfirmEmail")
        .AllowAnonymous()
        .RequireRateLimiting("auth-confirm");

        // T-AU-01 (Q-AU-2): ALWAYS 202 — silent for unknown/already-confirmed emails
        // (no oracle), per-email 60 s cooldown, best-effort mail (no mailed flag).
        v1.MapPost("/auth/resend-confirmation", async (
            ResendConfirmationRequest request,
            UserManager<ApplicationUser> users,
            IEmailSender email,
            IPublicOrigin origin,
            VerificationThrottle throttle,
            CancellationToken cancellationToken) =>
        {
            var normalized = request.Email?.Trim() ?? string.Empty;
            if (!string.IsNullOrWhiteSpace(normalized) && throttle.TryClaim("resend:" + normalized))
            {
                var user = await users.FindByEmailAsync(normalized);
                if (user is not null && !user.EmailConfirmed)
                {
                    var token = await users.GenerateEmailConfirmationTokenAsync(user);
                    await VerificationMail.TrySendConfirmationAsync(
                        email, origin, logger, user.Email!, token, cancellationToken);
                }
            }

            return Results.Accepted("/api/v1/auth/resend-confirmation", new { accepted = true });
        })
        .WithName("ResendConfirmation")
        .AllowAnonymous()
        .RequireRateLimiting("auth-resend");

        // T-AU-01 (Q-AU-2): ALWAYS 202 — silent for unknown emails (no oracle),
        // best-effort mail (no mailed flag). L4 (SECURITY-AUDIT-2026-09): per-email
        // 60 s cooldown (distinct "forgot:" namespace so it never blocks resend).
        v1.MapPost("/auth/forgot-password", async (
            ForgotPasswordRequest request,
            UserManager<ApplicationUser> users,
            IEmailSender email,
            IPublicOrigin origin,
            VerificationThrottle throttle,
            CancellationToken cancellationToken) =>
        {
            var normalized = request.Email?.Trim() ?? string.Empty;
            if (!string.IsNullOrWhiteSpace(normalized) && throttle.TryClaim("forgot:" + normalized))
            {
                var user = await users.FindByEmailAsync(normalized);
                if (user is not null)
                {
                    var token = await users.GeneratePasswordResetTokenAsync(user);
                    await VerificationMail.TrySendPasswordResetAsync(
                        email, origin, logger, user.Email!, token, cancellationToken);
                }
            }

            return Results.Accepted("/api/v1/auth/forgot-password", new { accepted = true });
        })
        .WithName("ForgotPassword")
        .AllowAnonymous()
        .RequireRateLimiting("auth-forgot");

        // T-AU-01 (Q-AU-2): single-use reset via security-stamp rotation.
        // Invalid/expired/unknown → 400 with the frozen Spanish copy.
        v1.MapPost("/auth/reset-password", async (
            ResetPasswordRequest request,
            UserManager<ApplicationUser> users,
            IAccountAuditStore audit,
            IGroupDataOperation groupDataOperation,
            IClock clock,
            CancellationToken cancellationToken) =>
        {
            var email = request.Email?.Trim();
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(request.Token))
            {
                return Results.Problem(
                    detail: "Enlace expirado o inválido — solicita uno nuevo",
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Bad Request");
            }

            var user = await users.FindByEmailAsync(email);
            if (user is null)
            {
                return Results.Problem(
                    detail: "Enlace expirado o inválido — solicita uno nuevo",
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Bad Request");
            }

            var result = await users.ResetPasswordAsync(user, request.Token, request.NewPassword ?? string.Empty);
            if (!result.Succeeded)
            {
                if (result.Errors.All(e => e.Code == "InvalidToken"))
                {
                    return Results.Problem(
                        detail: "Enlace expirado o inválido — solicita uno nuevo",
                        statusCode: StatusCodes.Status400BadRequest,
                        title: "Bad Request");
                }

                return Results.Problem(
                    detail: string.Join(" ", result.Errors.Select(e => e.Description)),
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Validation failed");
            }

            // A successful reset proves control of the mailbox: mark it confirmed so the
            // account can sign in. ADR-0047: it also makes a managed account self-owned.
            var managed = user.ManagedByGroupId is not null || user.MustChangePassword;
            user.EmailConfirmed = true;
            if (managed)
            {
                user.ManagedByGroupId = null;
                user.MustChangePassword = false;
            }

            await users.UpdateAsync(user);

            if (managed)
            {
                await groupDataOperation.ExecuteAsUserAsync(
                    user.Id,
                    async operationToken =>
                    {
                        await audit.AddAsync(
                            AccountAudit.Create(AccountAudit.ActionLinked, clock.UtcNow, targetUserId: user.Id),
                            operationToken);
                        await audit.SaveChangesAsync(operationToken);
                        return true;
                    },
                    cancellationToken);
            }

            return Results.Ok(new { passwordReset = true });
        })
        .WithName("ResetPassword")
        .AllowAnonymous()
        .RequireRateLimiting("auth-reset");
    }
}
