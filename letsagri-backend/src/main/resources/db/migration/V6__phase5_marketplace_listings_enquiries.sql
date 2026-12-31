-- LetsAgri Phase 5: Marketplace Listings & Direct Buyer-Seller Enquiries (NO payments, checkout, or logistics)
-- Guardrail: Approved-category listings require verified business seller status.

CREATE TABLE listings (
    id                  UUID PRIMARY KEY,
    seller_user_id      UUID,
    seller_name         VARCHAR(140) NOT NULL,
    seller_type         VARCHAR(24)  NOT NULL,
    category_slug       VARCHAR(80)  NOT NULL,
    title_en            VARCHAR(160) NOT NULL,
    title_hi            VARCHAR(160) NOT NULL,
    variety_or_spec     VARCHAR(120),
    description         VARCHAR(800) NOT NULL,
    quantity            NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
    unit                VARCHAR(40)  NOT NULL,
    expected_price_inr  NUMERIC(12,2) NOT NULL CHECK (expected_price_inr > 0),
    season              VARCHAR(30)  NOT NULL DEFAULT 'Seasonal',
    state               VARCHAR(80)  NOT NULL,
    district            VARCHAR(80)  NOT NULL,
    compliance_ref      VARCHAR(160),
    status              VARCHAR(24)  NOT NULL DEFAULT 'PENDING_REVIEW',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_listing_seller_type CHECK (seller_type IN ('FARMER', 'VERIFIED_BUSINESS')),
    CONSTRAINT chk_listing_status CHECK (status IN ('PENDING_REVIEW', 'APPROVED', 'PAUSED', 'REJECTED', 'EXPIRED', 'REMOVED'))
);

CREATE INDEX idx_listings_status_cat ON listings(status, category_slug, state);

CREATE TABLE buyer_enquiries (
    id                  UUID PRIMARY KEY,
    listing_id          UUID         NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    buyer_user_id       UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    buyer_name          VARCHAR(120) NOT NULL,
    buyer_contact       VARCHAR(160) NOT NULL,
    quantity_requested  NUMERIC(12,2),
    message             VARCHAR(1000) NOT NULL,
    status              VARCHAR(24)  NOT NULL DEFAULT 'OPEN',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_buyer_enq_status CHECK (status IN ('OPEN', 'RESPONDED', 'CLOSED'))
);

CREATE INDEX idx_buyer_enquiries_listing ON buyer_enquiries(listing_id, status);

CREATE TABLE seller_responses (
    id                  UUID PRIMARY KEY,
    enquiry_id          UUID         NOT NULL REFERENCES buyer_enquiries(id) ON DELETE CASCADE,
    seller_user_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    response_text       VARCHAR(1000) NOT NULL,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE listing_reports (
    id                  UUID PRIMARY KEY,
    listing_id          UUID         NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    reporter_user_id    UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason              VARCHAR(40)  NOT NULL,
    details             VARCHAR(500),
    status              VARCHAR(24)  NOT NULL DEFAULT 'OPEN',
    reviewer            VARCHAR(160),
    resolution_note     VARCHAR(500),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_listing_report_reason CHECK (reason IN ('SCAM', 'MISLEADING_CLAIM', 'PROHIBITED_ITEM', 'WRONG_PRICE', 'OTHER')),
    CONSTRAINT chk_listing_report_status CHECK (status IN ('OPEN', 'REMOVED', 'DISMISSED'))
);

-- Seed approved public showcase listings (zero checkout/payment promises)
INSERT INTO listings (
    id, seller_user_id, seller_name, seller_type, category_slug, title_en, title_hi,
    variety_or_spec, description, quantity, unit, expected_price_inr, season, state, district, status
) VALUES
(
    '50000000-0000-0000-0000-000000000001',
    NULL,
    'Kisan Unnati FPO',
    'FARMER',
    'grains',
    'Sharbati Wheat',
    'शरबती गेहूं',
    'Grade A • Sun-dried',
    'Cleaned whole-grain Sharbati wheat harvested this season. Contact seller directly for moisture details and pickup.',
    40.00,
    'quintal',
    2850.00,
    'Rabi',
    'Madhya Pradesh',
    'Sehore',
    'APPROVED'
),
(
    '50000000-0000-0000-0000-000000000002',
    NULL,
    'GreenLeaf Growers',
    'FARMER',
    'vegetables',
    'Fresh Baby Spinach',
    'ताज़ा पालक',
    'Local Field Harvest',
    'Morning-cut tender spinach bundled in breathable crates for local mandis and retail buyers.',
    120.00,
    'kg',
    32.00,
    'Seasonal',
    'Maharashtra',
    'Nashik',
    'APPROVED'
),
(
    '50000000-0000-0000-0000-000000000003',
    NULL,
    'KrishiBeej Agro Pvt Ltd',
    'VERIFIED_BUSINESS',
    'seeds',
    'Certified Soybean Seed',
    'प्रमाणित सोयाबीन बीज',
    'JS-2034 • Lot Certified',
    'Approved-category seed pack with lot germination reference shared on direct seller enquiry.',
    200.00,
    '20 kg bag',
    1950.00,
    'Kharif',
    'Madhya Pradesh',
    'Indore',
    'APPROVED'
);
