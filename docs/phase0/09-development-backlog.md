# Phase 0 Deliverable 9: Development Backlog & Acceptance Criteria

Release-gated backlog mapping Phases 0–9 with crisp acceptance criteria.

## Phase 0 — Foundation & Blueprint (Current)
| ID | Story | Owner | Status | Acceptance Criteria (Given / When / Then) |
|---|---|---|---|---|
| P0-01 | Design specs, wireframes & Figma tokens | Product / Design | Spec ready | Given reference images in `docs/`, all desktop/mobile frames, EN/HI rules & tokens are documented in `01-design-and-wireframe-spec.md`. |
| P0-02 | Database ER diagram & Flyway conventions | Backend / Arch | Done | Mermaid ER covers Phase 1–8 entities, UUID PKs, timestamps & consent isolation. |
| P0-03 | Monorepo layout & CI pipeline | DevOps / Lead | Local done | All 5 top-level directories + `.github/workflows/ci.yml` exist; ready to push to GitHub. |
| P0-04 | OpenAPI v1 unified contract | Backend / Lead | Done | `openapi-v1.yaml` defines all Phase 1 routes + indicative Phase 2–7 paths. |
| P0-05 | GCP dev/staging/prod plan & Terraform | Cloud / DevOps | Plan + TF done | Separate projects, Cloud SQL backups/PITR, Cloud Run scaling & budget alerts documented. |
| P0-06 | Coding standards & RBAC matrix | Tech Lead | Done | EN/HI, security, no-hardcoding & role permissions matrix ratified. |
| P0-07 | Version & dependency compatibility check | Tech Lead | Done | Spring Boot 4.2.1 / Java 25, Next.js 16, KMP 2.2.20 / CMP 1.13.0 pinned & verified. |

## Phase 1 — Public Website, CMS & Admin Foundation (In Progress)
| ID | Story | Priority | Acceptance Criteria |
|---|---|---|---|
| P1-01 | CMS-driven public homepage (EN/HI) | P0 | Hero headline, brand name, rating, user count, and CTAs render from API/CMS config; mobile-first responsive (`360px`–`1440px`); `Scroll Now` (typo fixed). |
| P1-02 | Knowledge center & FAQs | P0 | Published EN/HI articles and FAQs load via `/api/v1/public/*` with source references & review labels. |
| P1-03 | Public contact & partnership enquiry | P0 | Validated form persists enquiries (`NEW` status) and shows clear confirmation/error/offline state. |
| P1-04 | Admin CMS & audit console | P0 | Admin edits brand settings, creates/publishes articles, adds configurable product categories & triages enquiries; every mutation logs an immutable audit event; route is `noindex, no-store`. |
| P1-05 | Marketplace & Dashboard UX previews | P1 | Marketplace shows INR (`₹`), filters, and **Send Enquiry** (zero checkout UI). Dashboard adapts reference layout to non-IoT MVP plots/calendar/weather with demo disclaimer. |

## Phase 2 — Identity, Verification, Farm Records & Android Shell
- **P2-01 (P0):** OTP registration/login, consent capture (location, camera, notifications, AI training opt-in), RBAC enforcement.
- **P2-02 (P0):** Farmer profiles, farms, plots, soil tests, crop cycles; Business profiles & verification document upload via signed GCS URLs.
- **P2-03 (P0):** Admin verification approval/rejection queue with auditable reasons.
- **P2-04 (P0):** KMP Android shell wired to live APIs + secure Keystore token storage + retryable uploads.

## Phase 3 — Farmer Dashboard, Crop Calendar & Weather
- **P3-01 (P0):** Aggregated `/api/v1/dashboard` from saved farm records.
- **P3-02 (P0):** Agronomist-reviewed crop calendar templates + editable/dismissible reminders.
- **P3-03 (P1):** Weather adapter showing forecast provider, freshness timestamp, and cautious alerts (no guarantees or unsafe chemical instructions).

## Phase 4 — Farmer Communities & Moderation
- **P4-01 (P0):** Public/private/invite-only groups, posts, comments, reactions, server-side membership checks.
- **P4-02 (P0):** Abuse reporting, rate limits, moderation queue, appeals, and audit history.

## Phase 5 — Marketplace Listings & Direct Enquiries
- **P5-01 (P0):** Farmer produce & approved-category business listings with search/filter/sort.
- **P5-02 (P0):** Direct buyer–seller enquiries & seller response workflow (no payment collection).
- **P5-03 (P0):** Public SEO only for approved active listings; expired/removed listings invalidated immediately.

## Phase 6 — AI Crop Scan Pilot (Gated)
- **P6-01 (P0):** Guided multi-photo capture, blur/lighting check, signed GCS upload, async Pub/Sub job.
- **P6-02 (P0):** Validated coverage only (wheat, rice, cotton, selected vegetables); mandatory uncertainty & **expert escalation**; **zero blanket dosages**.

## Phase 7 — Verified Expert Network & Training
- **P7-01 (P0):** Expert credential verification, triage queue, source-backed responses, AI override logging.

## Phase 8 — Regional Languages, Trust & iOS Planning
- **P8-01 (P1):** Regional Indian languages via reviewed translation workflow; iOS SwiftUI host schedule.

## Phase 9 — Transactional Marketplace (Future Gated)
- **P9-01 (Gated):** Orders, payments, refunds, settlements, logistics — blocked until legal/tax/ops approval.
