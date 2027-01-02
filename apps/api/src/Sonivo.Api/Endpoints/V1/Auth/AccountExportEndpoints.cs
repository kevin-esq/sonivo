using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Routing;
using Sonivo.Application.Tenancy;
using Sonivo.Infrastructure.Identity;

namespace Sonivo.Api.Endpoints.V1.Auth;

internal static class AccountExportEndpoints
{
    internal static void MapAccountExportEndpoint(this RouteGroupBuilder v1)
    {
        v1.MapGet("/auth/export", async (
            ClaimsPrincipal principal,
            UserManager<ApplicationUser> users,
            ExportOwnDataHandler handler,
            CancellationToken cancellationToken) =>
        {
            var appUser = await users.GetUserAsync(principal);
            if (appUser is null)
            {
                return Results.Unauthorized();
            }

            var email = appUser.Email is { } mail && mail.EndsWith("@managed.invalid", StringComparison.Ordinal)
                ? null
                : appUser.Email;
            var export = await handler.HandleAsync(
                new ExportOwnDataQuery(
                    appUser.Id,
                    email,
                    appUser.DisplayName,
                    appUser.EmailConfirmed,
                    appUser.MustChangePassword,
                    appUser.ManagedByGroupId),
                cancellationToken);
            var bytes = JsonSerializer.SerializeToUtf8Bytes(
                export, new JsonSerializerOptions(JsonSerializerDefaults.Web) { WriteIndented = true });
            return Results.File(bytes, "application/json", "sonivo-mis-datos.json");
        })
        .WithName("ExportOwnData")
        .RequireAuthorization()
        .RequireRateLimiting("export");
    }
}
