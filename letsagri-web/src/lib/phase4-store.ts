import { getLocalCms } from "./cms-store";

export interface CommunityView {
  id: string;
  name: string;
  description: string;
  cropOrTopic: string;
  language: "en" | "hi";
  region: string;
  visibility: "PUBLIC" | "PRIVATE" | "INVITE_ONLY";
  rules: string;
  memberCount: number;
  joined: boolean;
}

export interface CommunityPostView {
  id: string;
  communityId: string;
  authorName: string;
  body: string;
  expertVerified: boolean;
  likes: number;
  comments: { id: string; authorName: string; body: string }[];
  status: "ACTIVE" | "REMOVED";
  createdAt: string;
}

export interface ModerationReportView {
  id: string;
  entityType: "POST" | "COMMENT" | "COMMUNITY";
  entityId: string;
  reason: "SPAM" | "HARASSMENT" | "SCAM" | "UNSAFE_ADVICE" | "MISINFORMATION" | "OTHER";
  details?: string;
  postSnippet?: string;
  status: "OPEN" | "ACTION_TAKEN" | "DISMISSED";
  createdAt: string;
}

interface Phase4State {
  communities: CommunityView[];
  posts: CommunityPostView[];
  reports: ModerationReportView[];
}

const initialPhase4: Phase4State = {
  communities: [
    {
      id: "comm-1",
      name: "Wheat & Rabi Growers Network",
      description: "Share field observations, irrigation timing experiences, and local mandi trends for wheat and rabi crops.",
      cropOrTopic: "Wheat",
      language: "en",
      region: "North & Central India",
      visibility: "PUBLIC",
      rules: "Be respectful. No spam, unverified pesticide dosages, or promotional scams.",
      memberCount: 342,
      joined: true,
    },
    {
      id: "comm-2",
      name: "जैविक खेती व मृदा स्वास्थ्य समूह",
      description: "मल्चिंग, कम्पोस्ट और मिट्टी की नमी बचाने के व्यावहारिक अनुभव साझा करें।",
      cropOrTopic: "Soil Health",
      language: "hi",
      region: "India-wide",
      visibility: "PUBLIC",
      rules: "सम्मानजनक संवाद रखें। किसी भी असुरक्षित रसायन मिश्रण या गारंटीशुदा उपज दावे से बचें।",
      memberCount: 218,
      joined: false,
    },
    {
      id: "comm-3",
      name: "Sehore Cotton FPO Circle",
      description: "Private peer discussion group for registered FPO members (approval required).",
      cropOrTopic: "Cotton",
      language: "en",
      region: "Madhya Pradesh",
      visibility: "PRIVATE",
      rules: "Members only. Do not share personal phone numbers publicly.",
      memberCount: 46,
      joined: false,
    },
  ],
  posts: [
    {
      id: "post-1",
      communityId: "comm-1",
      authorName: "Suresh Verma",
      body: "Morning inspection around Day 24 showed good soil moisture under light straw mulch. Curious how others are spacing checks this season?",
      expertVerified: false,
      likes: 18,
      comments: [
        { id: "cm-1", authorName: "Meena Sharma", body: "We check 6 cm depth in three corners before deciding on irrigation." },
      ],
      status: "ACTIVE",
      createdAt: "2026-12-30T08:15:00Z",
    },
    {
      id: "post-2",
      communityId: "comm-2",
      authorName: "Harish Yadav",
      body: "इस बार खरीफ से पहले मल्चिंग से खेत की नमी काफी लंबे समय तक बनी रही।",
      expertVerified: false,
      likes: 24,
      comments: [],
      status: "ACTIVE",
      createdAt: "2026-12-29T16:40:00Z",
    },
  ],
  reports: [],
};

const g = globalThis as unknown as { __letsagriPhase4?: Phase4State };
if (!g.__letsagriPhase4) {
  g.__letsagriPhase4 = initialPhase4;
}

export function getPhase4State(): Phase4State {
  return g.__letsagriPhase4!;
}

export function logModerationAudit(action: string, entityId: string, summary: string) {
  getLocalCms().auditEvents.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actor: "admin-preview@letsagri.local",
    action,
    entityType: "MODERATION_REPORT",
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  });
}
