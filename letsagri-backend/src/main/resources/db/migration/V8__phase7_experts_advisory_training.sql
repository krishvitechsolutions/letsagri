-- LetsAgri Phase 7: Verified Expert Network, Advisory Questions, Evidence-Backed Responses & Training Sessions

CREATE TABLE expert_profiles (
    id                  UUID PRIMARY KEY,
    user_id             UUID         NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    full_name           VARCHAR(120) NOT NULL,
    qualification       VARCHAR(200) NOT NULL,
    specialization      VARCHAR(160) NOT NULL,
    regions             VARCHAR(200) NOT NULL,
    languages           VARCHAR(80)  NOT NULL DEFAULT 'en,hi',
    response_sla_hours  INT          NOT NULL DEFAULT 24,
    verification_status VARCHAR(24)  NOT NULL DEFAULT 'PENDING',
    disclosure_note     VARCHAR(300),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_expert_status CHECK (verification_status IN ('PENDING', 'APPROVED', 'REJECTED'))
);

CREATE TABLE advisory_questions (
    id                  UUID PRIMARY KEY,
    farmer_user_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    crop_name           VARCHAR(80)  NOT NULL,
    subject             VARCHAR(180) NOT NULL,
    question_body       TEXT         NOT NULL,
    state               VARCHAR(80),
    district            VARCHAR(80),
    assigned_expert_id  UUID,
    status              VARCHAR(24)  NOT NULL DEFAULT 'OPEN',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_advisory_status CHECK (status IN ('OPEN', 'ASSIGNED', 'ANSWERED', 'CLOSED'))
);

CREATE INDEX idx_advisory_farmer ON advisory_questions(farmer_user_id, created_at DESC);

CREATE TABLE advisory_responses (
    id                  UUID PRIMARY KEY,
    question_id         UUID         NOT NULL REFERENCES advisory_questions(id) ON DELETE CASCADE,
    expert_user_id      UUID,
    responder_label     VARCHAR(160) NOT NULL,
    response_body       TEXT         NOT NULL,
    evidence_sources    VARCHAR(400) NOT NULL,
    limitations_note    VARCHAR(400) NOT NULL,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE training_sessions (
    id                      UUID PRIMARY KEY,
    title_en                VARCHAR(200) NOT NULL,
    title_hi                VARCHAR(200) NOT NULL,
    topic                   VARCHAR(80)  NOT NULL,
    mode                    VARCHAR(24)  NOT NULL DEFAULT 'ONLINE',
    session_date            TIMESTAMPTZ  NOT NULL,
    language                VARCHAR(24)  NOT NULL DEFAULT 'en,hi',
    host_name               VARCHAR(140) NOT NULL,
    sponsorship_disclosed   BOOLEAN      NOT NULL DEFAULT false,
    status                  VARCHAR(24)  NOT NULL DEFAULT 'UPCOMING',
    CONSTRAINT chk_training_mode CHECK (mode IN ('ONLINE', 'IN_PERSON')),
    CONSTRAINT chk_training_status CHECK (status IN ('UPCOMING', 'COMPLETED', 'CANCELLED'))
);

CREATE TABLE training_registrations (
    id                  UUID PRIMARY KEY,
    session_id          UUID         NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    registered_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_training_reg UNIQUE (session_id, user_id)
);

INSERT INTO training_sessions (id, title_en, title_hi, topic, mode, session_date, language, host_name, sponsorship_disclosed, status) VALUES
(
    '70000000-0000-0000-0000-000000000001',
    'Soil Moisture Conservation & Mulching Live Webinar',
    'मिट्टी की नमी संरक्षण और मल्चिंग पर लाइव वेबिनार',
    'Soil Health',
    'ONLINE',
    '2027-01-20T10:30:00Z',
    'en,hi',
    'LetsAgri Agronomy Desk',
    false,
    'UPCOMING'
),
(
    '70000000-0000-0000-0000-000000000002',
    'Safe Crop Scouting & Guided Photo Capture Workshop',
    'सुरक्षित फसल निरीक्षण और मार्गदर्शित फ़ोटो स्कैन कार्यशाला',
    'Crop Health',
    'ONLINE',
    '2027-01-28T11:00:00Z',
    'hi',
    'Independent Extension Panel',
    false,
    'UPCOMING'
);
