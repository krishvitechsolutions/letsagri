import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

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

export async function GET() {
  return NextResponse.json(g.__letsagriPhase7!);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const s = g.__letsagriPhase7!;

  if (body.action === "ASK_QUESTION") {
    const parsed = QuestionSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    s.questions.unshift({
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      status: "OPEN",
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json(s, { status: 201 });
  }

  if (body.action === "REGISTER_TRAINING") {
    const session = s.sessions.find((t) => t.id === body.payload?.id);
    if (!session) return NextResponse.json({ error: "Not found" }, { status: 404 });
    session.registered = true;
    return NextResponse.json(s);
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
