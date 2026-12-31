-- LetsAgri Phase 6: AI Crop Scan Pilot (Async Job Tracking, Safety Gating, Uncertainty Routing & Expert Overrides)
-- Safety: Database constraint enforces allow_dosage_guidance = false (NO blanket pesticide/fertiliser dosages).

CREATE TABLE ai_model_versions (
    id                      UUID PRIMARY KEY,
    model_version           VARCHAR(60)  NOT NULL UNIQUE,
    policy_version          VARCHAR(60)  NOT NULL,
    supported_crops         VARCHAR(240) NOT NULL,
    min_confidence_pct      INT          NOT NULL,
    status                  VARCHAR(24)  NOT NULL DEFAULT 'PILOT_DRAFT',
    created_at              TIMESTAMPTZ  NOT NULL DEFAULT now()
);

INSERT INTO ai_model_versions (id, model_version, policy_version, supported_crops, min_confidence_pct, status) VALUES
(
    '60000000-0000-0000-0000-000000000001',
    'pilot-v0.1.0',
    'safety-v1.0',
    'wheat,rice,cotton,tomato',
    78,
    'PILOT_DRAFT'
);

CREATE TABLE crop_scan_cases (
    id                      UUID PRIMARY KEY,
    farmer_user_id          UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farm_plot_id            UUID         REFERENCES farm_plots(id) ON DELETE SET NULL,
    crop_name               VARCHAR(80)  NOT NULL,
    variety                 VARCHAR(80),
    growth_stage            VARCHAR(60),
    state                   VARCHAR(80),
    district                VARCHAR(80),
    symptoms_note           VARCHAR(600),
    training_consent_granted BOOLEAN     NOT NULL DEFAULT false,
    status                  VARCHAR(24)  NOT NULL DEFAULT 'AWAITING_UPLOAD',
    created_at              TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_scan_status CHECK (status IN ('AWAITING_UPLOAD', 'PENDING', 'COMPLETED', 'ESCALATED', 'EXPERT_REVIEWED'))
);

CREATE INDEX idx_scan_cases_farmer ON crop_scan_cases(farmer_user_id, created_at DESC);

CREATE TABLE crop_scan_images (
    id                      UUID PRIMARY KEY,
    scan_case_id            UUID         NOT NULL REFERENCES crop_scan_cases(id) ON DELETE CASCADE,
    object_key              VARCHAR(400) NOT NULL,
    photo_role              VARCHAR(24)  NOT NULL DEFAULT 'LEAF_CLOSEUP',
    quality_ok              BOOLEAN      NOT NULL DEFAULT true,
    uploaded_at             TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_photo_role CHECK (photo_role IN ('LEAF_CLOSEUP', 'WHOLE_PLANT', 'FIELD_VIEW'))
);

CREATE TABLE ai_scan_results (
    id                      UUID PRIMARY KEY,
    scan_case_id            UUID         NOT NULL UNIQUE REFERENCES crop_scan_cases(id) ON DELETE CASCADE,
    model_version           VARCHAR(60)  NOT NULL,
    policy_version          VARCHAR(60)  NOT NULL,
    decision                VARCHAR(32)  NOT NULL,
    candidate_issue         VARCHAR(160) NOT NULL,
    confidence_pct          INT          NOT NULL CHECK (confidence_pct >= 0 AND confidence_pct <= 100),
    uncertainty_note        VARCHAR(400) NOT NULL,
    safe_next_steps         VARCHAR(600) NOT NULL,
    allow_dosage_guidance   BOOLEAN      NOT NULL DEFAULT false CHECK (allow_dosage_guidance = false),
    created_at              TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_ai_decision CHECK (decision IN ('PRELIMINARY_OBSERVATION', 'REQUEST_BETTER_PHOTO', 'UNSUPPORTED_CROP', 'ESCALATE_TO_EXPERT'))
);

CREATE TABLE expert_scan_reviews (
    id                      UUID PRIMARY KEY,
    scan_case_id            UUID         NOT NULL REFERENCES crop_scan_cases(id) ON DELETE CASCADE,
    reviewer                VARCHAR(160) NOT NULL,
    original_ai_issue       VARCHAR(160) NOT NULL,
    expert_assessment       VARCHAR(800) NOT NULL,
    override_applied        BOOLEAN      NOT NULL DEFAULT false,
    sources                 VARCHAR(300),
    reviewed_at             TIMESTAMPTZ  NOT NULL DEFAULT now()
);
