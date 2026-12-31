# Phase 0 Deliverable 8: Framework Version & Dependency Compatibility Matrix

Checked on **2026-12-31** against official release baselines and local workstation environment.

## 1. Pinned Technology Matrix

| Layer | Package / Runtime | Pinned Version | Compatibility Notes |
|---|---|---|---|
| Backend Runtime | Eclipse Temurin JDK | `25 LTS` | Virtual threads, AOT cache, full Spring Boot 4.2 support |
| Backend Framework | Spring Boot | `4.2.1` | Built on Spring Framework 7 & Jakarta EE 11+ (Servlet 6.1, Hibernate 7) |
| OpenAPI Docs | springdoc-openapi-starter-webmvc-ui | `3.0.0` | Spring Boot 4 / Framework 7 compatible baseline — **verify on first `mvn verify`** |
| Database | PostgreSQL (Cloud SQL & Docker) | `17` | Managed via Flyway (`flyway-database-postgresql`) |
| Web Runtime | Node.js | `24 LTS` (`24.19.0` installed) | Active LTS; compatible with Next.js 16 |
| Web Framework | Next.js (App Router) | `16.x` (Active LTS) | React 19, Turbopack, async `params`/`cookies` |
| Web Styling | Tailwind CSS | `4.x` | CSS-first `@theme` design tokens |
| Mobile Language | Kotlin Multiplatform | `2.2.20` | K2 compiler; Android + iOS targets |
| Mobile UI | Compose Multiplatform | `1.13.0` | Requires matching Compose Compiler plugin (`2.2.20`) |
| Mobile Networking | Ktor Client | `3.6.3` | OkHttp engine (Android), Darwin engine (iOS) |
| Mobile Android | AGP / compileSdk / minSdk | `8.7.3` / `35` / `24` | Broad low-end Android coverage (Android 7.0+) |
| Infrastructure | Terraform + Google Provider | `>= 1.9` / `~> 6.0` | Cloud Run v2, Cloud SQL, GCS, Pub/Sub |

## 2. Local Workstation Check

| Tool | Status on Current Machine | Action Needed |
|---|---|---|
| `git` | `2.55.0.windows.4` ✅ | Ready |
| `node` | `v24.19.0` ✅ | Ready |
| `npm` | `12.0.2` ✅ | Ready |
| `java` (JDK 25) | Missing in `PATH` | Install Eclipse Temurin JDK 25 LTS to build/run `letsagri-backend` |
| `mvn` / `gradle` | Missing in `PATH` | Install Maven or add Maven/Gradle Wrapper via IDE |
| `docker` | Missing in `PATH` | Install Docker Desktop for local PostgreSQL 17 & Mailpit |
| `gcloud` | Missing in `PATH` | Install Google Cloud SDK when ready to deploy to GCP |
| Android Studio | Not verified | Install with KMP plugin to build/run `letsagri-mobile` |

## 3. Verification Gate (Phase 0 → Phase 1)
- [x] `letsagri-web` installs, typechecks, lints, and builds cleanly on Node 24 (`npm`).
- [ ] `letsagri-backend` passes `mvn -B verify` with PostgreSQL 17 (pending local JDK 25 / CI run).
- [ ] `letsagri-mobile` Gradle sync & debug APK build succeed in Android Studio.
- [ ] Verify Cloud Run deployment of both `letsagri-web` and `letsagri-backend` containers in `dev`.
