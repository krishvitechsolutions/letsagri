import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getLocalCms } from "@/lib/cms-store";
import { getPhase2State } from "@/lib/phase2-store";

const RegisterSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phoneOrEmail: z.string().trim().min(5).max(160),
  locale: z.enum(["en", "hi"]),
  accountType: z.enum(["FARMER", "BUSINESS", "EXPERT"]),
  state: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
  businessName: z.string().trim().max(160).optional(),
  requestedCategories: z.array(z.string()).optional(),
  termsAccepted: z.literal(true),
  locationConsent: z.boolean(),
  notificationsConsent: z.boolean(),
  aiTrainingOptIn: z.boolean(),
});

const AddFarmSchema = z.object({
  farmName: z.string().trim().min(2).max(120),
  totalAreaAcres: z.number().positive(),
  soilType: z.string().trim().max(60),
  irrigationType: z.string().trim().max(60),
  state: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
});

const AddPlotSchema = z.object({
  farmId: z.string().min(1),
  plotName: z.string().trim().min(1).max(80),
  areaAcres: z.number().positive(),
  cropName: z.string().trim().min(2).max(80),
  cropVariety: z.string().trim().max(80).default("Local"),
  growthStage: z.string().trim().max(60).default("Sowing"),
});

const DecisionSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["APPROVED", "REJECTED", "CHANGES_REQUESTED"]),
  reason: z.string().trim().max(500).optional(),
});

export async function GET() {
  return NextResponse.json(getPhase2State());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const state = getPhase2State();
  const cms = getLocalCms();
  const now = new Date().toISOString();

  if (body.action === "REGISTER") {
    const parsed = RegisterSchema.safeParse(body.payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const acc = {
      id: userId,
      fullName: parsed.data.fullName,
      phoneOrEmail: parsed.data.phoneOrEmail,
      locale: parsed.data.locale,
      accountType: parsed.data.accountType,
      state: parsed.data.state,
      district: parsed.data.district,
      businessName: parsed.data.businessName,
      requestedCategories: parsed.data.requestedCategories,
      verifiedBadge: false,
      consents: {
        termsAccepted: true,
        location: parsed.data.locationConsent,
        notifications: parsed.data.notificationsConsent,
        aiTrainingOptIn: parsed.data.aiTrainingOptIn,
      },
      createdAt: now,
    };
    state.accounts.unshift(acc);
    state.verifications.unshift({
      id: `ver-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      fullName: parsed.data.businessName || parsed.data.fullName,
      phoneOrEmail: parsed.data.phoneOrEmail,
      entityType: parsed.data.accountType,
      region: `${parsed.data.district}, ${parsed.data.state}`,
      status: "PENDING",
      createdAt: now,
    });
    cms.auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor: parsed.data.phoneOrEmail,
      action: "ACCOUNT_REGISTERED",
      entityType: parsed.data.accountType,
      entityId: userId,
      summary: `Registered ${parsed.data.accountType} account with explicit v3.0 consents (AI opt-in: ${parsed.data.aiTrainingOptIn}).`,
      createdAt: now,
    });
    return NextResponse.json({ account: acc, state }, { status: 201 });
  }

  if (body.action === "ADD_FARM") {
    const parsed = AddFarmSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    state.farms.unshift({
      id: `farm-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      plots: [],
    });
    return NextResponse.json(state, { status: 201 });
  }

  if (body.action === "ADD_PLOT") {
    const parsed = AddPlotSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const farm = state.farms.find((f) => f.id === parsed.data.farmId);
    if (!farm) return NextResponse.json({ error: "Farm not found" }, { status: 404 });
    farm.plots.push({
      id: `plot-${crypto.randomUUID().slice(0, 8)}`,
      plotName: parsed.data.plotName,
      areaAcres: parsed.data.areaAcres,
      cropName: parsed.data.cropName,
      cropVariety: parsed.data.cropVariety,
      growthStage: parsed.data.growthStage,
    });
    return NextResponse.json(state, { status: 201 });
  }

  if (body.action === "DECIDE_VERIFICATION") {
    const parsed = DecisionSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const target = state.verifications.find((v) => v.id === parsed.data.id);
    if (!target) return NextResponse.json({ error: "Verification record not found" }, { status: 404 });
    target.status = parsed.data.status;
    target.decisionReason = parsed.data.reason;
    target.reviewer = "admin-preview@letsagri.local";

    const acc = state.accounts.find((a) => a.id === target.userId);
    if (acc) acc.verifiedBadge = parsed.data.status === "APPROVED";

    cms.auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor: "admin-preview@letsagri.local",
      action: "VERIFICATION_DECISION",
      entityType: "VERIFICATION_RECORD",
      entityId: target.id,
      summary: `${target.entityType} "${target.fullName}" marked ${target.status}${target.decisionReason ? ` — ${target.decisionReason}` : ""}`,
      createdAt: now,
    });
    return NextResponse.json(state);
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
