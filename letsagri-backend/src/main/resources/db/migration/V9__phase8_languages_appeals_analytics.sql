-- LetsAgri Phase 8: Regional-Language Expansion, Appeals, Fraud Flags & Platform Intelligence

CREATE TABLE supported_languages (
    code            VARCHAR(12)  PRIMARY KEY,
    display_name    VARCHAR(60)  NOT NULL,
    native_name     VARCHAR(80)  NOT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'PLANNED',
    coverage_pct    INT          NOT NULL DEFAULT 0 CHECK (coverage_pct >= 0 AND coverage_pct <= 100),
    fallback_code   VARCHAR(12)  NOT NULL DEFAULT 'en',
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_lang_status CHECK (status IN ('LIVE', 'REVIEW', 'PLANNED'))
);

INSERT INTO supported_languages (code, display_name, native_name, status, coverage_pct, fallback_code) VALUES
('en', 'English', 'English', 'LIVE', 100, 'en'),
('hi', 'Hindi', 'हिन्दी', 'LIVE', 100, 'en'),
('mr', 'Marathi', 'मराठी', 'REVIEW', 45, 'hi'),
('pa', 'Punjabi', 'ਪੰਜਾਬੀ', 'PLANNED', 10, 'hi'),
('gu', 'Gujarati', 'ગુજરાતી', 'PLANNED', 10, 'hi'),
('ta', 'Tamil', 'தமிழ்', 'PLANNED', 0, 'en'),
('te', 'Telugu', 'తెలుగు', 'PLANNED', 0, 'en');

CREATE TABLE appeals (
    id                  UUID PRIMARY KEY,
    appellant_user_id   UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entity_type         VARCHAR(24)  NOT NULL,
    entity_id           UUID         NOT NULL,
    reason              VARCHAR(600) NOT NULL,
    status              VARCHAR(24)  NOT NULL DEFAULT 'OPEN',
    reviewer            VARCHAR(160),
    resolution_note     VARCHAR(500),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_appeal_entity CHECK (entity_type IN ('LISTING', 'POST', 'VERIFICATION', 'ACCOUNT')),
    CONSTRAINT chk_appeal_status CHECK (status IN ('OPEN', 'UPHELD', 'OVERTURNED'))
);

CREATE INDEX idx_appeals_status_created ON appeals(status, created_at DESC);

CREATE TABLE fraud_flags (
    id                  UUID PRIMARY KEY,
    entity_type         VARCHAR(24)  NOT NULL,
    entity_id           UUID         NOT NULL,
    signal_code         VARCHAR(60)  NOT NULL,
    severity            VARCHAR(16)  NOT NULL,
    status              VARCHAR(20)  NOT NULL DEFAULT 'OPEN',
    details             VARCHAR(500),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_fraud_severity CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH')),
    CONSTRAINT chk_fraud_status CHECK (status IN ('OPEN', 'CLEARED', 'CONFIRMED'))
);
