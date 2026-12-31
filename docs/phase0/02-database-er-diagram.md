# Phase 0 Deliverable 2: Database ER Diagram (PostgreSQL 17)

All entities use `UUID` primary keys, `TIMESTAMPTZ created_at / updated_at`, explicit lifecycle status fields, and Flyway migrations (`V1__...` implemented; `V2+` planned per phase). Large images/documents live in **Google Cloud Storage**; only object keys and metadata are stored in PostgreSQL.

## Phase 1 Implemented Schema (`V1__phase1_cms_and_foundation.sql`)

```mermaid
erDiagram
    PLATFORM_SETTINGS {
        uuid id PK
        varchar brand_name
        varchar tagline_en
        varchar tagline_hi
        varchar support_email
        varchar support_phone
        varchar headquarters
        varchar rating_text
        varchar user_count_text
        text supported_locales
        varchar marketplace_mode
        timestamptz updated_at
    }

    CMS_BANNERS {
        uuid id PK
        varchar locale
        varchar headline
        varchar subheadline
        varchar primary_cta_label
        varchar primary_cta_href
        varchar image_url
        int display_order
        boolean active
    }

    ARTICLES {
        uuid id PK
        varchar slug
        varchar locale
        varchar category
        varchar title
        varchar summary
        text body
        varchar source_reference
        varchar reviewed_by
        varchar status
    }

    FAQS {
        uuid id PK
        varchar locale
        varchar category
        varchar question
        text answer
        int display_order
        boolean published
    }

    PRODUCT_CATEGORIES {
        uuid id PK
        varchar slug UK
        varchar name_en
        varchar name_hi
        boolean requires_approval
        int display_order
        boolean active
    }

    CONTACT_ENQUIRIES {
        uuid id PK
        varchar full_name
        varchar phone_or_email
        varchar state
        varchar enquiry_type
        text message
        varchar status
        varchar triage_note
        timestamptz created_at
    }

    ADMIN_AUDIT_EVENTS {
        uuid id PK
        varchar actor
        varchar action
        varchar entity_type
        varchar entity_id
        varchar summary
        varchar correlation_id
        timestamptz created_at
    }
```

## Full Platform Domain ER Diagram (Phases 2–8 Target)

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : grants
    USERS ||--o{ CONSENT_RECORDS : records
    USERS ||--o| FARMER_PROFILES : owns
    USERS ||--o| BUSINESS_PROFILES : owns
    USERS ||--o| EXPERT_PROFILES : owns

    FARMER_PROFILES ||--o{ FARMS : manages
    FARMS ||--o{ FARM_PLOTS : contains
    FARM_PLOTS ||--o{ CROP_CYCLES : tracks
    FARM_PLOTS ||--o{ SOIL_TESTS : logs
    CROP_CYCLES ||--o{ FARMER_CROP_SCHEDULES : generates
    CROP_CALENDAR_TEMPLATES ||--o{ FARMER_CROP_SCHEDULES : instantiates

    BUSINESS_PROFILES ||--o{ BUSINESS_DOCUMENTS : uploads
    BUSINESS_PROFILES ||--o{ SELLER_CATEGORY_APPROVALS : holds
    PRODUCT_CATEGORIES ||--o{ SELLER_CATEGORY_APPROVALS : governs

    PRODUCT_CATEGORIES ||--o{ LISTINGS : categorizes
    USERS ||--o{ LISTINGS : publishes
    LISTINGS ||--o{ LISTING_MEDIA : displays
    LISTINGS ||--o{ BUYER_ENQUIRIES : receives
    BUYER_ENQUIRIES ||--o{ SELLER_RESPONSES : answered_by

    USERS ||--o{ COMMUNITY_MEMBERSHIPS : joins
    COMMUNITIES ||--o{ COMMUNITY_MEMBERSHIPS : contains
    COMMUNITIES ||--o{ COMMUNITY_POSTS : hosts
    COMMUNITY_POSTS ||--o{ POST_COMMENTS : receives
    COMMUNITY_POSTS ||--o{ MODERATION_REPORTS : flagged_by

    FARM_PLOTS ||--o{ CROP_SCAN_CASES : context_for
    USERS ||--o{ CROP_SCAN_CASES : submits
    CROP_SCAN_CASES ||--o{ CROP_SCAN_IMAGES : stores
    CROP_SCAN_CASES ||--o{ AI_SCAN_RESULTS : yields
    AI_MODEL_VERSIONS ||--o{ AI_SCAN_RESULTS : produces
    CROP_SCAN_CASES ||--o{ EXPERT_REVIEWS : escalated_to
    EXPERT_PROFILES ||--o{ EXPERT_REVIEWS : reviews

    EXPERT_PROFILES ||--o{ ADVISORY_ASSIGNMENTS : assigned
    ADVISORY_QUESTIONS ||--o{ ADVISORY_ASSIGNMENTS : routed_via
    ADVISORY_ASSIGNMENTS ||--o{ ADVISORY_RESPONSES : produces

    USERS ||--o{ DEVICE_TOKENS : registers
    USERS ||--o{ NOTIFICATION_EVENTS : receives
    ADMIN_AUDIT_EVENTS {
        uuid id PK
        varchar actor
        varchar action
    }
```

## Key Data Integrity Rules
1. **No direct cross-module SQL joins** across domain services where an application API boundary exists.
2. **Auditability:** All verification decisions, CMS changes, listing takedowns, moderation actions, and AI expert overrides write immutable audit records.
3. **Consent Isolation:** `crop_scan_cases` stores an explicit `training_consent_granted` flag separate from diagnostic submission consent.
4. **No payment tables in MVP:** Orders, payment ledger, refunds, and settlements are deferred to Phase 9.
