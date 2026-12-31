-- LetsAgri Phase 4: Farmer Communities, Memberships, Posts, Comments, Reactions & Moderation Queue
-- Safety: Community posts are peer discussions, NOT verified agronomic advice unless reviewed and labelled.

CREATE TABLE communities (
    id                  UUID PRIMARY KEY,
    owner_user_id       UUID,
    name                VARCHAR(120) NOT NULL,
    description         VARCHAR(500) NOT NULL,
    crop_or_topic       VARCHAR(80)  NOT NULL,
    language            VARCHAR(16)  NOT NULL DEFAULT 'en',
    region              VARCHAR(80)  NOT NULL DEFAULT 'India-wide',
    visibility          VARCHAR(20)  NOT NULL DEFAULT 'PUBLIC',
    rules               VARCHAR(600),
    status              VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_comm_visibility CHECK (visibility IN ('PUBLIC', 'PRIVATE', 'INVITE_ONLY')),
    CONSTRAINT chk_comm_status CHECK (status IN ('ACTIVE', 'ARCHIVED'))
);

CREATE INDEX idx_communities_vis_status ON communities(visibility, status, crop_or_topic);

CREATE TABLE community_memberships (
    id                  UUID PRIMARY KEY,
    community_id        UUID         NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    member_role         VARCHAR(20)  NOT NULL DEFAULT 'MEMBER',
    status              VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    joined_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_comm_member UNIQUE (community_id, user_id),
    CONSTRAINT chk_member_role CHECK (member_role IN ('OWNER', 'ADMIN', 'MODERATOR', 'MEMBER')),
    CONSTRAINT chk_member_status CHECK (status IN ('ACTIVE', 'PENDING', 'REMOVED', 'BANNED'))
);

CREATE INDEX idx_comm_members_user ON community_memberships(user_id, status);

CREATE TABLE community_posts (
    id                  UUID PRIMARY KEY,
    community_id        UUID         NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    author_user_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body                TEXT         NOT NULL,
    image_object_key    VARCHAR(400),
    expert_verified     BOOLEAN      NOT NULL DEFAULT false,
    status              VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_post_status CHECK (status IN ('ACTIVE', 'REMOVED'))
);

CREATE INDEX idx_comm_posts_comm_created ON community_posts(community_id, status, created_at DESC);

CREATE TABLE post_comments (
    id                  UUID PRIMARY KEY,
    post_id             UUID         NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
    author_user_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body                VARCHAR(1000) NOT NULL,
    status              VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_comment_status CHECK (status IN ('ACTIVE', 'REMOVED'))
);

CREATE TABLE post_reactions (
    id                  UUID PRIMARY KEY,
    post_id             UUID         NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reaction_type       VARCHAR(20)  NOT NULL,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_post_user_reaction UNIQUE (post_id, user_id, reaction_type),
    CONSTRAINT chk_reaction_type CHECK (reaction_type IN ('LIKE', 'HELPFUL'))
);

CREATE TABLE moderation_reports (
    id                  UUID PRIMARY KEY,
    reporter_user_id    UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entity_type         VARCHAR(24)  NOT NULL,
    entity_id           UUID         NOT NULL,
    reason              VARCHAR(40)  NOT NULL,
    details             VARCHAR(500),
    status              VARCHAR(24)  NOT NULL DEFAULT 'OPEN',
    reviewer            VARCHAR(160),
    resolution_note     VARCHAR(500),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_report_entity CHECK (entity_type IN ('POST', 'COMMENT', 'COMMUNITY')),
    CONSTRAINT chk_report_reason CHECK (reason IN ('SPAM', 'HARASSMENT', 'SCAM', 'UNSAFE_ADVICE', 'MISINFORMATION', 'OTHER')),
    CONSTRAINT chk_report_status CHECK (status IN ('OPEN', 'ACTION_TAKEN', 'DISMISSED'))
);

CREATE INDEX idx_mod_reports_status_created ON moderation_reports(status, created_at DESC);

-- Seed two public starter communities (owner_user_id NULL = platform-curated starter group)
INSERT INTO communities (id, owner_user_id, name, description, crop_or_topic, language, region, visibility, rules, status) VALUES
(
    '40000000-0000-0000-0000-000000000001',
    NULL,
    'Wheat & Rabi Growers Network',
    'Share field observations, irrigation timing experiences, and local mandi trends for wheat and rabi crops.',
    'Wheat',
    'en',
    'North & Central India',
    'PUBLIC',
    'Be respectful. No spam, unverified pesticide dosages, or promotional scams.',
    'ACTIVE'
),
(
    '40000000-0000-0000-0000-000000000002',
    NULL,
    'जैविक खेती व मृदा स्वास्थ्य समूह',
    'मल्चिंग, कम्पोस्ट और मिट्टी की नमी बचाने के व्यावहारिक अनुभव साझा करें।',
    'Soil Health',
    'hi',
    'India-wide',
    'PUBLIC',
    'सम्मानजनक संवाद रखें। किसी भी असुरक्षित रसायन मिश्रण या गारंटीशुदा उपज दावे से बचें।',
    'ACTIVE'
);
