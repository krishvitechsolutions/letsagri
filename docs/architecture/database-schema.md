# Database Schema & Entity Conventions

All tables use:
- `UUID` primary keys (application-generated or `gen_random_uuid()`)
- `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- Explicit lifecycle/status columns (`DRAFT`, `PUBLISHED`, `ARCHIVED`, `PENDING`, `APPROVED`, `REJECTED`, etc.)
- Flyway versioned migrations in `letsagri-backend/src/main/resources/db/migration/V{n}__{name}.sql`
- No manual production schema edits; no large binary blobs stored in PostgreSQL (object keys reference Google Cloud Storage).

## Phase 1 Implemented Tables (`V1__phase1_cms_and_foundation.sql`)

| Table | Module | Purpose |
|---|---|---|
| `platform_settings` | `content` / `admin` | CMS-configurable brand name, tagline, logo key, contact info, social links, supported locales, feature flags |
| `cms_pages` | `content` | Service & info pages with EN/HI localized titles, summaries, SEO metadata, publish status |
| `cms_banners` | `content` | Hero slides/banners, CTA labels/links, sort order, active window |
| `articles` | `content` | Knowledge center articles/guides with crop/topic tags, locale, review metadata, source links |
| `faqs` | `content` | Localized FAQs ordered by category & display order |
| `contact_enquiries` | `content` | Public contact/partnership enquiries with status workflow (`NEW`, `IN_REVIEW`, `RESOLVED`, `SPAM`) |
| `admin_audit_events` | `admin` | Immutable audit log of CMS edits, config updates, and enquiry triage |

## Planned Phase 2–9 Tables (Module-Owned)

| Phase | Domain / Module | Indicative Entities |
|---|---|---|
| **2** | `identity` | `users`, `roles`, `permissions`, `user_roles`, `sessions`, `consent_records`, `verification_records`, `audit_events` |
| **2** | `farmer` | `farmer_profiles`, `farms`, `farm_plots`, `soil_tests`, `crop_cycles`, `crop_records`, `farm_preferences` |
| **2** | `business` | `businesses`, `business_profiles`, `business_documents`, `seller_profiles`, `seller_category_approvals`, `business_service_areas` |
| **3** | `cropcalendar` / `weather` | `crop_calendar_templates`, `crop_stage_activities`, `farmer_crop_schedules`, `reminders`, `weather_snapshots`, `weather_alerts` |
| **3+** | `notification` | `device_tokens`, `notification_preferences`, `notification_events`, `delivery_attempts` |
| **4** | `community` | `communities`, `community_memberships`, `community_invitations`, `community_posts`, `post_comments`, `reactions`, `moderation_reports` |
| **5** | `marketplace` | `product_categories`, `listings`, `listing_media`, `inventory_availability`, `buyer_enquiries`, `seller_responses`, `listing_reports` |
| **6** | `cropscan` | `crop_scan_cases`, `crop_scan_images`, `crop_scan_context`, `ai_scan_results`, `ai_model_versions`, `scan_feedback`, `expert_reviews` |
| **7** | `advisory` | `expert_profiles`, `expert_credentials`, `advisory_questions`, `advisory_assignments`, `advisory_responses`, `recommendation_sources` |
| **8** | `moderation` | `moderation_actions`, `appeals`, `fraud_flags`, `support_tickets` |
| **9** | *gated* | Orders, payment ledger, webhook events, refunds, settlements, logistics shipments |
