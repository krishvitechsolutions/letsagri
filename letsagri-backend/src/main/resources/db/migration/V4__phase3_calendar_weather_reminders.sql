-- LetsAgri Phase 3: Crop Calendar Templates, Activities, Farmer Reminders, Weather Snapshots & Notification Preferences
-- Guardrail: Educational schedules only; NO blanket pesticide or fertiliser dosages.

CREATE TABLE crop_calendar_templates (
    id                  UUID PRIMARY KEY,
    crop_name           VARCHAR(80)  NOT NULL,
    region              VARCHAR(80)  NOT NULL DEFAULT 'India-wide',
    season              VARCHAR(40)  NOT NULL,
    summary_en          VARCHAR(320) NOT NULL,
    summary_hi          VARCHAR(320) NOT NULL,
    reviewed_by         VARCHAR(120) NOT NULL,
    source_reference    VARCHAR(240),
    active              BOOLEAN      NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_calendar_templates_crop ON crop_calendar_templates(crop_name, active);

CREATE TABLE crop_stage_activities (
    id                  UUID PRIMARY KEY,
    template_id         UUID         NOT NULL REFERENCES crop_calendar_templates(id) ON DELETE CASCADE,
    growth_stage        VARCHAR(60)  NOT NULL,
    day_offset          INT          NOT NULL,
    title_en            VARCHAR(180) NOT NULL,
    title_hi            VARCHAR(180) NOT NULL,
    guidance_en         VARCHAR(500) NOT NULL,
    guidance_hi         VARCHAR(500) NOT NULL,
    activity_type       VARCHAR(40)  NOT NULL,
    CONSTRAINT chk_activity_type CHECK (activity_type IN ('MONITORING', 'IRRIGATION', 'SOIL', 'HARVEST', 'PLANNING'))
);

CREATE INDEX idx_stage_activities_template ON crop_stage_activities(template_id, day_offset);

CREATE TABLE farmer_reminders (
    id                  UUID PRIMARY KEY,
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farm_plot_id        UUID         REFERENCES farm_plots(id) ON DELETE SET NULL,
    title               VARCHAR(180) NOT NULL,
    notes               VARCHAR(400),
    due_date            DATE         NOT NULL,
    status              VARCHAR(24)  NOT NULL DEFAULT 'PENDING',
    source_type         VARCHAR(24)  NOT NULL DEFAULT 'CUSTOM',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_reminder_status CHECK (status IN ('PENDING', 'COMPLETED', 'DISMISSED')),
    CONSTRAINT chk_reminder_source CHECK (source_type IN ('CUSTOM', 'CALENDAR_TEMPLATE'))
);

CREATE INDEX idx_reminders_user_due ON farmer_reminders(user_id, status, due_date);

CREATE TABLE weather_snapshots (
    id                  UUID PRIMARY KEY,
    location_key        VARCHAR(160) NOT NULL,
    state               VARCHAR(80)  NOT NULL,
    district            VARCHAR(80)  NOT NULL,
    provider_name       VARCHAR(80)  NOT NULL,
    data_kind           VARCHAR(24)  NOT NULL DEFAULT 'FORECAST',
    temp_celsius        NUMERIC(5,2) NOT NULL,
    humidity_pct        INT          NOT NULL,
    wind_kmph           NUMERIC(5,2) NOT NULL,
    rain_prob_pct       INT          NOT NULL,
    condition_text      VARCHAR(120) NOT NULL,
    fetched_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_weather_kind CHECK (data_kind IN ('FORECAST', 'OBSERVED', 'INDICATIVE_SAMPLE'))
);

CREATE INDEX idx_weather_location_fetched ON weather_snapshots(location_key, fetched_at DESC);

CREATE TABLE notification_preferences (
    id                  UUID PRIMARY KEY,
    user_id             UUID         NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    crop_reminders      BOOLEAN      NOT NULL DEFAULT true,
    weather_alerts      BOOLEAN      NOT NULL DEFAULT true,
    marketplace_updates BOOLEAN      NOT NULL DEFAULT true,
    community_updates   BOOLEAN      NOT NULL DEFAULT false,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Seed agronomist-reviewed educational crop calendar templates (EN/HI, zero chemical dosages)
INSERT INTO crop_calendar_templates (id, crop_name, region, season, summary_en, summary_hi, reviewed_by, source_reference, active) VALUES
(
    '30000000-0000-0000-0000-000000000001',
    'Wheat',
    'North & Central India',
    'Rabi',
    'Indicative wheat stage schedule focusing on soil moisture, timely scouting, and harvest readiness. Adapt to local variety and rainfall.',
    'मिट्टी की नमी, समय पर निरीक्षण और कटाई की तैयारी पर केंद्रित गेहूं कार्य अनुसूची। स्थानीय किस्म व मौसम के अनुसार समायोजित करें।',
    'Agronomy Editorial Review',
    'ICAR Rabi Wheat Educational Guide',
    true
),
(
    '30000000-0000-0000-0000-000000000002',
    'Tomato',
    'India-wide (Pilot Crop)',
    'Seasonal',
    'Indicative tomato crop monitoring schedule for early stress scouting and moisture checks. Escalate leaf spots to a verified expert.',
    'टमाटर में शुरुआती तनाव की जांच और नमी संतुलन के लिए मार्गदर्शक अनुसूची। पत्ती के धब्बे दिखने पर प्रमाणित विशेषज्ञ से सलाह लें।',
    'Agronomy Editorial Review',
    'LetsAgri Pilot Horticulture Guide',
    true
);

INSERT INTO crop_stage_activities (id, template_id, growth_stage, day_offset, title_en, title_hi, guidance_en, guidance_hi, activity_type) VALUES
(
    '31000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000001',
    'Crown Root Initiation',
    21,
    'Check topsoil moisture & root establishment',
    'ऊपरी मिट्टी की नमी और जड़ों की जांच करें',
    'Inspect soil dampness at 5–7 cm depth across representative spots before scheduling irrigation.',
    'सिंचाई तय करने से पहले खेत के अलग-अलग हिस्सों में 5–7 सेमी गहराई पर नमी जांचें।',
    'IRRIGATION'
),
(
    '31000000-0000-0000-0000-000000000002',
    '30000000-0000-0000-0000-000000000001',
    'Tillering',
    40,
    'Scout leaves for yellowing or rust symptoms',
    'पीलेपन या रतुआ के लक्षणों के लिए पत्तियों की जांच',
    'Walk the plot in morning light and record leaf underside photos if unusual discoloration appears.',
    'सुबह की रोशनी में खेत देखें और असामान्य रंग बदलने पर पत्ती की निचली सतह की फ़ोटो लें।',
    'MONITORING'
),
(
    '31000000-0000-0000-0000-000000000003',
    '30000000-0000-0000-0000-000000000001',
    'Maturity',
    115,
    'Assess grain moisture for harvest planning',
    'कटाई योजना हेतु दाने की नमी जांचें',
    'Plan dry-weather harvest windows and clean storage sacks before threshing.',
    'सूखे मौसम में कटाई की योजना बनाएं और भंडारण से पहले साफ बोरियां तैयार रखें।',
    'HARVEST'
),
(
    '31000000-0000-0000-0000-000000000004',
    '30000000-0000-0000-0000-000000000002',
    'Vegetative',
    18,
    'Check mulch cover & lower leaf airflow',
    'मल्चिंग और निचली पत्तियों के वायु प्रवाह की जांच',
    'Keep soil evenly moist without waterlogging and remove dry basal debris carefully.',
    'जलभराव से बचते हुए समान नमी रखें और नीचे का सूखा कचरा सावधानी से हटाएं।',
    'SOIL'
),
(
    '31000000-0000-0000-0000-000000000005',
    '30000000-0000-0000-0000-000000000002',
    'Flowering',
    35,
    'Early morning stress & pest observation',
    'सुबह के समय तनाव और कीट निरीक्षण',
    'If spotting or leaf curl appears, submit a guided photo scan or ask a verified agronomist.',
    'यदि धब्बे या पत्ती मुड़ना दिखे तो मार्गदर्शित फ़ोटो स्कैन करें या प्रमाणित विशेषज्ञ से पूछें।',
    'MONITORING'
);
