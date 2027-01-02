# LetsAgri Phase 0 Architecture Overview

**Version:** 3.0 Baseline (31 December 2026)  
**Market:** India-wide (English & Hindi at launch; regional languages staged)  
**Status:** Active Phase 0 blueprint / Phase 1 foundation

## 1. Platform Topology

```mermaid
flowchart TB
    subgraph Clients["Clients (Single Typed API Contract)"]
        WebPub["Next.js 16 Public Site (www)"]
        WebPortal["Next.js 16 Farmer & Business Portal (app)"]
        WebAdmin["Next.js 16 Admin Console (admin)"]
        Mobile["KMP + Compose Multiplatform (Android first, iOS ready)"]
    end

    subgraph GCP["Google Cloud Platform"]
        CDN["Cloud CDN (public assets only)"]
        RunAPI["Cloud Run: letsagri-backend (Java 25 + Spring Boot 4.2.1)"]
        SQL[("Cloud SQL: PostgreSQL 17 + Flyway")]
        GCS[("Cloud Storage: private media + public CMS assets")]
        PubSub["Pub/Sub / Cloud Tasks (async scan & notifications)"]
        AI["Vertex AI / letsagri-ai (Crop Scan Pilot)"]
        Sec["Secret Manager + IAM + Cloud Logging/Monitoring"]
    end

    WebPub --> CDN
    WebPub --> RunAPI
    WebPortal --> RunAPI
    WebAdmin --> RunAPI
    Mobile --> RunAPI
    RunAPI --> SQL
    RunAPI --> GCS
    RunAPI --> PubSub
    PubSub --> AI
    AI --> GCS
    AI --> RunAPI
    RunAPI --> Sec
```

## 2. Core Principles

1. **Single Source of Truth:** All clients consume `/api/v1` REST APIs documented in [openapi-v1.yaml](../api/openapi-v1.yaml). Business rules, authorization, and audit logs live strictly in `letsagri-backend`.
2. **Modular Monolith First:** 13 domain modules inside one Spring Boot 4.2.1 deployable (`identity`, `farmer`, `business`, `community`, `marketplace`, `cropcalendar`, `weather`, `cropscan`, `advisory`, `content`, `notification`, `moderation`, `admin`). Extract only when scale/team ownership justifies it.
3. **CMS-Driven Configuration:** Brand details, banners, hero copy, service pages, FAQs, supported languages, marketplace categories, and contact channels are stored in PostgreSQL and managed via Admin CMS without code deploys.
4. **Strict MVP Boundaries:**
   - **Marketplace:** Lead/classified listings with direct buyer–seller enquiries only. No checkout, payment collection, settlement, or logistics before Phase 9 legal & operational sign-off.
   - **AI Crop Scan Pilot:** Wheat, rice, cotton, and selected vegetables. Always labelled as *preliminary observation* with uncertainty and expert escalation. **Never** generate blanket pesticide or fertiliser dosages.
   - **Privacy & Cache Isolation:** Private farm records, crop-scan images, and authenticated portal/admin routes must never be cached by CDNs/service workers or indexed by search engines.
   - **Verification Integrity:** Verified badges render only when an approved, non-expired backend verification record exists.

## 3. Architecture Decision Records

- [ADR-001: Java 25 LTS & Spring Boot 4.2.1 Modular Monolith](adr-001-modular-monolith.md)
- [ADR-002: Next.js 16 App Router Web Architecture](adr-002-web-nextjs-app-router.md)
- [ADR-003: Kotlin Multiplatform with Compose Multiplatform UI](adr-003-kmp-compose-multiplatform.md)
- [ADR-004: Async AI Crop Scan & Agronomic Safety Governance](adr-004-ai-crop-scan-governance.md)
- [ADR-005: Phase 9 Commerce Blueprint (Dormant & Legal-Gated)](adr-005-phase9-commerce-blueprint.md)

## 4. Supporting Artifacts

- [Database Schema & Entity Conventions](database-schema.md)
- [Design System & Visual Tokens](design-system.md)
- [OpenAPI v1 Contract](../api/openapi-v1.yaml)
- [Local Development Setup Guide](../local-setup.md)
