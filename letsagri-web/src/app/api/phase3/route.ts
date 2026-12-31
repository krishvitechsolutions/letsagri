import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildIndicativeWeather, getPhase3State } from "@/lib/phase3-store";

const AddReminderSchema = z.object({
  title: z.string().trim().min(3).max(180),
  notes: z.string().trim().max(400).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sourceType: z.enum(["CUSTOM", "CALENDAR_TEMPLATE"]).default("CUSTOM"),
});

const StatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "COMPLETED", "DISMISSED"]),
});

const PrefsSchema = z.object({
  cropReminders: z.boolean(),
  weatherAlerts: z.boolean(),
  marketplaceUpdates: z.boolean(),
  communityUpdates: z.boolean(),
});

export async function GET(req: NextRequest) {
  const stateParam = req.nextUrl.searchParams.get("state") || "Madhya Pradesh";
  const districtParam = req.nextUrl.searchParams.get("district") || "Sehore";
  const s = getPhase3State();
  return NextResponse.json({
    ...s,
    weather: buildIndicativeWeather(stateParam, districtParam),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const s = getPhase3State();

  if (body.action === "ADD_REMINDER") {
    const parsed = AddReminderSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    s.reminders.unshift({
      id: `rem-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      status: "PENDING",
    });
    return NextResponse.json({ ...s, weather: buildIndicativeWeather("Madhya Pradesh", "Sehore") }, { status: 201 });
  }

  if (body.action === "SET_REMINDER_STATUS") {
    const parsed = StatusSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const target = s.reminders.find((r) => r.id === parsed.data.id);
    if (!target) return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
    target.status = parsed.data.status;
    return NextResponse.json({ ...s, weather: buildIndicativeWeather("Madhya Pradesh", "Sehore") });
  }

  if (body.action === "UPDATE_PREFS") {
    const parsed = PrefsSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    s.prefs = parsed.data;
    return NextResponse.json({ ...s, weather: buildIndicativeWeather("Madhya Pradesh", "Sehore") });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
