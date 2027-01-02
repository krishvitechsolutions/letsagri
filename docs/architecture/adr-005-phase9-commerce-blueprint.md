# ADR-005: Phase 9 Commerce Blueprint (Dormant & Legal-Gated)

- **Status:** Proposed — **Dormant / Legal-Gated (NOT Approved for Implementation)**
- **Date:** 2027-01-02
- **Applies To:** Future Marketplace Transactional Commerce (Orders, Payments, Settlements, Refunds, Logistics)

> [!CAUTION]
> **Hard Launch Boundary:** At launch and through Phase 8, the LetsAgri marketplace operates strictly on a **listings-and-direct-enquiries model**. No checkout flows, payment collection, escrow/settlement, refunds, tax invoicing, or logistics dispatch may be built or enabled in production until every gate in Section 5 is signed off.

## 1. Context

Farmers, FPOs, and verified agribusinesses currently connect directly via `marketplace` listings and enquiries (`letsagri-backend/src/main/java/com/letsagri/marketplace`). Expanding into platform-facilitated transactions introduces substantial regulatory, tax, fraud, dispute, and operational obligations across India (including RBI payment aggregator/intermediary norms, GST/TCS e-commerce operator obligations, state APMC/agricultural marketing rules, and consumer grievance SLAs).

This ADR records the **target architecture only** so Phase 1–8 module boundaries stay clean without prematurely writing payment code or database tables.

## 2. Proposed Dormant Architecture

When activated after sign-off, transactional commerce MUST be added as isolated modules inside the modular monolith (or extracted services if volume warrants), keeping existing `marketplace` listings decoupled:

```mermaid
flowchart LR
    Listing["marketplace (existing listings & enquiries)"]
    Flag["Kill Switch: commerce.checkout.enabled=false"]
    Order["orders (dormant)"]
    Pay["payments (dormant, PA adapter)"]
    Ledger["settlements_ledger (dormant, double-entry)"]
    Refund["refunds_disputes (dormant)"]
    Ship["logistics (dormant, carrier adapter)"]
    Tax["tax_invoicing (dormant, GST/TCS)"]

    Listing --> Flag
    Flag -.->|"Only when approved"| Order
    Order -.-> Pay
    Pay -.-> Ledger
    Pay -.-> Refund
    Order -.-> Ship
    Order -.-> Tax
```

### Module Responsibilities (Design Only — No Tables/Code Yet)
| Future Module | Responsibility | Isolation Rule |
| :--- | :--- | :--- |
| `orders` | Immutable order snapshots (price, quantity, unit, seller verification status at purchase time), state machine (`DRAFT → CONFIRMED → FULFILLED / CANCELLED`). | Never mutate historical `listings` to track order state. |
| `payments` | Adapter interface over an RBI-authorized Payment Aggregator (no raw card/UPI credential storage; PCI DSS scope minimized via hosted checkout/tokenization). | Mandatory `Idempotency-Key` on payment creation; HMAC webhook signature verification + replay window check. |
| `settlements` | Append-only double-entry ledger tracking buyer funds, platform commission (CMS-configurable), TCS/TDS withholdings, and seller payouts. | **No in-place balance updates**; every adjustment is a balanced reversing/crediting entry. |
| `refunds` | Partial/full refund workflows linked to dispute records and moderation/appeal outcomes (`moderation` module). | Dual-control approval (`ROLE_ADMIN` + finance reviewer) above configurable INR thresholds. |
| `logistics` | Carrier/FPO pickup adapter, tracking status events, and proof-of-delivery capture. | Optional per category; perishable produce rules configured in Admin CMS. |
| `tax_invoicing` | GST-compliant invoice generation, HSN/SAC codes, and TCS reporting exports. | Configurable tax rules stored in Admin CMS and reviewed by tax counsel before activation. |

## 3. Non-Negotiable Technical & Security Guardrails

1. **Hard-Off Feature Flag:** `letsagri.commerce.checkout-enabled` defaults to `false` across all environments and cannot be toggled from client apps.
2. **Zero PII/Financial Data in Public Caches:** All order, payout, bank/UPI metadata, and invoice endpoints must emit `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, and require authenticated ownership checks (`403` on cross-account access).
3. **Immutable Audit Trail:** Every order state transition, payment webhook event, refund, payout hold/release, and manual override records actor, timestamp, correlation ID, and reason in `admin_audit_events` / financial audit logs.
4. **No Stored Secrets:** Payment aggregator API keys, webhook secrets, and payout certificates live exclusively in GCP Secret Manager and are injected at runtime.
5. **Graceful Degradation:** If the payment aggregator or logistics partner is unavailable, checkout fails closed (`503`) with zero double-charges — direct buyer–seller enquiry flow continues uninterrupted.

## 4. Explicitly Out of Scope Until Approved

- Adding Flyway migrations for `orders`, `payments`, `settlements`, `refunds`, or `invoices`.
- Adding payment gateway SDK dependencies to `letsagri-backend/pom.xml` or `letsagri-web/package.json`.
- Displaying "Buy Now", cart, checkout, or payment promises in web/mobile UI.
- Collecting bank account numbers, PAN, or GSTIN for payouts without updated explicit consents and encrypted storage design.

## 5. Mandatory Go-Live Gate Checklist

All five sign-offs must be documented in writing before opening any Phase 9 implementation PR:

- [ ] **Legal Counsel:** Marketplace intermediary vs. inventory model confirmed; state-level agricultural trade/APMC compliance verified; updated Terms of Service, Privacy Notice, and Refund/Cancellation Policy approved.
- [ ] **Payment Compliance (RBI):** Authorized Payment Aggregator selected; escrow/nodal flow and seller KYC/AML obligations confirmed; no direct storage of restricted payment instruments.
- [ ] **Tax & Finance:** GST, HSN/SAC classification, e-commerce operator TCS/TDS obligations, and reconciliation SOP signed off by qualified CA/tax advisor.
- [ ] **Operations & Grievance Redressal:** Customer support desk, dispute escalation SLAs, refund turnaround policy, and fraud monitoring playbooks staffed and tested.
- [ ] **Security & Engineering:** Threat model, idempotency/webhook replay tests, double-entry ledger reconciliation tests, and DR backup/restore drills passed on staging.
