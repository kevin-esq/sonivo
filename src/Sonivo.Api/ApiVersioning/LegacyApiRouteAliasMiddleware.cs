using Microsoft.AspNetCore.Hosting;

namespace Sonivo.Api.ApiVersioning;

internal sealed class LegacyApiRouteAliasMiddleware(RequestDelegate next)
{
    private const string LegacyApiPrefix = "/api/";
    private const string VersionedApiPrefix = "/api/v1/";

    public async Task InvokeAsync(HttpContext context)
    {
        var originalPath = context.Request.Path;
        if (!TryGetVersionedPath(originalPath, out var versionedPath))
        {
            await next(context);
            return;
        }

        context.Request.Path = versionedPath;
        try
        {
            await next(context);
        }
        finally
        {
            context.Request.Path = originalPath;
        }
    }

    private static bool TryGetVersionedPath(PathString path, out PathString versionedPath)
    {
        var value = path.Value ?? string.Empty;
        versionedPath = path;

        if (!value.StartsWith(LegacyApiPrefix, StringComparison.OrdinalIgnoreCase)
            || value.Equals("/api/v1", StringComparison.OrdinalIgnoreCase)
            || value.StartsWith(VersionedApiPrefix, StringComparison.OrdinalIgnoreCase)
            || IsAtOrBelow(value, "/api/health")
            || IsAtOrBelow(value, "/api/admin/v1")
            || value.Equals("/api/payments/webhook", StringComparison.OrdinalIgnoreCase)
            || value.Equals("/api/auth/google/response", StringComparison.OrdinalIgnoreCase)
            || value.Equals("/api/auth/google/callback", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        versionedPath = new PathString("/api/v1/" + value[LegacyApiPrefix.Length..]);
        return true;
    }

    private static bool IsAtOrBelow(string path, string prefix) =>
        path.Equals(prefix, StringComparison.OrdinalIgnoreCase)
        || path.StartsWith(prefix + "/", StringComparison.OrdinalIgnoreCase);
}

internal static class ApiVersioningPolicy
{
    public static bool ShouldExposeOpenApi(string environmentName) =>
        string.Equals(environmentName, Environments.Development, StringComparison.OrdinalIgnoreCase)
        || string.Equals(environmentName, Environments.Staging, StringComparison.OrdinalIgnoreCase);
}
