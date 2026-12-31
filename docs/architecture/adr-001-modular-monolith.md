# ADR-001: Java 25 LTS & Spring Boot 4.2.1 Modular Monolith

- **Status:** Accepted
- **Date:** 2026-12-31

## Context
LetsAgri spans 13 distinct business domains (identity, farmer records, business sellers, communities, marketplace, crop calendar, weather, crop scan, expert advisory, CMS/content, notifications, moderation, and admin). Starting with microservices would add premature network, deployment, and distributed-transaction overhead for an initial launch team.

## Decision
Build `letsagri-backend` as a **modular monolith** using:
- **Java 25 LTS** (leveraging virtual threads for high-concurrency I/O against PostgreSQL, GCS, weather, and OTP adapters).
- **Spring Boot 4.2.1** (Spring Framework 7, Jakarta EE 11+, JSpecify null-safety, modular starters).
- **PostgreSQL 17** on Google Cloud SQL, managed strictly via **Flyway** migrations.
- **Package-by-domain modules** under `com.letsagri.<module>` with clear `api`, `application`, `domain`, and `infrastructure` boundaries.

## Consequences
- **Positive:** Simple local dev, single Cloud Run deployment, ACID transactions where needed, fast refactoring, straightforward OpenAPI generation.
- **Guardrail:** Cross-module reads/writes go through domain application services or Spring application events—never direct cross-module repository/table access.
- **Exit Path:** `cropscan` inference already runs asynchronously via `letsagri-ai` + Pub/Sub/Cloud Tasks; any other module can be extracted cleanly later.
