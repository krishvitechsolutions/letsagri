import type { FarmRecord, Phase2AccountRecord, VerificationItem } from "./types";

interface Phase2State {
  accounts: Phase2AccountRecord[];
  verifications: VerificationItem[];
  farms: FarmRecord[];
}

const initialPhase2: Phase2State = {
  accounts: [
    {
      id: "usr-demo-farmer",
      fullName: "Kiran Patel",
      phoneOrEmail: "+91 98000-00101",
      locale: "en",
      accountType: "FARMER",
      state: "Madhya Pradesh",
      district: "Sehore",
      verifiedBadge: false,
      consents: {
        termsAccepted: true,
        location: true,
        notifications: true,
        aiTrainingOptIn: false,
      },
      createdAt: "2026-12-30T10:00:00Z",
    },
  ],
  verifications: [
    {
      id: "ver-1",
      userId: "usr-demo-farmer",
      fullName: "Kiran Patel",
      phoneOrEmail: "+91 98000-00101",
      entityType: "FARMER",
      region: "Sehore, Madhya Pradesh",
      status: "PENDING",
      createdAt: "2026-12-30T10:05:00Z",
    },
    {
      id: "ver-2",
      userId: "usr-demo-biz",
      fullName: "KrishiBeej Agro Pvt Ltd",
      phoneOrEmail: "compliance@krishibeej.example",
      entityType: "BUSINESS",
      region: "Indore, Madhya Pradesh",
      status: "APPROVED",
      reviewer: "admin-preview@letsagri.local",
      decisionReason: "Seed licence reference reviewed (demo record).",
      createdAt: "2026-12-28T08:30:00Z",
    },
  ],
  farms: [
    {
      id: "farm-1",
      farmName: "Narmada Green Plot",
      totalAreaAcres: 6.5,
      soilType: "Black Cotton Soil",
      irrigationType: "Drip Irrigation",
      state: "Madhya Pradesh",
      district: "Sehore",
      plots: [
        {
          id: "plot-1",
          plotName: "Zone A",
          areaAcres: 3.0,
          cropName: "Wheat",
          cropVariety: "HD-2967",
          growthStage: "Tillering",
        },
        {
          id: "plot-2",
          plotName: "Zone C",
          areaAcres: 1.5,
          cropName: "Tomato",
          cropVariety: "Pilot Hybrid",
          growthStage: "Vegetative",
        },
      ],
    },
  ],
};

const g = globalThis as unknown as { __letsagriPhase2?: Phase2State };
if (!g.__letsagriPhase2) {
  g.__letsagriPhase2 = initialPhase2;
}

export function getPhase2State(): Phase2State {
  return g.__letsagriPhase2!;
}
