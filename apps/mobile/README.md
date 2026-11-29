# Mobile workspace pointer

Native clients live at `apps/android` and `apps/ios`, outside the TypeScript workspace:

- Android: Kotlin + Jetpack Compose, using AndroidX Media3/ExoPlayer.
- iOS: Swift + SwiftUI, using AVFoundation/AVPlayer.

This directory holds shared mobile configuration and documentation. Do not add
an Expo or React Native application here. The ASP.NET Core API remains the only
data source. Group authorization is enforced by the server.

Native sign-in and authenticated member journeys are being implemented in the platform projects.
Current setup, API configuration, completed journeys, and validation limits are documented in
[`CLIENTS.md`](CLIENTS.md) and
[`PHASE-MOBILE-NATIVE-SPEC.md`](../../docs/04-delivery/specs/PHASE-MOBILE-NATIVE-SPEC.md).
