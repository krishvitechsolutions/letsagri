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
import {
  buildIndicativeWeather,
  getPhase3State,
  type CalendarActivity,
  type CalendarTemplate,
  type NotificationPrefs,
  type ReminderItem,
  type WeatherView,
} from "@/lib/phase3-store";

interface BackendTemplateView {
  template: {
    id: string;
    cropName: string;
    region: string;
    season: string;
    summaryEn: string;
    summaryHi: string;
    reviewedBy: string;
  };
  activities: CalendarActivity[];
}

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
  const correlationId = extractCorrelationId(req);
  const bearerToken = extractBearerToken(req);
  const stateParam = req.nextUrl.searchParams.get("state") || "Madhya Pradesh";
  const districtParam = req.nextUrl.searchParams.get("district") || "Sehore";

  const [weatherRes, templatesRes] = await Promise.all([
    fetchBackendJson<WeatherView>(
      `/weather/summary?state=${encodeURIComponent(stateParam)}&district=${encodeURIComponent(districtParam)}`,
      { bearerToken, correlationId }
    ),
    fetchBackendJson<BackendTemplateView[]>("/public/crop-calendar/templates", { correlationId }),
  ]);

  if (weatherRes.ok && templatesRes.ok) {
    const preview = getPhase3State();
    let reminders: ReminderItem[] = preview.reminders;
    let prefs: NotificationPrefs = preview.prefs;

    if (bearerToken) {
      const [remRes, prefRes] = await Promise.all([
        fetchBackendJson<ReminderItem[]>("/reminders", { bearerToken, correlationId }),
        fetchBackendJson<NotificationPrefs>("/notifications/preferences", { bearerToken, correlationId }),
      ]);
      if (!remRes.ok && !shouldFallbackToPreview(remRes.reason)) {
        return backendErrorResponse(remRes, correlationId);
      }
      if (!prefRes.ok && !shouldFallbackToPreview(prefRes.reason)) {
        return backendErrorResponse(prefRes, correlationId);
      }
      if (remRes.ok) reminders = remRes.data;
      if (prefRes.ok) prefs = prefRes.data;
    }

    const templates: CalendarTemplate[] = templatesRes.data.map((item) => ({
      ...item.template,
      activities: item.activities,
    }));

    return backendJsonResponse(
      { templates, reminders, prefs, weather: weatherRes.data },
      { source: "spring-boot", correlationId, isPrivate: true }
    );
  }

  const firstFailure = !weatherRes.ok ? weatherRes : !templatesRes.ok ? templatesRes : null;
  if (firstFailure && !shouldFallbackToPreview(firstFailure.reason)) {
    return backendErrorResponse(firstFailure, correlationId);
  }

  const s = getPhase3State();
  return backendJsonResponse(
    { ...s, weather: buildIndicativeWeather(stateParam, districtParam) },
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
  const s = getPhase3State();

  if (body.action === "ADD_REMINDER") {
    const parsed = AddReminderSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson<ReminderItem>("/reminders", {
      method: "POST",
      body: JSON.stringify(parsed.data),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(
        { ...s, reminders: [remote.data, ...s.reminders], weather: buildIndicativeWeather("Madhya Pradesh", "Sehore") },
        { status: 201, source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    s.reminders.unshift({
      id: `rem-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      status: "PENDING",
    });
    return backendJsonResponse(
      { ...s, weather: buildIndicativeWeather("Madhya Pradesh", "Sehore") },
      { status: 201, source: "preview-fallback", correlationId, isPrivate: true }
    );
  }

  if (body.action === "SET_REMINDER_STATUS") {
    const parsed = StatusSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson<ReminderItem>(
      `/reminders/${encodeURIComponent(parsed.data.id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status: parsed.data.status }),
        bearerToken,
        correlationId,
      }
    );
    if (remote.ok) {
      return backendJsonResponse(
        { ...s, weather: buildIndicativeWeather("Madhya Pradesh", "Sehore") },
        { source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const target = s.reminders.find((r) => r.id === parsed.data.id);
    if (!target) return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
    target.status = parsed.data.status;
    return backendJsonResponse(
      { ...s, weather: buildIndicativeWeather("Madhya Pradesh", "Sehore") },
      { source: "preview-fallback", correlationId, isPrivate: true }
    );
  }

  if (body.action === "UPDATE_PREFS") {
    const parsed = PrefsSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson<NotificationPrefs>("/notifications/preferences", {
      method: "PUT",
      body: JSON.stringify(parsed.data),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(
        { ...s, prefs: remote.data, weather: buildIndicativeWeather("Madhya Pradesh", "Sehore") },
        { source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    s.prefs = parsed.data;
    return backendJsonResponse(
      { ...s, weather: buildIndicativeWeather("Madhya Pradesh", "Sehore") },
      { source: "preview-fallback", correlationId, isPrivate: true }
    );
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
