using System.Globalization;
using System.Net;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;
using Sonivo.Application.Abstractions;
using Sonivo.Application.Repertoire;
using Sonivo.Infrastructure.Identity;

namespace Sonivo.Api.Endpoints.V1.Repertoire;

/// <summary>Explicit, review-only lookup against a fixed public lyrics provider.</summary>
public static class LyricsLookupEndpoints
{
    public static void MapLyricsLookup(this RouteGroupBuilder v1, IConfiguration configuration)
    {
        v1.MapGet("/groups/{groupId:guid}/arrangements/{arrangementId:guid}/lyrics/export.{format}", async (
            Guid groupId, Guid arrangementId, string format, ClaimsPrincipal principal, UserManager<ApplicationUser> users,
            GetArrangementHandler arrangements, CancellationToken cancellationToken) =>
        {
            if (!configuration.GetValue("Features:Lrc", false) || format is not ("ttml" or "cho")) return Results.NotFound();
            var user = await users.GetUserAsync(principal);
            if (user is null) return Results.Unauthorized();
            var arrangement = await arrangements.HandleAsync(user.Id, groupId, arrangementId, cancellationToken);
            var source = string.IsNullOrWhiteSpace(arrangement.Chords) ? arrangement.Lyrics : arrangement.Chords;
            return format == "ttml"
                ? Results.Text(SonivoLyricsDocument.Export(source, arrangement.ChordTimingJson), "application/ttml+xml; charset=utf-8")
                : Results.Text(source ?? string.Empty, "text/plain; charset=utf-8");
        }).WithName("ExportArrangementLyricsDocument").WithTags("Lyrics").RequireAuthorization();

        v1.MapPost("/groups/{groupId:guid}/arrangements/{arrangementId:guid}/lyrics/lookup", async (
            Guid groupId, Guid arrangementId, LyricsLookupRequest request, ClaimsPrincipal principal,
            UserManager<ApplicationUser> users, GetArrangementHandler arrangements, IGroupStore groups,
            IHttpClientFactory clients, ILoggerFactory loggerFactory, CancellationToken cancellationToken) =>
        {
            var logger = loggerFactory.CreateLogger("LyricsLookup");
            if (!configuration.GetValue("Features:Lrc", false)) return Results.NotFound();
            var user = await users.GetUserAsync(principal);
            if (user is null) return Results.Unauthorized();
            await arrangements.HandleAsync(user.Id, groupId, arrangementId, cancellationToken);
            var membership = await groups.GetMembershipAsync(groupId, user.Id, cancellationToken);
            if (membership is null || !membership.IsOwner) return Results.StatusCode(403);
            if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Length > 200 ||
                request.Artist?.Length > 200 || request.Album?.Length > 200)
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["lyricsLookup"] = ["lyrics.invalidLookup"] });

            var query = $"https://lrclib.net/api/search?track_name={Uri.EscapeDataString(request.Title.Trim())}";
            if (!string.IsNullOrWhiteSpace(request.Artist)) query += $"&artist_name={Uri.EscapeDataString(request.Artist.Trim())}";
            if (!string.IsNullOrWhiteSpace(request.Album)) query += $"&album_name={Uri.EscapeDataString(request.Album.Trim())}";
            try
            {
                using var client = clients.CreateClient("lyrics-lrclib");
                using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
                deadline.CancelAfter(TimeSpan.FromSeconds(8));
                using var response = await client.GetAsync(query, HttpCompletionOption.ResponseHeadersRead, deadline.Token);
                if (response.StatusCode == HttpStatusCode.NotFound) return Results.NotFound();
                if (!response.IsSuccessStatusCode)
                {
                    logger.LogWarning("Lyrics provider returned HTTP {StatusCode}.", (int)response.StatusCode);
                    return Results.Problem(statusCode: 502, title: "Lyrics provider unavailable.");
                }
                if (response.Content.Headers.ContentLength > 512 * 1024)
                {
                    logger.LogWarning("Lyrics provider response exceeded the size limit.");
                    return Results.Problem(statusCode: 502, title: "Invalid lyrics provider response.");
                }
                await using var stream = await response.Content.ReadAsStreamAsync(deadline.Token);
                using var bytes = new MemoryStream();
                var buffer = new byte[8192];
                int read;
                while ((read = await stream.ReadAsync(buffer, deadline.Token)) > 0)
                {
                    if (bytes.Length + read > 512 * 1024)
                    {
                        logger.LogWarning("Lyrics provider response exceeded the size limit.");
                        return Results.Problem(statusCode: 502, title: "Invalid lyrics provider response.");
                    }
                    bytes.Write(buffer, 0, read);
                }
                using var json = JsonDocument.Parse(bytes.ToArray(), new JsonDocumentOptions { MaxDepth = 32 });
                if (json.RootElement.ValueKind != JsonValueKind.Array)
                {
                    logger.LogWarning("Lyrics provider returned JSON kind {Kind}, not an array.", json.RootElement.ValueKind);
                    return Results.Problem(statusCode: 502, title: "Invalid lyrics provider response.");
                }
                var candidates = new List<LyricsLookupResponse>();
                foreach (var record in json.RootElement.EnumerateArray())
                {
                    var title = ReadString(record, "trackName");
                    var artist = ReadString(record, "artistName");
                    var album = ReadString(record, "albumName");
                    var content = ReadString(record, "syncedLyrics");
                    if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(artist) ||
                        !record.TryGetProperty("duration", out var durationValue) || durationValue.ValueKind != JsonValueKind.Number || !durationValue.TryGetDouble(out var duration) || !double.IsFinite(duration) ||
                        !record.TryGetProperty("id", out var id) || id.ValueKind != JsonValueKind.Number || !id.TryGetInt64(out var recordId) ||
                        string.IsNullOrWhiteSpace(content) || Encoding.UTF8.GetByteCount(content) > LrcParser.MaxBytes)
                        continue;
                    if (!string.Equals(title.Trim(), request.Title.Trim(), StringComparison.OrdinalIgnoreCase) ||
                        (!string.IsNullOrWhiteSpace(request.Artist) && !string.Equals(artist.Trim(), request.Artist.Trim(), StringComparison.OrdinalIgnoreCase)) ||
                        (!string.IsNullOrWhiteSpace(request.Album) && !string.Equals(album?.Trim(), request.Album.Trim(), StringComparison.OrdinalIgnoreCase)))
                        continue;
                    var parsed = LrcParser.Parse(Encoding.UTF8.GetBytes(content));
                    if (parsed.Errors.Count > 0 || parsed.Entries.Count == 0) continue;
                    candidates.Add(new LyricsLookupResponse("LRCLIB", recordId, title, artist, album, duration, content));
                }
                return Results.Ok(candidates);
            }
            catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                return Results.Problem(statusCode: 504, title: "Lyrics provider timed out.");
            }
            catch (Exception error) when (error is HttpRequestException or JsonException or InvalidOperationException)
            {
                logger.LogWarning(error, "Lyrics provider lookup response could not be processed.");
                return Results.Problem(statusCode: 502, title: "Lyrics provider unavailable.");
            }
        })
        .WithName("LookupArrangementLyrics")
        .WithTags("Lyrics")
        .WithSummary("Find a line-synced recording candidate for explicit Owner review.")
        .RequireAuthorization()
        .RequireRateLimiting("group-upload")
        .WithMetadata(new Microsoft.AspNetCore.Mvc.RequestSizeLimitAttribute(4096));
    }

    private static string? ReadString(JsonElement element, string name) =>
        element.ValueKind == JsonValueKind.Object && element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
}

/// <summary>Recording metadata supplied explicitly by the Owner; duration is in seconds.</summary>
public sealed record LyricsLookupRequest(string? Title, string? Artist, string? Album);

/// <summary>A verified line-synced candidate; importing and saving require separate explicit actions.</summary>
public sealed record LyricsLookupResponse(string Source, long RecordId, string Title, string Artist, string? Album, double Duration, string Content);
