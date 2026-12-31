using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace Sonivo.Api.Tests;

public sealed class RouteResolutionTests : IClassFixture<SonivoApiFactory>
{
    private readonly SonivoApiFactory _factory;

    public RouteResolutionTests(SonivoApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Specific_group_and_repertoire_routes_win_over_parameterized_routes()
    {
        using var factory = CreateRouteFactory();
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var groupId = Guid.Parse("72ab9426-3592-4b2c-a488-73d502456c1a");
        var songId = Guid.Parse("a51a9cc2-5d29-4f34-bc2d-cd15fb9d04d0");

        await AssertSelectedAsync(client, "/api/v1/groups/lifecycle", "ListMyGroupLifecycle", "/api/v1/groups/lifecycle");
        await AssertSelectedAsync(client, $"/api/v1/groups/{groupId}", "GetGroup", "/api/v1/groups/{groupId:guid}");
        await AssertSelectedAsync(
            client,
            $"/api/v1/groups/{groupId}/songs/{songId}",
            "GetSong",
            "/api/v1/groups/{groupId:guid}/songs/{songId:guid}");
        await AssertSelectedAsync(
            client,
            $"/api/v1/groups/{groupId}/songs/{songId}/cover",
            "GetSongCoverImage",
            "/api/v1/groups/{groupId:guid}/songs/{songId:guid}/cover");
        await AssertSelectedAsync(
            client,
            $"/api/v1/groups/{groupId}/songs/{songId}/arrangements",
            "ListArrangements",
            "/api/v1/groups/{groupId:guid}/songs/{songId:guid}/arrangements");
        await AssertSelectedAsync(
            client,
            $"/api/v1/groups/{groupId}/song-tags",
            "GetGroupSongTags",
            "/api/v1/groups/{groupId:guid}/song-tags");
        await AssertSelectedAsync(
            client,
            $"/api/v1/groups/{groupId}/calendar.ics",
            "GroupCalendarIcs",
            "/api/v1/groups/{groupId:guid}/calendar.ics");
    }

    [Fact]
    public async Task Non_guid_group_segment_uses_the_existing_api_fallback()
    {
        using var factory = CreateRouteFactory();
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        using var response = await client.GetAsync("/api/v1/groups/not-a-guid/songs");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("/api/{**path}", response.Headers.GetValues("X-Test-Route-Pattern").Single());
    }

    [Fact]
    public async Task Core_auth_routes_resolve_to_their_named_endpoints()
    {
        using var factory = CreateRouteFactory("Development");
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        using var csrfResponse = await client.GetAsync("/api/v1/auth/csrf");
        var csrfBody = await csrfResponse.Content.ReadAsStringAsync();
        Assert.True(csrfResponse.IsSuccessStatusCode, $"CSRF bootstrap returned {(int)csrfResponse.StatusCode}: {csrfBody}");
        using var csrfDocument = JsonDocument.Parse(csrfBody);
        client.DefaultRequestHeaders.Add(
            "X-CSRF-TOKEN",
            csrfDocument.RootElement.GetProperty("token").GetString()!);

        await AssertSelectedAsync(
            client,
            "/api/v1/auth/login",
            "Login",
            "/api/v1/auth/login",
            HttpMethod.Post,
            "{}");
        await AssertSelectedAsync(
            client,
            "/api/v1/auth/login/handle/route-fixture",
            "HandleLogin",
            "/api/v1/auth/login/handle/{slug}",
            HttpMethod.Post,
            "{}");
        await AssertSelectedAsync(
            client,
            "/api/v1/auth/me",
            "GetCurrentUser",
            "/api/v1/auth/me");
        await AssertSelectedAsync(
            client,
            "/api/v1/auth/sessions/route-fixture/revoke",
            "RevokeIdentitySession",
            "/api/v1/auth/sessions/{sessionKey}/revoke",
            HttpMethod.Post,
            "{}");
        await AssertSelectedAsync(
            client,
            "/api/v1/auth/export",
            "ExportOwnData",
            "/api/v1/auth/export");
    }

    [Fact]
    public void Route_data_source_has_no_duplicate_effective_templates_per_method()
    {
        using var factory = CreateRouteFactory();
        var endpoints = factory.Services
            .GetRequiredService<EndpointDataSource>()
            .Endpoints
            .OfType<RouteEndpoint>();
        var duplicates = endpoints
            .SelectMany(endpoint => GetMethods(endpoint).Select(method => new
            {
                Method = method,
                Pattern = NormalizeParameters(endpoint.RoutePattern.RawText ?? endpoint.RoutePattern.ToString())
            }))
            .GroupBy(item => $"{item.Method} {item.Pattern}", StringComparer.Ordinal)
            .Where(group => group.Count() > 1)
            .Select(group => $"{group.Key}: {group.Count()} endpoints")
            .OrderBy(value => value, StringComparer.Ordinal)
            .ToArray();

        Assert.True(duplicates.Length == 0, "Duplicate effective route templates found:\n" + string.Join("\n", duplicates));
    }

    private WebApplicationFactory<Program> CreateRouteFactory(string environmentName = "Staging")
        => _factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment(environmentName);
            builder.ConfigureTestServices(services => services.AddSingleton<IStartupFilter, EndpointCaptureStartupFilter>());
        });

    private static async Task AssertSelectedAsync(
        HttpClient client,
        string path,
        string? expectedName,
        string expectedPattern,
        HttpMethod? method = null,
        string? jsonBody = null)
    {
        using var request = new HttpRequestMessage(method ?? HttpMethod.Get, path);
        if (jsonBody is not null)
        {
            request.Content = new StringContent(jsonBody, Encoding.UTF8, "application/json");
        }

        using var response = await client.SendAsync(request);
        var actualName = response.Headers.GetValues("X-Test-Endpoint-Name").Single();
        var actualPattern = response.Headers.GetValues("X-Test-Route-Pattern").Single();

        Assert.Equal(expectedName ?? string.Empty, actualName);
        Assert.Equal(expectedPattern, actualPattern);
    }

    private static IEnumerable<string> GetMethods(RouteEndpoint endpoint)
        => endpoint.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods ?? ["*"];

    private static string NormalizeParameters(string? pattern)
        => Regex.Replace(pattern ?? string.Empty, @"\{(\*{0,2})[A-Za-z_][A-Za-z0-9_]*(?=[:?*=}])", "{$1}");

    private sealed class EndpointCaptureStartupFilter : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next)
            => app =>
            {
                app.Use(async (context, nextMiddleware) =>
                {
                    context.Response.OnStarting(() =>
                    {
                        if (context.GetEndpoint() is RouteEndpoint endpoint)
                        {
                            context.Response.Headers["X-Test-Endpoint-Name"] =
                                endpoint.Metadata.GetMetadata<IEndpointNameMetadata>()?.EndpointName ?? string.Empty;
                            context.Response.Headers["X-Test-Route-Pattern"] =
                                endpoint.RoutePattern.RawText ?? endpoint.RoutePattern.ToString();
                        }

                        return Task.CompletedTask;
                    });

                    await nextMiddleware(context);
                });

                next(app);
            };
    }
}
