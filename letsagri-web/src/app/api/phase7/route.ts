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

interface ExpertView {
  id: string;
  fullName: string;
  qualification: string;
  specialization: string;
  regions: string;
  languages: string;
  slaHours: number;
}

interface QuestionView {
  id: string;
  cropName: string;
  subject: string;
  body: string;
  status: "OPEN" | "ANSWERED";
  createdAt: string;
}

interface TrainingView {
  id: string;
  titleEn: string;
  titleHi: string;
  topic: string;
  date: string;
  mode: string;
  host: string;
  registered: boolean;
}

interface Phase7State {
  experts: ExpertView[];
  questions: QuestionView[];
  sessions: TrainingView[];
}

const g = globalThis as unknown as { __letsagriPhase7?: Phase7State };
if (!g.__letsagriPhase7) {
  g.__letsagriPhase7 = {
    experts: [
      {
        id: "exp-1",
        fullName: "Dr. Ananya Rao",
        qualification: "Ph.D. Agronomy",
        specialization: "Wheat, Soil Health & Moisture Conservation",
        regions: "Madhya Pradesh, Maharashtra",
        languages: "English, Hindi",
        slaHours: 24,
      },
      {
        id: "exp-2",
        fullName: "Dr. Vikram Kulkarni",
        qualification: "M.Sc. Plant Pathology",
        specialization: "Cotton & Horticulture Stress Screening",
        regions: "Gujarat, Maharashtra",
        languages: "English, Hindi",
        slaHours: 24,
      },
    ],
    questions: [],
    sessions: [
      {
        id: "tr-1",
        titleEn: "Soil Moisture Conservation & Mulching Live Webinar",
        titleHi: "मिट्टी की नमी संरक्षण और मल्चिंग पर लाइव वेबिनार",
        topic: "Soil Health",
        date: "20 Jan 2027 • 16:00 IST",
        mode: "ONLINE",
        host: "LetsAgri Agronomy Desk",
        registered: false,
      },
      {
        id: "tr-2",
        titleEn: "Safe Crop Scouting & Guided Photo Capture Workshop",
        titleHi: "सुरक्षित फसल निरीक्षण और मार्गदर्शित फ़ोटो स्कैन कार्यशाला",
        topic: "Crop Health",
        date: "28 Jan 2027 • 16:30 IST",
        mode: "ONLINE",
        host: "Independent Extension Panel",
        registered: false,
      },
    ],
  };
}

const QuestionSchema = z.object({
  cropName: z.string().trim().min(2).max(80),
  subject: z.string().trim().min(3).max(160),
  body: z.string().trim().min(10).max(1500),
});

export async function GET(req: NextRequest) {
  const correlationId = extractCorrelationId(req);
  const bearerToken = extractBearerToken(req);

  const [expertsRes, trainingRes] = await Promise.all([
    fetchBackendJson<ExpertView[]>("/public/experts", { correlationId }),
    fetchBackendJson<TrainingView[]>("/public/training", { correlationId }),
  ]);

  if (expertsRes.ok && trainingRes.ok) {
    const preview = g.__letsagriPhase7!;
    let questions = preview.questions;
    if (bearerToken) {
      const qRes = await fetchBackendJson<QuestionView[]>("/advisory/questions", {
        bearerToken,
        correlationId,
      });
      if (!qRes.ok && !shouldFallbackToPreview(qRes.reason)) {
        return backendErrorResponse(qRes, correlationId);
      }
      if (qRes.ok) questions = qRes.data;
    }

    return backendJsonResponse(
      { experts: expertsRes.data, questions, sessions: trainingRes.data },
      { source: "spring-boot", correlationId, isPrivate: Boolean(bearerToken) }
    );
  }

  const firstFailure = !expertsRes.ok ? expertsRes : !trainingRes.ok ? trainingRes : null;
  if (firstFailure && !shouldFallbackToPreview(firstFailure.reason)) {
    return backendErrorResponse(firstFailure, correlationId);
  }

  return backendJsonResponse(g.__letsagriPhase7!, {
    source: "preview-fallback",
    correlationId,
  });
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;
  const correlationId = extractCorrelationId(req);
  const auth = requireAuthToken(req, correlationId);
  if (auth.error) return auth.error;
  const bearerToken = auth.token;
  const body = await req.json();
  const s = g.__letsagriPhase7!;

  if (body.action === "ASK_QUESTION") {
    const parsed = QuestionSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson<QuestionView>("/advisory/questions", {
      method: "POST",
      body: JSON.stringify({
        cropName: parsed.data.cropName,
        subject: parsed.data.subject,
        questionBody: parsed.data.body,
      }),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(
        { ...s, questions: [remote.data, ...s.questions] },
        { status: 201, source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    s.questions.unshift({
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      status: "OPEN",
      createdAt: new Date().toISOString(),
    });
    return backendJsonResponse(s, {
      status: 201,
      source: "preview-fallback",
      correlationId,
      isPrivate: true,
    });
  }

  if (body.action === "REGISTER_TRAINING") {
    const sessionId = String(body.payload?.id ?? "");
    const remote = await fetchBackendJson(`/training/${encodeURIComponent(sessionId)}/register`, {
      method: "POST",
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(
        { ...s, registration: remote.data },
        { source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const session = s.sessions.find((t) => t.id === sessionId);
    if (!session) return NextResponse.json({ error: "Not found" }, { status: 404 });
    session.registered = true;
    return backendJsonResponse(s, {
      source: "preview-fallback",
      correlationId,
      isPrivate: true,
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
