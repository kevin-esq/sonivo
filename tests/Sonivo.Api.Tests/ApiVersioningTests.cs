using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Sonivo.Api.ApiVersioning;

namespace Sonivo.Api.Tests;

public sealed class ApiVersioningTests : IClassFixture<SonivoApiFactory>
{
    private readonly SonivoApiFactory _factory;

    public ApiVersioningTests(SonivoApiFactory factory) => _factory = factory;

    [Theory]
    [InlineData("Development", true)]
    [InlineData("Staging", true)]
    [InlineData("Production", false)]
    [InlineData("production", false)]
    public void OpenApi_exposure_is_limited_to_development_and_staging(string environmentName, bool expected)
    {
        Assert.Equal(expected, ApiVersioningPolicy.ShouldExposeOpenApi(environmentName));
    }

    [Fact]
    public async Task Legacy_api_route_remains_an_alias_for_v1()
    {
        using var client = _factory.CreateClient();

        using var versioned = await client.GetAsync("/api/v1/auth/providers");
        using var legacy = await client.GetAsync("/api/auth/providers");

        Assert.Equal(HttpStatusCode.OK, versioned.StatusCode);
        Assert.Equal(versioned.StatusCode, legacy.StatusCode);
        Assert.Equal(
            await versioned.Content.ReadAsStringAsync(),
            await legacy.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Staging_exposes_the_openapi_document_endpoint()
    {
        using var stagingFactory = _factory.WithWebHostBuilder(builder => builder.UseEnvironment(Environments.Staging));
        var endpoints = stagingFactory.Services
            .GetRequiredService<EndpointDataSource>()
            .Endpoints
            .OfType<RouteEndpoint>()
            .ToArray();

        Assert.Contains(endpoints, endpoint => endpoint.RoutePattern.RawText == "/openapi/{documentName}.json");
    }
}
