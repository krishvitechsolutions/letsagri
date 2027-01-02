import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  backendErrorResponse,
  backendJsonResponse,
  extractBearerToken,
  extractCorrelationId,
  fetchBackendJson,
  requireAuthToken,
  shouldFallbackToPreview,
  verifySameOrigin,
} from "@/lib/backend-client";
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

interface BackendCreateScanResponse {
  scanCase: {
    id: string;
    cropName: string;
    symptomsNote?: string;
    trainingConsentGranted: boolean;
    createdAt: string;
  };
  signedUploadSpec?: unknown;
}

interface BackendAiResult {
  decision: ScanCasePreview["decision"];
  candidateIssue: string;
  confidencePct: number;
  uncertaintyNote: string;
  safeNextSteps: string;
  modelVersion: string;
  policyVersion: string;
  allowDosageGuidance: boolean;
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

export async function GET(req: NextRequest) {
  const correlationId = extractCorrelationId(req);
  const bearerToken = extractBearerToken(req);

  const remote = await fetchBackendJson<unknown[]>("/crop-scans", {
    bearerToken,
    correlationId,
  });
  if (remote.ok) {
    return backendJsonResponse(
      { scans: remote.data },
      { source: "spring-boot", correlationId, isPrivate: true }
    );
  }
  if (!shouldFallbackToPreview(remote.reason)) {
    return backendErrorResponse(remote, correlationId);
  }

  return backendJsonResponse(
    { scans: g.__letsagriPhase6! },
    { source: "preview-fallback", correlationId, isPrivate: true }
  );
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;
  const correlationId = extractCorrelationId(req);
  const auth = requireAuthToken(req, correlationId);
  if (auth.error) return auth.error;
  const bearerToken = auth.token;
  const body = await req.json();
  const scans = g.__letsagriPhase6!;

  if (body.action === "RUN_SCAN") {
    const parsed = SubmitScanSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const { cropName, symptomsNote, imageQualityOk, confidencePct, trainingConsentGranted } = parsed.data;

    const createRes = await fetchBackendJson<BackendCreateScanResponse>("/crop-scans", {
      method: "POST",
      body: JSON.stringify({
        cropName,
        symptomsNote,
        trainingConsentGranted,
      }),
      bearerToken,
      correlationId,
    });
    if (createRes.ok) {
      const scanId = createRes.data.scanCase.id;
      const completeRes = await fetchBackendJson<BackendAiResult>(
        `/crop-scans/${encodeURIComponent(scanId)}/complete`,
        {
          method: "POST",
          body: JSON.stringify({
            imageQualityOk,
            simulatedConfidencePct: Math.round(confidencePct),
            simulatedLabel: "Possible early visual leaf stress",
            highRisk: false,
          }),
          bearerToken,
          correlationId,
        }
      );
      if (!completeRes.ok) {
        return backendErrorResponse(completeRes, correlationId);
      }

      const record: ScanCasePreview = {
        id: scanId,
        cropName: createRes.data.scanCase.cropName,
        symptomsNote: createRes.data.scanCase.symptomsNote ?? "",
        trainingConsentGranted: createRes.data.scanCase.trainingConsentGranted,
        decision: completeRes.data.decision,
        candidateIssue: completeRes.data.candidateIssue,
        confidencePct: completeRes.data.confidencePct,
        uncertaintyNote: completeRes.data.uncertaintyNote,
        safeNextSteps: completeRes.data.safeNextSteps,
        modelVersion: completeRes.data.modelVersion,
        policyVersion: completeRes.data.policyVersion,
        // Hard safety invariant: never allow blanket chemical dosage guidance.
        allowDosageGuidance: false,
        escalated: completeRes.data.decision === "ESCALATE_TO_EXPERT",
        createdAt: createRes.data.scanCase.createdAt,
      };
      return backendJsonResponse(
        { created: record, scans: [record, ...scans] },
        { status: 201, source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(createRes.reason)) {
      return backendErrorResponse(createRes, correlationId);
    }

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
    return backendJsonResponse(
      { created: record, scans },
      { status: 201, source: "preview-fallback", correlationId, isPrivate: true }
    );
  }

  if (body.action === "ESCALATE") {
    const id = String(body.payload?.id ?? "");
    const remote = await fetchBackendJson(`/crop-scans/${encodeURIComponent(id)}/expert-review`, {
      method: "POST",
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(
        { scans, escalated: remote.data },
        { source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const target = scans.find((s) => s.id === id);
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
    return backendJsonResponse(
      { scans },
      { source: "preview-fallback", correlationId, isPrivate: true }
    );
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
