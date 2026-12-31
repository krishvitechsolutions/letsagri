# Local Development Setup Guide

Current detected tools in `PATH` on this workstation:
- **Ready now:** `git 2.55.0`, `node v24.19.0`, `npm 12.0.2`
- **To install when running Backend / Mobile / Infra locally:** JDK 25 LTS, Docker Desktop, Gradle (or use `./mvnw`), Android Studio, Google Cloud CLI (`gcloud`).

## 1. Run `letsagri-web` Immediately (Works Now)

```powershell
cd letsagri-web
npm install
npm run dev
```

Open `http://localhost:3000`. The web app runs against its built-in Phase 1 CMS seed/fallback store when `LETSAGRI_API_URL` is offline, and automatically switches to the Spring Boot backend once `letsagri-backend` is running on `http://localhost:8080`.

## 2. Install Backend Tooling & Run `letsagri-backend`

1. Install **Eclipse Temurin JDK 25 LTS** (verify `java -version`).
2. Install **Docker Desktop** and start local PostgreSQL + Mailpit:
   ```powershell
   docker compose up -d
   ```
3. Run Spring Boot 4.2.1 with Maven (or Maven Wrapper once added):
   ```powershell
   cd letsagri-backend
   mvn spring-boot:run
   ```
   - Flyway applies `V1__phase1_cms_and_foundation.sql` and seeds Phase 1 CMS data automatically.
   - Swagger UI: `http://localhost:8080/swagger-ui.html`
   - Health check: `http://localhost:8080/actuator/health`
   - Dev Admin demo credentials are configured via environment variables (see `letsagri-backend/.env.example`).

## 3. Run `letsagri-mobile` (KMP + Compose Multiplatform)

1. Install **Android Studio** (Meerkat or newer with Kotlin Multiplatform plugin).
2. Open `letsagri-mobile/` in Android Studio — Gradle sync downloads Kotlin `2.2.20`, Compose Multiplatform `1.13.0`, and Ktor `3.6.3`.
3. Select the `composeApp` Android run configuration and run on an emulator or low-end Android test device.
   - Emulator base URL to reach local backend: `http://10.0.2.2:8080/api/v1`.
4. **iOS (future phase):** Requires macOS + Xcode opening `letsagri-mobile/iosApp/`.

## 4. Deploy to Google Cloud Platform

See [letsagri-infra/README.md](../letsagri-infra/README.md) for Terraform environments (`dev`, `staging`, `prod`), Cloud Run deployment, Secret Manager wiring, and budget alerts.
