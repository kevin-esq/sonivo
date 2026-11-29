# Production image: React SPA + ASP.NET API, same origin (ADR-0011).
# Render sets PORT; Program.cs binds to it.

FROM node:22-bookworm-slim AS web
WORKDIR /web
# Workspace manifests first so dependency install is cacheable.
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY apps/marketing/package.json apps/marketing/
COPY apps/docs-site/package.json apps/docs-site/
COPY apps/mobile/package.json apps/mobile/
COPY packages/api-client/package.json packages/api-client/
COPY packages/i18n/package.json packages/i18n/
COPY packages/routes/package.json packages/routes/
COPY packages/ui/package.json packages/ui/
RUN npm ci
COPY apps/web/ ./apps/web/
COPY apps/marketing/ ./apps/marketing/
COPY apps/docs-site/ ./apps/docs-site/
COPY apps/mobile/ ./apps/mobile/
COPY packages/ ./packages/
# Static export of the product app; the .NET host serves it from wwwroot.
ENV NEXT_EXPORT=1
RUN npm run build --workspace @sonivo/app

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY apps/api/src/Sonivo.Domain/Sonivo.Domain.csproj apps/api/src/Sonivo.Domain/
COPY apps/api/src/Sonivo.Application/Sonivo.Application.csproj apps/api/src/Sonivo.Application/
COPY apps/api/src/Sonivo.Infrastructure/Sonivo.Infrastructure.csproj apps/api/src/Sonivo.Infrastructure/
COPY apps/api/src/Sonivo.Api/Sonivo.Api.csproj apps/api/src/Sonivo.Api/
RUN dotnet restore apps/api/src/Sonivo.Api/Sonivo.Api.csproj
COPY apps/api/src/ apps/api/src/
COPY tools/scripts/db/verify-runtime-principal.sql tools/scripts/db/
RUN dotnet publish apps/api/src/Sonivo.Api/Sonivo.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
# SMTP (MailKit) authentication negotiates SASL via .NET, which needs the native
# GSSAPI/Kerberos library on Linux. The slim runtime image ships without it, so
# add libgssapi-krb5-2 (ADR-0068) — otherwise sending fails with
# "libgssapi_krb5.so.2: cannot open shared object file".
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgssapi-krb5-2 \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/publish .
COPY --from=web /web/apps/web/out ./wwwroot
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
# L3 (SECURITY-AUDIT-2026-09): run as the non-root `app` user (UID 1654) that
# the aspnet:10.0 image ships, instead of root.
USER app
ENTRYPOINT ["dotnet", "Sonivo.Api.dll"]
