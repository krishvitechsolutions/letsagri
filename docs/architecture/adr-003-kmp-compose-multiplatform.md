# ADR-003: Kotlin Multiplatform with Compose Multiplatform UI

- **Status:** Accepted (updated from v3.0 doc baseline per project kickoff decision)
- **Date:** 2026-12-31

## Context
The mobile strategy targets **Android first** with **iOS in a later release**. The v3.0 technical spec left the iOS UI strategy open while mandating KMP for shared domain, networking, validation, and repositories.

## Decision
Use **Kotlin Multiplatform (`2.2.20`) + Compose Multiplatform (`1.13.0`)** + **Ktor Client (`3.6.3`)** in `letsagri-mobile`:
- `shared/`: Domain models, DTOs matching OpenAPI v1, validation rules, repository interfaces, Ktor HTTP client, session/token abstractions, and EN/HI string keys.
- `composeApp/`: Shared declarative Material 3 UI screens (Onboarding, Home Dashboard, Guided Crop Scan UI, Marketplace preview, EN/HI toggle) targeting Android immediately and iOS later via SwiftUI hosting.
- **Platform Adapters (`expect`/`actual`):** Native Android CameraX / Photo Picker, secure token storage (EncryptedSharedPreferences / Keystore), push notifications (FCM), and network reachability checks; stubbed iOS adapters for future phase.

## Consequences
- Significant UI and business-logic reuse when iOS is scheduled, reducing double-implementation cost.
- Native camera, permissions, and low-connectivity retry flows remain clean platform adapters.
- Requires JDK 17/25 + Android SDK / Android Studio locally to build the APK; iOS compilation requires macOS/Xcode later.
