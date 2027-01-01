using Sonivo.Infrastructure.Tenancy;
using Amazon.S3;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Options;
using Sonivo.Application.Abstractions;
using Sonivo.Application.Billing;
using Sonivo.Application.Realtime;
using Sonivo.Domain.Billing.Payments;
using Sonivo.Infrastructure.Blobs;
using Sonivo.Infrastructure.Identity;
using Sonivo.Infrastructure.Notifications;
using Sonivo.Infrastructure.Payments;
using Sonivo.Infrastructure.Persistence;
using Sonivo.Infrastructure.Realtime;
using Sonivo.Infrastructure.Whisper;

namespace Sonivo.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Connection string 'Default' is not configured.");

        var useInMemory = configuration.GetValue("UseInMemoryDatabase", false);

        services.AddScoped<GroupChangeInterceptor>();
        services.AddScoped<BillingWriteInterceptor>();
        services.AddScoped<RlsRuntimePrincipalStartupVerifier>();
        services.AddScoped<IGroupDatabaseScope, EfGroupDatabaseScope>();
        services.AddScoped<IGroupDataOperation, EfGroupDataOperation>();
        // Default no-op real-time transport; the API replaces it with SignalR.
        services.TryAddScoped<IGroupNotifier, NoopGroupNotifier>();
        services.AddDbContext<SonivoDbContext>((sp, options) =>
        {
            // Cross-user real time: one interceptor broadcasts group data changes.
            options.AddInterceptors(sp.GetRequiredService<GroupChangeInterceptor>());
            if (string.Equals(configuration["Payments:Provider"], "stripe", StringComparison.OrdinalIgnoreCase))
                options.AddInterceptors(sp.GetRequiredService<BillingWriteInterceptor>());
            if (useInMemory)
            {
                options.UseInMemoryDatabase(
                    configuration["InMemoryDatabaseName"] ?? "sonivo-inmemory");
            }
            else
            {
                options.UseNpgsql(connectionString);
            }
        });

        services.AddDataProtection()
            .SetApplicationName("Sonivo")
            .PersistKeysToDbContext<SonivoDbContext>();

        services
            .AddIdentityCore<ApplicationUser>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 8;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireUppercase = true;
                options.Password.RequireNonAlphanumeric = false;
                options.Lockout.AllowedForNewUsers = true;
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
                options.SignIn.RequireConfirmedEmail = true;
            })
            .AddRoles<IdentityRole<Guid>>()
            .AddEntityFrameworkStores<SonivoDbContext>()
            .AddSignInManager()
            .AddDefaultTokenProviders();

        services.AddSingleton<IClock, SystemClock>();
        services.AddScoped<IGroupStore, EfGroupStore>();
        services.AddScoped<IGroupOperationLock, EfGroupOperationLock>();
        services.AddScoped<IGroupBrandingStore, EfGroupBrandingStore>();
        services.AddScoped<IAccountAuditStore, EfAccountAuditStore>();
        services.AddScoped<IMembershipStore, EfMembershipStore>();
        services.AddScoped<IGroupOwnershipTransferStore, EfGroupOwnershipTransferStore>();
        services.AddScoped<IGroupAuditStore, EfGroupAuditStore>();
        services.AddScoped<INotificationStore, EfNotificationStore>();
        services.AddScoped<IGroupRoleStore, EfGroupRoleStore>();
        services.AddScoped<IResourceGrantStore, EfResourceGrantStore>();
        services.AddScoped<IGroupReportStore, EfGroupReportStore>();
        services.AddScoped<IInvitationStore, EfInvitationStore>();
        services.AddScoped<ISongStore, EfSongStore>();
        services.AddScoped<ISongCatalogStore, EfSongCatalogStore>();
        services.AddScoped<ISongFavoriteStore, EfSongFavoriteStore>();
        services.AddScoped<IArrangementStore, EfArrangementStore>();
        services.AddScoped<IResourceStore, EfResourceStore>();
        // T-R2-04: R2 configured (all four R2__* values present) → R2 singleton,
        // else the filesystem fallback (local dev without creds, CI).
        // Values are never logged (see Program.cs startup line).
        services.Configure<R2Options>(configuration.GetSection(R2Options.SectionName));
        services.Configure<BlobsOptions>(configuration.GetSection(BlobsOptions.SectionName));
        if (R2Options.IsConfigured(configuration))
        {
            services.AddSingleton<IAmazonS3>(sp =>
                R2BlobStore.CreateClient(sp.GetRequiredService<IOptions<R2Options>>().Value));
            services.AddSingleton<R2BlobStore>();
            services.AddScoped<IBlobStore>(sp => sp.GetRequiredService<R2BlobStore>());
            services.AddScoped<IBlobKeyLister>(sp => sp.GetRequiredService<R2BlobStore>());
        }
        else
        {
            services.AddSingleton<FileSystemBlobStore>();
            services.AddScoped<IBlobStore>(sp => sp.GetRequiredService<FileSystemBlobStore>());
            services.AddScoped<IBlobKeyLister>(sp => sp.GetRequiredService<FileSystemBlobStore>());
        }
        services.AddScoped<IPurgeLedger, BlobPurgeLedger>();
        services.Configure<PurgeSafetyOptions>(configuration.GetSection(PurgeSafetyOptions.SectionName));
        services.AddScoped<IGroupPurger, GroupPurger>();
        services.AddScoped<LegacyGroupCleanupProcessor>();
        services.AddHostedService<GroupPurgeReplayWorker>();
        services.AddScoped<ISetlistStore, EfSetlistStore>();
        services.AddScoped<IEventStore, EfEventStore>();
        services.AddScoped<ITaskStore, EfTaskStore>();
        services.AddScoped<IWebhookEventStore, EfWebhookEventStore>();
        services.AddScoped<IEventGroupResolver, EfEventGroupResolver>();
        services.AddScoped<IUserDirectory, EfUserDirectory>();
        services.AddScoped<IEventNotifier, EventNotifier>();
        services.AddScoped<IManagedAccountNotifier, ManagedAccountNotifier>();
        services.AddScoped<IUnitOfWork, EfUnitOfWork>();
        services.AddSingleton<IPublicOrigin, ConfigurationPublicOrigin>();
        // ADR-0068: provider-agnostic transport, selected by Email:Transport.
        // "api" (HTTP JSON) is required on hosts that block outbound SMTP
        // (serverless free tiers block 25/465/587); "smtp" is the default.
        var emailTransport = configuration["Email:Transport"];
        if (string.Equals(emailTransport, "api", StringComparison.OrdinalIgnoreCase))
        {
            services.AddHttpClient<IEmailSender, ApiEmailSender>();
        }
        else
        {
            services.AddSingleton<IEmailSender, SmtpEmailSender>();
        }
        // ADR-0073 §9.13: provider-agnostic payments. "manual" (default) is the
        // invoice-based flow with no gateway; "sandbox" is a signed test gateway.
        // Secrets come from configuration only and are never logged.
        var paymentsProvider = configuration["Payments:Provider"];
        if (string.Equals(paymentsProvider, "stripe", StringComparison.OrdinalIgnoreCase))
        {
            services.AddSingleton<StripeBillingGateway>();
            services.AddSingleton<IPaymentProvider>(sp => sp.GetRequiredService<StripeBillingGateway>());
            services.AddScoped<StripeBillingService>();
            services.AddScoped<IBillingService>(sp => sp.GetRequiredService<StripeBillingService>());
            services.AddScoped<IBillingAdministrationService, BillingAdministrationService>();
            services.AddScoped<IBillingPolicy, BillingProjection>();
            services.AddHostedService<BillingWorker>();
        }
        else if (string.Equals(paymentsProvider, "sandbox", StringComparison.OrdinalIgnoreCase))
        {
            services.AddSingleton<IPaymentProvider>(_ => new SandboxPaymentProvider(
                configuration["Payments:WebhookSecret"] ?? string.Empty,
                configuration["Payments:CheckoutBaseUrl"] ?? string.Empty));
        }
        else
        {
            services.AddSingleton<IPaymentProvider, ManualPaymentProvider>();
        }

        // ADR-0032: Whisper config has no secrets; the fake transcriber replaces
        // IAudioTranscriber in unit/API tests so no model is ever downloaded there.
        services.Configure<DigitizeOptions>(configuration.GetSection("Whisper"));
        services.Configure<WhisperOptions>(configuration.GetSection("Whisper"));
        services.AddSingleton<IAudioTranscriber, WhisperAudioTranscriber>();

        return services;
    }
}
