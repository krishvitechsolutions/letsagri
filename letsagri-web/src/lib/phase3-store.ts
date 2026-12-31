export interface CalendarActivity {
  id: string;
  growthStage: string;
  dayOffset: number;
  titleEn: string;
  titleHi: string;
  guidanceEn: string;
  guidanceHi: string;
  activityType: "MONITORING" | "IRRIGATION" | "SOIL" | "HARVEST" | "PLANNING";
}

export interface CalendarTemplate {
  id: string;
  cropName: string;
  region: string;
  season: string;
  summaryEn: string;
  summaryHi: string;
  reviewedBy: string;
  activities: CalendarActivity[];
}

export interface ReminderItem {
  id: string;
  title: string;
  notes?: string;
  dueDate: string;
  status: "PENDING" | "COMPLETED" | "DISMISSED";
  sourceType: "CUSTOM" | "CALENDAR_TEMPLATE";
}

export interface WeatherView {
  state: string;
  district: string;
  providerName: string;
  dataKind: "FORECAST" | "OBSERVED" | "INDICATIVE_SAMPLE";
  tempCelsius: number;
  humidityPct: number;
  windKmph: number;
  rainProbPct: number;
  conditionText: string;
  fetchedAt: string;
  disclaimer: string;
  alerts: {
    severity: "INFO" | "CAUTION";
    titleEn: string;
    titleHi: string;
    cautionNote: string;
  }[];
}

export interface NotificationPrefs {
  cropReminders: boolean;
  weatherAlerts: boolean;
  marketplaceUpdates: boolean;
  communityUpdates: boolean;
}

interface Phase3State {
  templates: CalendarTemplate[];
  reminders: ReminderItem[];
  prefs: NotificationPrefs;
}

const initialPhase3: Phase3State = {
  templates: [
    {
      id: "tpl-wheat",
      cropName: "Wheat",
      region: "North & Central India",
      season: "Rabi",
      summaryEn: "Indicative wheat stage schedule focusing on soil moisture, scouting, and harvest readiness.",
      summaryHi: "मिट्टी की नमी, समय पर निरीक्षण और कटाई की तैयारी पर केंद्रित गेहूं अनुसूची।",
      reviewedBy: "Agronomy Editorial Review",
      activities: [
        {
          id: "act-1",
          growthStage: "Crown Root Initiation",
          dayOffset: 21,
          titleEn: "Check topsoil moisture & root establishment",
          titleHi: "ऊपरी मिट्टी की नमी और जड़ों की जांच करें",
          guidanceEn: "Inspect soil dampness at 5–7 cm depth across representative spots before irrigation.",
          guidanceHi: "सिंचाई तय करने से पहले खेत में 5–7 सेमी गहराई पर नमी जांचें।",
          activityType: "IRRIGATION",
        },
        {
          id: "act-2",
          growthStage: "Tillering",
          dayOffset: 40,
          titleEn: "Scout leaves for yellowing or rust symptoms",
          titleHi: "पीलेपन या रतुआ के लक्षणों के लिए पत्तियों की जांच",
          guidanceEn: "Walk the plot in morning light and record leaf underside photos if discoloration appears.",
          guidanceHi: "सुबह की रोशनी में खेत देखें और असामान्य रंग बदलने पर फ़ोटो लें।",
          activityType: "MONITORING",
        },
        {
          id: "act-3",
          growthStage: "Maturity",
          dayOffset: 115,
          titleEn: "Assess grain moisture for harvest planning",
          titleHi: "कटाई योजना हेतु दाने की नमी जांचें",
          guidanceEn: "Plan dry-weather harvest windows and clean storage sacks before threshing.",
          guidanceHi: "सूखे मौसम में कटाई की योजना बनाएं और साफ बोरियां तैयार रखें।",
          activityType: "HARVEST",
        },
      ],
    },
    {
      id: "tpl-tomato",
      cropName: "Tomato",
      region: "India-wide (Pilot Crop)",
      season: "Seasonal",
      summaryEn: "Indicative tomato monitoring schedule. Escalate leaf spotting to a verified expert.",
      summaryHi: "टमाटर में शुरुआती तनाव की जांच। पत्ती पर धब्बे दिखने पर प्रमाणित विशेषज्ञ से सलाह लें।",
      reviewedBy: "Agronomy Editorial Review",
      activities: [
        {
          id: "act-4",
          growthStage: "Vegetative",
          dayOffset: 18,
          titleEn: "Check mulch cover & lower leaf airflow",
          titleHi: "मल्चिंग और निचली पत्तियों के वायु प्रवाह की जांच",
          guidanceEn: "Keep soil evenly moist without waterlogging and remove dry basal debris carefully.",
          guidanceHi: "जलभराव से बचते हुए समान नमी रखें और नीचे का सूखा कचरा हटाएं।",
          activityType: "SOIL",
        },
        {
          id: "act-5",
          growthStage: "Flowering",
          dayOffset: 35,
          titleEn: "Early morning stress & pest observation",
          titleHi: "सुबह के समय तनाव और कीट निरीक्षण",
          guidanceEn: "If spotting or leaf curl appears, submit a guided photo scan or ask a verified agronomist.",
          guidanceHi: "यदि धब्बे या पत्ती मुड़ना दिखे तो मार्गदर्शित फ़ोटो स्कैन करें या विशेषज्ञ से पूछें।",
          activityType: "MONITORING",
        },
      ],
    },
  ],
  reminders: [
    {
      id: "rem-1",
      title: "Field moisture inspection (Zone C — Tomato)",
      notes: "Check 5–7 cm depth in early morning before planning irrigation.",
      dueDate: "2027-01-04",
      status: "PENDING",
      sourceType: "CALENDAR_TEMPLATE",
    },
    {
      id: "rem-2",
      title: "Scout leaf underside for stress (Zone A — Wheat)",
      notes: "Capture clear photos if any spots or yellowing appear.",
      dueDate: "2027-01-07",
      status: "PENDING",
      sourceType: "CALENDAR_TEMPLATE",
    },
  ],
  prefs: {
    cropReminders: true,
    weatherAlerts: true,
    marketplaceUpdates: true,
    communityUpdates: false,
  },
};

const g = globalThis as unknown as { __letsagriPhase3?: Phase3State };
if (!g.__letsagriPhase3) {
  g.__letsagriPhase3 = initialPhase3;
}

export function getPhase3State(): Phase3State {
  return g.__letsagriPhase3!;
}

export function buildIndicativeWeather(state: string, district: string): WeatherView {
  return {
    state,
    district,
    providerName: "LetsAgri Indicative Adapter (Pre-Provider)",
    dataKind: "INDICATIVE_SAMPLE",
    tempCelsius: 26.5,
    humidityPct: 62,
    windKmph: 11.2,
    rainProbPct: 20,
    conditionText: "Partly cloudy with mild morning breeze",
    fetchedAt: new Date().toISOString(),
    disclaimer: "Indicative forecast only — not a guaranteed outcome. Verify local conditions before field work.",
    alerts: [
      {
        severity: "INFO",
        titleEn: "Mild breeze window for field scouting",
        titleHi: "खेत निरीक्षण के लिए अनुकूल हल्की हवा",
        cautionNote: "Check actual local wind speed before any spraying activity and follow product label guidance.",
      },
    ],
  };
}
