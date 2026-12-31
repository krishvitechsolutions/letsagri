-- LetsAgri Phase 2: Identity, Roles, Consents, Verification, Farmer/Farm Records & Business Profiles
-- Conventions: UUID PKs, TIMESTAMPTZ created_at/updated_at, explicit lifecycle statuses, no binary blobs.

CREATE TABLE users (
    id                  UUID PRIMARY KEY,
    phone_or_email      VARCHAR(160) NOT NULL UNIQUE,
    full_name           VARCHAR(120) NOT NULL,
    preferred_locale    VARCHAR(10)  NOT NULL DEFAULT 'en',
    password_hash       VARCHAR(255),
    account_status      VARCHAR(24)  NOT NULL DEFAULT 'PENDING_VERIFICATION',
    verified_badge      BOOLEAN      NOT NULL DEFAULT false,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_users_status CHECK (account_status IN ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'DELETED')),
    CONSTRAINT chk_users_locale CHECK (preferred_locale IN ('en', 'hi'))
);

CREATE TABLE roles (
    id                  UUID PRIMARY KEY,
    code                VARCHAR(40)  NOT NULL UNIQUE,
    description         VARCHAR(200) NOT NULL
);

INSERT INTO roles (id, code, description) VALUES
('10000000-0000-0000-0000-000000000001', 'FARMER', 'Registered farmer user'),
('10000000-0000-0000-0000-000000000002', 'BUSINESS', 'Registered agribusiness / seller'),
('10000000-0000-0000-0000-000000000003', 'BUYER', 'Registered produce/input buyer'),
('10000000-0000-0000-0000-000000000004', 'EXPERT', 'Verified agriculture expert'),
('10000000-0000-0000-0000-000000000005', 'MODERATOR', 'Trust & safety reviewer'),
('10000000-0000-0000-0000-000000000006', 'ADMIN', 'Platform administrator'),
('10000000-0000-0000-0000-000000000007', 'SUPER_ADMIN', 'Super administrator');

CREATE TABLE user_roles (
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id             UUID         NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE otp_challenges (
    id                  UUID PRIMARY KEY,
    destination         VARCHAR(160) NOT NULL,
    code_hash           VARCHAR(255) NOT NULL,
    purpose             VARCHAR(30)  NOT NULL,
    attempts            INT          NOT NULL DEFAULT 0,
    expires_at          TIMESTAMPTZ  NOT NULL,
    consumed_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_otp_purpose CHECK (purpose IN ('REGISTER', 'LOGIN', 'RECOVERY'))
);

CREATE INDEX idx_otp_dest_created ON otp_challenges(destination, created_at DESC);

CREATE TABLE consent_records (
    id                  UUID PRIMARY KEY,
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    consent_type        VARCHAR(40)  NOT NULL,
    granted             BOOLEAN      NOT NULL,
    policy_version      VARCHAR(24)  NOT NULL DEFAULT 'v3.0',
    source_channel      VARCHAR(24)  NOT NULL DEFAULT 'WEB',
    recorded_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_consent_type CHECK (consent_type IN ('TERMS_AND_PRIVACY', 'LOCATION', 'CAMERA', 'NOTIFICATIONS', 'AI_TRAINING_OPT_IN'))
);

CREATE INDEX idx_consents_user_type ON consent_records(user_id, consent_type, recorded_at DESC);

CREATE TABLE verification_records (
    id                  UUID PRIMARY KEY,
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entity_type         VARCHAR(24)  NOT NULL,
    status              VARCHAR(24)  NOT NULL DEFAULT 'PENDING',
    reviewer            VARCHAR(160),
    decision_reason     VARCHAR(500),
    valid_until         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_verif_entity CHECK (entity_type IN ('FARMER', 'BUSINESS', 'EXPERT')),
    CONSTRAINT chk_verif_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED', 'EXPIRED'))
);

CREATE INDEX idx_verifications_status_created ON verification_records(status, created_at DESC);

CREATE TABLE farmer_profiles (
    id                  UUID PRIMARY KEY,
    user_id             UUID         NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    state               VARCHAR(80)  NOT NULL,
    district            VARCHAR(80)  NOT NULL,
    village_or_town     VARCHAR(120),
    profile_visibility  VARCHAR(24)  NOT NULL DEFAULT 'PRIVATE',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_farmer_vis CHECK (profile_visibility IN ('PRIVATE', 'COMMUNITY', 'PUBLIC_MINIMAL'))
);

CREATE TABLE farms (
    id                  UUID PRIMARY KEY,
    farmer_profile_id   UUID         NOT NULL REFERENCES farmer_profiles(id) ON DELETE CASCADE,
    farm_name           VARCHAR(120) NOT NULL,
    total_area_acres    NUMERIC(10,2) NOT NULL CHECK (total_area_acres > 0),
    soil_type           VARCHAR(60),
    irrigation_type     VARCHAR(60),
    state               VARCHAR(80),
    district            VARCHAR(80),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_farms_farmer ON farms(farmer_profile_id);

CREATE TABLE farm_plots (
    id                  UUID PRIMARY KEY,
    farm_id             UUID         NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
    plot_name           VARCHAR(80)  NOT NULL,
    area_acres          NUMERIC(10,2) NOT NULL CHECK (area_acres > 0),
    crop_name           VARCHAR(80),
    crop_variety        VARCHAR(80),
    sowing_date         DATE,
    growth_stage        VARCHAR(60),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE soil_tests (
    id                  UUID PRIMARY KEY,
    farm_plot_id        UUID         NOT NULL REFERENCES farm_plots(id) ON DELETE CASCADE,
    tested_date         DATE         NOT NULL,
    ph_level            NUMERIC(4,2),
    organic_carbon_pct  NUMERIC(5,2),
    nitrogen_level      VARCHAR(30),
    phosphorus_level    VARCHAR(30),
    potassium_level     VARCHAR(30),
    lab_name            VARCHAR(120),
    notes               VARCHAR(400),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE business_profiles (
    id                  UUID PRIMARY KEY,
    user_id             UUID         NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    business_name       VARCHAR(160) NOT NULL,
    business_type       VARCHAR(60)  NOT NULL,
    gst_or_reg_ref      VARCHAR(60),
    service_states      VARCHAR(300),
    contact_email       VARCHAR(160),
    contact_phone       VARCHAR(40),
    requested_categories VARCHAR(400),
    document_object_key VARCHAR(400),
    verification_status VARCHAR(24)  NOT NULL DEFAULT 'PENDING',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_biz_status CHECK (verification_status IN ('PENDING', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED'))
);

CREATE INDEX idx_business_status ON business_profiles(verification_status);
