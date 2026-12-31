# Phase 0 Deliverable 6: Coding Standards & Naming Conventions

## 1. Universal Principles (Day One)
- **No hardcoding:** Branding, taglines, contacts, banners, FAQs, product categories, and feature flags come from backend config/CMS APIs.
- **API-first:** Web and mobile share `/api/v1` DTOs aligned with `docs/api/openapi-v1.yaml`.
- **Security by design:** Never commit secrets; enforce RBAC server-side; validate every input at API boundary; emit audit events for every privileged change.
- **Accessibility & Localization:** Never embed untranslated user-facing prose inside domain logic; use EN/HI translation keys.

## 2. Language & Framework Conventions

| Stack | Standard |
|---|---|
| **Java 25 / Spring Boot 4.2.1** | Package-by-domain (`com.letsagri.<module>`), immutable Java `record` DTOs, constructor injection only, Bean Validation (`@Valid`), Flyway migrations (`V{n}__{snake_case}.sql`), JSpecify null-safety, virtual threads enabled |
| **TypeScript / Next.js 16** | Strict TypeScript (`noImplicitAny`, `strict: true`), App Router Server Components by default (`"use client"` only where interactive), kebab-case filenames for routes/utils, PascalCase for components, Zod validation, `eslint` + `tsc --noEmit` clean |
| **Kotlin / Compose Multiplatform** | Kotlin official style guide, `commonMain` free of platform imports, `expect`/`actual` only for CameraX/Keystore/FCM/reachability, immutable `data class` UI state, Material 3 `48dp+` touch targets |
| **SQL / PostgreSQL** | `snake_case` tables/columns, plural table names, UUID PK `id`, `created_at` / `updated_at` (`TIMESTAMPTZ`), explicit `CHECK` constraints for status enums |
| **Python (`letsagri-ai`)** | Type-annotated dataclasses/Pydantic models, explicit `model_version` & `policy_version`, automated safety-policy tests |

## 3. Git & Review Conventions
- **Commits:** Conventional Commits (`feat(web): ...`, `fix(backend): ...`, `docs(phase0): ...`, `chore(ci): ...`).
- **PR Size:** Keep PRs focused (< ~400 net lines where practical) with screenshots for UI changes and test proof.
- **Dependency Upgrades:** Pinned versions only; quarterly upgrade window tested in `staging` against unit, integration, API contract, and E2E suites.
