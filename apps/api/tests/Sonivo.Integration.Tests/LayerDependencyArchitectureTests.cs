using Sonivo.Application.Abstractions;
using Sonivo.Domain.Common;

namespace Sonivo.Integration.Tests;

/// <summary>Inner layers must not depend on outer layers of the modular monolith.</summary>
public class LayerDependencyArchitectureTests
{
    [Theory]
    [InlineData(typeof(IVersionedEntity), "Sonivo.Application", "Sonivo.Infrastructure", "Sonivo.Api")]
    [InlineData(typeof(IGroupStore), "Sonivo.Infrastructure", "Sonivo.Api")]
    public void Inner_layer_does_not_reference_outer_layers(Type marker, params string[] forbidden)
    {
        var references = marker.Assembly.GetReferencedAssemblies().Select(a => a.Name);

        Assert.Empty(references.Intersect(forbidden));
    }
}
