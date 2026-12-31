# LetsAgri Platform Monorepo

India-wide digital agriculture platform helping farmers, agribusinesses, buyers, verified experts, and administrators collaborate around sustainable farming, crop intelligence, communities, and transparent marketplace enquiries.

## Repository Layout

| Directory | Stack | Phase 1 Status |
|---|---|---|
| [`letsagri-web/`](letsagri-web/) | Next.js 16 (App Router), React, TypeScript, Tailwind CSS v4, Motion | **Runnable now** (Node 24 + npm) — Public site, Farmer Dashboard preview, Marketplace preview, Knowledge Center, Contact Enquiry, Admin CMS |
| [`letsagri-backend/`](letsagri-backend/) | Java 25 LTS, Spring Boot 4.2.1, PostgreSQL 17, Flyway, OpenAPI | **Scaffolded** — 13 modular-monolith packages + full Phase 1 CMS, Enquiry, Site Config, Security & Audit API |
| [`letsagri-mobile/`](letsagri-mobile/) | Kotlin Multiplatform (`2.2.20`) + Compose Multiplatform (`1.13.0`) + Ktor (`3.6.3`) | **Scaffolded** — Android-first, iOS-ready shared code + Onboarding, Home, Crop Scan UI, EN/HI |
| [`letsagri-ai/`](letsagri-ai/) | Python inference & safety-policy skeleton (Vertex AI / Cloud Run ready) | **Skeleton** — Phase 6 pilot spec (wheat, rice, cotton, selected vegetables) |
| [`letsagri-infra/`](letsagri-infra/) | GCP Terraform modules + GitHub Actions CI + operational runbooks | **Skeleton** — `dev`/`staging`/`prod` layout |
| [`docs/`](docs/) | v3.0 Word specs, reference UI screenshots, ADRs, OpenAPI v1, DB schema, design tokens | **Complete** |

## Quick Start

1. **Web (works immediately with Node 24):**
   ```powershell
   cd letsagri-web
   npm install
   npm run dev
   ```
2. **Backend & Local DB (after installing JDK 25 + Docker Desktop):**
   ```powershell
   docker compose up -d
   cd letsagri-backend
   mvn spring-boot:run
   ```
3. **Mobile (after installing Android Studio with KMP plugin):**
   Open `letsagri-mobile/` in Android Studio and run `composeApp`.

See [docs/local-setup.md](docs/local-setup.md) and [docs/architecture/README.md](docs/architecture/README.md) for details.

## Non-Negotiable Product Guardrails

- **Marketplace Launch Model:** Direct buyer–seller listings & enquiries only (no online payments, checkout, or logistics before Phase 9 sign-off).
- **AI Crop Scan Governance:** Preliminary observation only with uncertainty & expert escalation; no blanket pesticide or fertiliser dosages.
- **CMS-Driven Branding:** Brand name, contact details, banners, FAQs, and supported locales come from backend/CMS configuration.
- **Languages:** English and Hindi at launch; regional-language architecture ready for staged rollout.
