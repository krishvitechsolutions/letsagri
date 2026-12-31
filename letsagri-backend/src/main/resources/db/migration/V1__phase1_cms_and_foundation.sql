-- LetsAgri Phase 1: CMS, Brand Configuration, Knowledge Base, Enquiries & Admin Audit
-- Conventions: UUID PKs, TIMESTAMPTZ created_at/updated_at, explicit lifecycle statuses.

CREATE TABLE platform_settings (
    id                  UUID PRIMARY KEY,
    brand_name          VARCHAR(80)  NOT NULL,
    tagline_en          VARCHAR(240) NOT NULL,
    tagline_hi          VARCHAR(240) NOT NULL,
    support_email       VARCHAR(160) NOT NULL,
    support_phone       VARCHAR(40)  NOT NULL,
    headquarters        VARCHAR(200) NOT NULL,
    rating_text         VARCHAR(80)  NOT NULL,
    user_count_text     VARCHAR(80)  NOT NULL,
    supported_locales   TEXT         NOT NULL DEFAULT 'en,hi',
    marketplace_mode    VARCHAR(40)  NOT NULL DEFAULT 'LISTINGS_AND_ENQUIRIES',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE cms_banners (
    id                  UUID PRIMARY KEY,
    locale              VARCHAR(10)  NOT NULL,
    headline            VARCHAR(180) NOT NULL,
    subheadline         VARCHAR(360) NOT NULL,
    primary_cta_label   VARCHAR(60)  NOT NULL,
    primary_cta_href    VARCHAR(200) NOT NULL,
    secondary_cta_label VARCHAR(60),
    secondary_cta_href  VARCHAR(200),
    image_url           VARCHAR(400) NOT NULL,
    display_order       INT          NOT NULL DEFAULT 0,
    active              BOOLEAN      NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_cms_banners_locale_active ON cms_banners(locale, active, display_order);

CREATE TABLE articles (
    id                  UUID PRIMARY KEY,
    slug                VARCHAR(160) NOT NULL,
    locale              VARCHAR(10)  NOT NULL,
    category            VARCHAR(60)  NOT NULL,
    title               VARCHAR(200) NOT NULL,
    summary             VARCHAR(400) NOT NULL,
    body                TEXT         NOT NULL,
    source_reference    VARCHAR(300),
    reviewed_by         VARCHAR(120),
    status              VARCHAR(20)  NOT NULL DEFAULT 'DRAFT',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_articles_slug_locale UNIQUE (slug, locale),
    CONSTRAINT chk_articles_status CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED'))
);

CREATE INDEX idx_articles_locale_status ON articles(locale, status, category);

CREATE TABLE faqs (
    id                  UUID PRIMARY KEY,
    locale              VARCHAR(10)  NOT NULL,
    category            VARCHAR(60)  NOT NULL,
    question            VARCHAR(320) NOT NULL,
    answer              TEXT         NOT NULL,
    display_order       INT          NOT NULL DEFAULT 0,
    published           BOOLEAN      NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_faqs_locale_published ON faqs(locale, published, display_order);

CREATE TABLE contact_enquiries (
    id                  UUID PRIMARY KEY,
    full_name           VARCHAR(120) NOT NULL,
    phone_or_email      VARCHAR(160) NOT NULL,
    state               VARCHAR(80),
    enquiry_type        VARCHAR(30)  NOT NULL,
    message             TEXT         NOT NULL,
    status              VARCHAR(20)  NOT NULL DEFAULT 'NEW',
    triage_note         VARCHAR(500),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_enquiry_type CHECK (enquiry_type IN ('FARMER', 'BUSINESS', 'BUYER', 'EXPERT', 'PARTNER', 'GENERAL')),
    CONSTRAINT chk_enquiry_status CHECK (status IN ('NEW', 'IN_REVIEW', 'RESOLVED', 'SPAM'))
);

CREATE INDEX idx_enquiries_status_created ON contact_enquiries(status, created_at DESC);

CREATE TABLE admin_audit_events (
    id                  UUID PRIMARY KEY,
    actor               VARCHAR(160) NOT NULL,
    action              VARCHAR(80)  NOT NULL,
    entity_type         VARCHAR(60)  NOT NULL,
    entity_id           VARCHAR(120),
    summary             VARCHAR(500) NOT NULL,
    correlation_id      VARCHAR(80),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_events_created ON admin_audit_events(created_at DESC);

CREATE TABLE product_categories (
    id                  UUID PRIMARY KEY,
    slug                VARCHAR(80)  NOT NULL UNIQUE,
    name_en             VARCHAR(100) NOT NULL,
    name_hi             VARCHAR(100) NOT NULL,
    requires_approval   BOOLEAN      NOT NULL DEFAULT false,
    display_order       INT          NOT NULL DEFAULT 0,
    active              BOOLEAN      NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

INSERT INTO product_categories (id, slug, name_en, name_hi, requires_approval, display_order, active) VALUES
('00000000-0000-0000-0000-000000000401', 'grains', 'Grains & Cereals', 'अनाज', false, 1, true),
('00000000-0000-0000-0000-000000000402', 'vegetables', 'Fresh Vegetables', 'ताज़ी सब्ज़ियाँ', false, 2, true),
('00000000-0000-0000-0000-000000000403', 'fruits', 'Seasonal Fruits', 'मौसमी फल', false, 3, true),
('00000000-0000-0000-0000-000000000404', 'pulses', 'Pulses & Oilseeds', 'दालें व तिलहन', false, 4, true),
('00000000-0000-0000-0000-000000000405', 'seeds', 'Approved Seeds', 'प्रमाणित बीज', true, 5, true),
('00000000-0000-0000-0000-000000000406', 'organic-inputs', 'Organic Bio-Inputs', 'जैविक कृषि इनपुट', true, 6, true);

-- Initial Phase 1 Seed Data (CMS-managed defaults, editable via Admin Console)
INSERT INTO platform_settings (
    id, brand_name, tagline_en, tagline_hi, support_email, support_phone,
    headquarters, rating_text, user_count_text, supported_locales, marketplace_mode
) VALUES (
    '00000000-0000-0000-0000-000000000001',
    'LetsAgri',
    'Grow Green, Grow Better — Empowering Indian Agriculture',
    'हरा उगाएं, बेहतर उगाएं — भारतीय कृषि को सशक्त बनाएं',
    'namaste@letsagri.com',
    '+91 1800-000-0000',
    'India-wide Digital Platform',
    '4.6 Pilot Rating',
    '12k+ Farmers & Partners',
    'en,hi',
    'LISTINGS_AND_ENQUIRIES'
);

INSERT INTO cms_banners (
    id, locale, headline, subheadline, primary_cta_label, primary_cta_href,
    secondary_cta_label, secondary_cta_href, image_url, display_order, active
) VALUES
(
    '00000000-0000-0000-0000-000000000101',
    'en',
    'Grow Green, Grow Better. Empowering Agriculture.',
    'Discover sustainable farming solutions, verified crop guidance, and direct marketplace connections across India.',
    'Get Started',
    '/dashboard',
    'Explore Marketplace',
    '/marketplace',
    '/images/hero-farm.jpg',
    1,
    true
),
(
    '00000000-0000-0000-0000-000000000102',
    'hi',
    'हरा उगाएं, बेहतर उगाएं। भारतीय कृषि को सशक्त बनाएं।',
    'टिकाऊ खेती के समाधान, प्रमाणित फसल मार्गदर्शन और सीधे बाजार से जुड़ें।',
    'शुरू करें',
    '/dashboard',
    'बाज़ार देखें',
    '/marketplace',
    '/images/hero-farm.jpg',
    1,
    true
);

INSERT INTO articles (id, slug, locale, category, title, summary, body, source_reference, reviewed_by, status) VALUES
(
    '00000000-0000-0000-0000-000000000201',
    'soil-moisture-conservation-kharif',
    'en',
    'Soil Health',
    'Practical Soil Moisture Conservation Before Kharif Sowing',
    'Simple mulching, contour bunding, and organic matter practices that improve water retention without synthetic inputs.',
    'Conserving soil moisture before sowing reduces early-season crop stress and supports healthier root development. Adapt field preparation to local soil texture and rainfall patterns; consult your local extension officer or verified LetsAgri expert for plot-specific planning.',
    'ICAR Sustainable Soil Guidelines (Educational Summary)',
    'Agronomy Editorial Review',
    'PUBLISHED'
),
(
    '00000000-0000-0000-0000-000000000202',
    'safe-crop-photo-capture-guide',
    'en',
    'Crop Health',
    'How to Capture Clear Photos for Preliminary AI Crop Scanning',
    'Three quick steps—close leaf photo, whole-plant view, and wider field frame—to help experts and AI evaluate crop stress accurately.',
    'Natural morning or late-afternoon light works best. Avoid heavy shadows, keep the affected leaf steady inside the frame, and always include crop variety and sowing date. AI crop scan outputs are preliminary observations and not guaranteed diagnoses.',
    'LetsAgri Field Capture Protocol v1.0',
    'Agronomy Editorial Review',
    'PUBLISHED'
),
(
    '00000000-0000-0000-0000-000000000203',
    'soil-moisture-conservation-kharif',
    'hi',
    'मृदा स्वास्थ्य',
    'खरीफ बुवाई से पहले मिट्टी की नमी बचाने के व्यावहारिक तरीके',
    'पलवार (मल्चिंग), मेड़बंदी और जैविक पदार्थों के उपयोग से पानी की बचत और मिट्टी की उर्वरता बढ़ाएं।',
    'बुवाई से पहले मिट्टी की नमी बचाकर फसल को शुरुआती तनाव से सुरक्षित रखा जा सकता है। अपने खेत की मिट्टी और स्थानीय वर्षा के अनुसार तैयारी करें तथा आवश्यकता होने पर प्रमाणित कृषि विशेषज्ञ से सलाह लें।',
    'ICAR टिकाऊ मृदा दिशानिर्देश (शैक्षिक सारांश)',
    'कृषि संपादकीय समीक्षा',
    'PUBLISHED'
);

INSERT INTO faqs (id, locale, category, question, answer, display_order, published) VALUES
(
    '00000000-0000-0000-0000-000000000301',
    'en',
    'Marketplace',
    'Does LetsAgri collect payments or handle delivery at launch?',
    'No. At initial launch, the marketplace operates on a listings-and-direct-enquiries model. Buyers and sellers connect directly and finalize terms independently.',
    1,
    true
),
(
    '00000000-0000-0000-0000-000000000302',
    'en',
    'AI Crop Scan',
    'Is the AI Crop Scan a guaranteed diagnosis?',
    'No. Pilot coverage includes wheat, rice, cotton, and selected vegetables. Results are preliminary observations showing confidence and uncertainty, with escalation to verified experts when needed. We do not issue blanket chemical dosages.',
    2,
    true
),
(
    '00000000-0000-0000-0000-000000000303',
    'hi',
    'बाज़ार',
    'क्या लेट्सएग्री शुरुआत में भुगतान या डिलीवरी संभालता है?',
    'नहीं। शुरुआती लॉन्च में बाज़ार केवल लिस्टिंग और सीधी पूछताछ (Enquiry) पर आधारित है। खरीदार और विक्रेता आपस में सीधे संपर्क करके लेन-देन तय करते हैं।',
    1,
    true
);
