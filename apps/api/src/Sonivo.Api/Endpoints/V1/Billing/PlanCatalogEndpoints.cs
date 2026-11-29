using System.Security.Claims;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Sonivo.Application.Billing;
using Sonivo.Infrastructure.Identity;

namespace Sonivo.Api.Endpoints.V1.Billing;

internal static class PlanCatalogEndpoints
{
    public static void MapPlanCatalogAndUsageEndpoints(this WebApplication endpoints)
    {
        var v1 = endpoints.MapGroup("/api/v1");
        v1.MapGet("/plans", (GetPlanCatalogHandler handler) =>
                Results.Ok(ApiEndpointHelpers.ToPlanCatalogResponse(handler.Handle())))
            .WithName("GetPlanCatalog")
            .RequireAuthorization();

        v1.MapGet("/groups/{groupId:guid}/usage", async (
            Guid groupId,
            ClaimsPrincipal principal,
            UserManager<ApplicationUser> users,
            GetGroupUsageHandler handler,
            CancellationToken cancellationToken) =>
        {
            var userId = await ApiEndpointHelpers.RequireUserIdAsync(principal, users);
            if (userId is null)
            {
                return Results.Unauthorized();
            }

            return Results.Ok(ApiEndpointHelpers.ToUsageResponse(await handler.HandleAsync(userId.Value, groupId, cancellationToken)));
        })
        .WithName("GetGroupUsage")
        .RequireAuthorization();
    }
}
