import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getLocalCms } from "@/lib/cms-store";

export interface ScanCasePreview {
  id: string;
  cropName: string;
  symptomsNote: string;
  trainingConsentGranted: boolean;
  decision: "PRELIMINARY_OBSERVATION" | "REQUEST_BETTER_PHOTO" | "UNSUPPORTED_CROP" | "ESCALATE_TO_EXPERT";
  candidateIssue: string;
  confidencePct: number;
  uncertaintyNote: string;
  safeNextSteps: string;
  modelVersion: string;
  policyVersion: string;
  allowDosageGuidance: false;
  escalated: boolean;
  createdAt: string;
}

const PILOT_CROPS = new Set(["wheat", "rice", "cotton", "tomato"]);
const g = globalThis as unknown as { __letsagriPhase6?: ScanCasePreview[] };
if (!g.__letsagriPhase6) {
  g.__letsagriPhase6 = [];
}

const SubmitScanSchema = z.object({
  cropName: z.string().trim().min(2).max(80),
  symptomsNote: z.string().trim().max(500).default(""),
  imageQualityOk: z.boolean(),
  confidencePct: z.number().min(0).max(100),
  trainingConsentGranted: z.boolean(),
});

export async function GET() {
  return NextResponse.json({ scans: g.__letsagriPhase6! });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const scans = g.__letsagriPhase6!;

  if (body.action === "RUN_SCAN") {
    const parsed = SubmitScanSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const { cropName, symptomsNote, imageQualityOk, confidencePct, trainingConsentGranted } = parsed.data;
    const supported = PILOT_CROPS.has(cropName.toLowerCase());

    let decision: ScanCasePreview["decision"] = "PRELIMINARY_OBSERVATION";
    let candidateIssue = "Possible early visual leaf stress";
    let uncertaintyNote = "Preliminary AI observation only — not a guaranteed diagnosis.";
    let safeNextSteps = "Monitor nearby plants and confirm with a qualified agronomist before treatment. Zero blanket dosages issued.";
    let effectiveConf = Math.round(confidencePct);

    if (!imageQualityOk) {
      decision = "REQUEST_BETTER_PHOTO";
      candidateIssue = "Image quality insufficient";
      uncertaintyNote = "Lighting or blur prevented reliable screening.";
      safeNextSteps = "Retake 3 photos in daylight: affected leaf, whole plant, and wider field view.";
      effectiveConf = 0;
    } else if (!supported) {
      decision = "UNSUPPORTED_CROP";
      candidateIssue = "Crop outside validated pilot scope";
      uncertaintyNote = "Pilot covers wheat, rice, cotton, and tomato only.";
      safeNextSteps = "Escalate to a verified agronomist instead of relying on automated screening.";
      effectiveConf = 0;
    } else if (confidencePct < 78) {
      decision = "ESCALATE_TO_EXPERT";
      uncertaintyNote = `Confidence (${effectiveConf}%) is below the 78% pilot threshold.`;
      safeNextSteps = "Escalate this case to a verified agronomist. Do not apply unverified chemical dosages.";
    }

    const record: ScanCasePreview = {
      id: `scan-${crypto.randomUUID().slice(0, 8)}`,
      cropName,
      symptomsNote,
      trainingConsentGranted,
      decision,
      candidateIssue,
      confidencePct: effectiveConf,
      uncertaintyNote,
      safeNextSteps,
      modelVersion: "pilot-v0.1.0",
      policyVersion: "safety-v1.0",
      allowDosageGuidance: false,
      escalated: decision === "ESCALATE_TO_EXPERT",
      createdAt: new Date().toISOString(),
    };
    scans.unshift(record);
    return NextResponse.json({ created: record, scans }, { status: 201 });
  }

  if (body.action === "ESCALATE") {
    const target = scans.find((s) => s.id === body.payload?.id);
    if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });
    target.escalated = true;
    getLocalCms().auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor: "farmer-preview@letsagri.local",
      action: "CROP_SCAN_ESCALATED",
      entityType: "CROP_SCAN_CASE",
      entityId: target.id,
      summary: `Escalated ${target.cropName} scan (${target.decision}) to verified agronomist queue.`,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ scans });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
