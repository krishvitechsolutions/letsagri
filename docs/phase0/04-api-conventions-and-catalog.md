# Phase 0 Deliverable 4: API Conventions & Unified Contract Catalog

**OpenAPI 3.1 Source of Truth:** [docs/api/openapi-v1.yaml](../api/openapi-v1.yaml)  
**Base Path:** `/api/v1` (shared identically by `letsagri-web` and `letsagri-mobile`)

## 1. Cross-Cutting Standards

| Concern | Standard |
|---|---|
| Versioning | URI prefix `/api/v1`; breaking changes require `/api/v2` with mobile deprecation window |
| IDs | UUID v4 strings |
| Timestamps | ISO-8601 UTC (`2026-12-31T18:00:00Z`) |
| Localization | Query param `?locale=en|hi` (fallback to `en` with source indicator if missing) |
| Pagination | `{ items, page, size, totalElements, totalPages }` (default `size=20`, max `50`) |
| Tracing | `X-Correlation-Id` echoed on every response & stored in logs / `admin_audit_events` |
| Error Envelope | `{ code, message, correlationId, timestamp, fieldErrors }` |
| Idempotency | `Idempotency-Key` header required on retryable writes (enquiries, future scans/orders) |
| Media Uploads | Short-lived signed Google Cloud Storage URLs; MIME/size validation server-side |

## 2. Phase 1 Endpoints (Implemented in Spring Boot)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/public/site-config` | Public | Brand name, taglines (EN/HI), contacts, rating, user count, locales |
| `GET` | `/api/v1/public/banners?locale=` | Public | Active hero banners |
| `GET` | `/api/v1/public/articles?locale=&category=` | Public | Published knowledge articles (paginated) |
| `GET` | `/api/v1/public/faqs?locale=` | Public | Published localized FAQs |
| `GET` | `/api/v1/public/categories` | Public | Active configurable product categories |
| `POST` | `/api/v1/public/enquiries` | Public | Submit contact/partnership enquiry |
| `PUT` | `/api/v1/admin/site-config` | `ROLE_ADMIN` | Update brand/site settings + audit log |
| `GET/POST` | `/api/v1/admin/articles` | `ROLE_ADMIN` | List drafts/published & create articles |
| `PUT` | `/api/v1/admin/articles/{id}` | `ROLE_ADMIN` | Edit/publish/archive article + audit log |
| `GET/POST` | `/api/v1/admin/categories` | `ROLE_ADMIN` | Manage configurable categories + approval flags |
| `GET` | `/api/v1/admin/enquiries?status=` | `ROLE_ADMIN` | Filter/search submitted enquiries |
| `PATCH` | `/api/v1/admin/enquiries/{id}/status` | `ROLE_ADMIN` | Triage status (`NEW`, `IN_REVIEW`, `RESOLVED`, `SPAM`) |
| `GET` | `/api/v1/admin/audit-events` | `ROLE_ADMIN` | Read immutable admin audit history |

## 3. Contract Guardrail for Future Phases
Phases 2–7 paths (`/auth/*`, `/farmers/*`, `/dashboard`, `/communities/*`, `/marketplace/*`, `/crop-scans/*`, `/advisory/*`) are stubbed in OpenAPI as `501` until implemented so web and mobile stay aligned from day one.
