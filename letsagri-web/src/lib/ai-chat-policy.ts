/**
 * Pure, safety-gated AgriAI policy engine (zero external deps; mirrors letsagri-ai/app/policy.py).
 * Hard invariant: allowDosageGuidance is ALWAYS false.
 */

export interface ChatActionLink {
  label: string;
  href: string;
}

export interface AgriChatReply {
  reply: string;
  category:
    | "SAFETY_ESCALATION"
    | "CROP_SCAN"
    | "MARKETPLACE"
    | "SOIL_MOISTURE"
    | "CROP_GUIDE"
    | "EXPERTS"
    | "ONBOARDING"
    | "GENERAL";
  allowDosageGuidance: false;
  escalated: boolean;
  source: "policy-knowledge" | "external-rag";
  suggestedLinks: ChatActionLink[];
}

const DOSAGE_OR_CHEMICAL_PATTERN =
  /\b(dosage|dose|ml\/l|ml\s+per|grams?\s+per|pesticide|insecticide|herbicide|fungicide|chemical\s+spray|mix(ing)?\s+ratio|urea\s+dose|dap\s+dose|npk\s+dose|spray\s+qty|how\s+much\s+spray|cure\s+disease)\b|कीटनाशक|खुराक|दवा\s*की\s*मात्रा|फफूंदनाशक|खरपतवारनाशक|रासायनिक\s*स्प्रे|यूरिया\s*मात्रा/i;

export function detectUnsafeDosageQuery(text: string): boolean {
  return DOSAGE_OR_CHEMICAL_PATTERN.test(text);
}

export function getCurrentIndianCropSeason(monthIndexZeroBased: number): {
  id: "rabi" | "kharif" | "zaid";
  en: string;
  hi: string;
  cropsEn: string;
  cropsHi: string;
} {
  // Nov–Mar (10,11,0,1,2) -> Rabi; Apr–May (3,4) -> Zaid; Jun–Oct (5,6,7,8,9) -> Kharif
  if (monthIndexZeroBased >= 5 && monthIndexZeroBased <= 9) {
    return {
      id: "kharif",
      en: "Kharif Season",
      hi: "खरीफ सीज़न",
      cropsEn: "Rice, Cotton, Soybean, Pulses",
      cropsHi: "धान, कपास, सोयाबीन, दालें",
    };
  }
  if (monthIndexZeroBased === 3 || monthIndexZeroBased === 4) {
    return {
      id: "zaid",
      en: "Zaid Season",
      hi: "ज़ायद सीज़न",
      cropsEn: "Vegetables, Cucurbits, Fodder",
      cropsHi: "सब्ज़ियाँ, कद्दूवर्गीय फ़सलें, चारा",
    };
  }
  return {
    id: "rabi",
    en: "Rabi Season",
    hi: "रबी सीज़न",
    cropsEn: "Wheat, Mustard, Gram, Vegetables",
    cropsHi: "गेहूं, सरसों, चना, सब्ज़ियाँ",
  };
}

export function evaluateAgriChatMessage(
  rawMessage: string,
  locale: "en" | "hi" = "en"
): AgriChatReply {
  const msg = rawMessage.trim();
  const isHi = locale === "hi";

  if (detectUnsafeDosageQuery(msg)) {
    return {
      reply: isHi
        ? "सुरक्षा कारणों से मैं सामान्य कीटनाशक, उर्वरक या रासायनिक खुराक (ml/ग्राम मात्रा) नहीं दे सकता। गलत मात्रा से फ़सल, मिट्टी और स्वास्थ्य को नुकसान हो सकता है। कृपया सुबह के समय प्रभावित पत्ती की 3 स्पष्ट फ़ोटो लेकर प्रमाणित कृषि विशेषज्ञ से जांच कराएं।"
        : "For your safety, I cannot recommend blanket pesticide, fertiliser, or chemical dosages or mixing ratios — incorrect doses can harm crops, soil health, and people. Please capture 3 clear daylight photos of affected leaves and consult a verified agronomist for label-compliant, plot-specific guidance.",
      category: "SAFETY_ESCALATION",
      allowDosageGuidance: false,
      escalated: true,
      source: "policy-knowledge",
      suggestedLinks: [
        { label: isHi ? "विशेषज्ञ से पूछें" : "Ask Verified Expert", href: "/advisory" },
        { label: isHi ? "फ़ोटो स्कैन गाइड" : "AI Crop Scan Guide", href: "/crop-scan" },
      ],
    };
  }

  if (/(scan|photo|leaf|camera|blur|फ़ोटो|स्कैन|पत्ती|तस्वीर)/i.test(msg)) {
    return {
      reply: isHi
        ? "AI फसल स्कैन पायलट केवल LetsAgri मोबाइल ऐप (Android-प्रथम) में उपलब्ध है। बेहतर अवलोकन के लिए दिन की रोशनी में 3 फ़ोटो लें: (1) प्रभावित पत्ती (आगे व पीछे), (2) पूरा पौधा, और (3) आसपास का खेत। पायलट फ़सलें: गेहूं, धान, कपास और टमाटर।"
        : "AI Crop Scan Pilot is available exclusively in the LetsAgri Mobile App (Android-first) for live guided camera capture. Take 3 photos in natural daylight: (1) affected leaf close-up, (2) whole plant, and (3) wider plot view. Pilot covers Wheat, Rice, Cotton, and Tomato.",
      category: "CROP_SCAN",
      allowDosageGuidance: false,
      escalated: false,
      source: "policy-knowledge",
      suggestedLinks: [
        { label: isHi ? "मोबाइल ऐप स्कैन जानकारी" : "Mobile App Crop Scan", href: "/crop-scan" },
        { label: isHi ? "विशेषज्ञ से पूछें" : "Ask Expert on Web", href: "/advisory" },
      ],
    };
  }

  if (/(market|buy|sell|price|enquiry|payment|delivery|बाज़ार|खरीद|बेच|भाव|भुगतान|लिस्टिंग)/i.test(msg)) {
    return {
      reply: isHi
        ? "लेट्सएग्री बाज़ार शुरुआती लॉन्च में केवल लिस्टिंग और सीधी पूछताछ पर चलता है — कोई ऑनलाइन भुगतान या डिलीवरी कमीशन नहीं। खरीदार और विक्रेता सीधे बात कर गुणवत्ता व भाव तय करते हैं। सुरक्षा के लिए बिना जांच अग्रिम भुगतान न करें।"
        : "At launch, LetsAgri Marketplace runs strictly on listings and direct buyer–seller enquiries — zero online checkout, commissions, or delivery promises. Confirm grade, moisture, and pickup directly, and never send advance money without verifying the seller and produce.",
      category: "MARKETPLACE",
      allowDosageGuidance: false,
      escalated: false,
      source: "policy-knowledge",
      suggestedLinks: [
        { label: isHi ? "बाज़ार देखें" : "Explore Marketplace", href: "/marketplace" },
        { label: isHi ? "लॉगिन करें" : "Sign In to Enquire", href: "/login?next=/marketplace" },
      ],
    };
  }

  if (/(moisture|soil|mulch|irrigat|water|मिट्टी|नमी|सिंचाई|मल्चिंग|पानी)/i.test(msg)) {
    return {
      reply: isHi
        ? "मिट्टी की नमी बचाने के लिए सिंचाई से पहले 5–7 सेमी गहराई पर नमी की जांच करें। जैविक मल्चिंग (पलवार), मेड़बंदी और गोबर/कम्पोस्ट खाद से पानी लंबे समय तक सुरक्षित रहता है।"
        : "To conserve soil moisture, inspect soil dampness at 5–7 cm depth early morning before switching on irrigation. Organic mulching, contour bunding, and compost/organic matter help retain moisture and reduce heat stress.",
      category: "SOIL_MOISTURE",
      allowDosageGuidance: false,
      escalated: false,
      source: "policy-knowledge",
      suggestedLinks: [
        { label: isHi ? "समीक्षित लेख पढ़ें" : "Read Soil Health Guides", href: "/knowledge" },
        { label: isHi ? "किसान समूह" : "Join Farmer Groups", href: "/communities" },
      ],
    };
  }

  if (/(wheat|rice|paddy|cotton|tomato|crop|season|गेहूं|धान|कपास|टमाटर|फ़सल|फसल|सीज़न)/i.test(msg)) {
    const season = getCurrentIndianCropSeason(new Date().getMonth());
    return {
      reply: isHi
        ? `अभी ${season.hi} है (प्रमुख फ़सलें: ${season.cropsHi})। आप अपनी फ़सल के चरण (बुवाई, कल्ले निकलना, फूल या कटाई) के अनुसार सुबह के समय नियमित निरीक्षण करें और आवश्यकता होने पर प्रमाणित विशेषज्ञ से सलाह लें।`
        : `We are currently in ${season.en} (focus crops: ${season.cropsEn}). Scout representative spots in morning daylight for moisture, yellowing, or insect activity, and log observations to get better expert context.`,
      category: "CROP_GUIDE",
      allowDosageGuidance: false,
      escalated: false,
      source: "policy-knowledge",
      suggestedLinks: [
        { label: isHi ? "किसान डैशबोर्ड" : "Crop Calendar & Weather", href: "/dashboard" },
        { label: isHi ? "विशेषज्ञ सलाह" : "Ask an Agronomist", href: "/advisory" },
      ],
    };
  }

  if (/(expert|advis|doctor|training|webinar|विशेषज्ञ|सलाह|प्रशिक्षण|वेबिनार)/i.test(msg)) {
    return {
      reply: isHi
        ? "लेट्सएग्री के प्रमाणित कृषि विशेषज्ञों की शैक्षिक योग्यता की समीक्षा की जाती है। बेहतर उत्तर के लिए फ़सल की किस्म, बुवाई की तारीख और हालिया मौसम ज़रूर लिखें। सामान्य उत्तर समय: 24 घंटे (सोम–शनि)।"
        : "LetsAgri verifies agronomist qualifications before awarding the Verified Expert badge. Include crop variety, sowing date, and recent weather for faster, more useful answers. Typical response time: 24 hours (Mon–Sat, IST).",
      category: "EXPERTS",
      allowDosageGuidance: false,
      escalated: false,
      source: "policy-knowledge",
      suggestedLinks: [
        { label: isHi ? "विशेषज्ञ देखें" : "Browse Experts & Training", href: "/advisory" },
        { label: isHi ? "संपर्क करें" : "Contact Support", href: "/contact" },
      ],
    };
  }

  if (/(register|login|account|signup|free|cost|पंजीकरण|लॉगिन|खाता|मुफ्त|फीस)/i.test(msg)) {
    return {
      reply: isHi
        ? "लेट्सएग्री पर ब्राउज़ करना, ज्ञान केंद्र पढ़ना और किसान समूह देखना बिल्कुल मुफ्त है। पोस्ट करने, पूछताछ भेजने या अपने खेत सहेजने के लिए मुफ्त OTP से लॉगिन करें।"
        : "Browsing the market, reading reviewed guides, and discovering public communities on LetsAgri is free. Sign in with a free one-time OTP when you want to post, send enquiries, save farms, or ask verified experts.",
      category: "ONBOARDING",
      allowDosageGuidance: false,
      escalated: false,
      source: "policy-knowledge",
      suggestedLinks: [
        { label: isHi ? "नया खाता बनाएं" : "Create Free Account", href: "/onboarding" },
        { label: isHi ? "लॉगिन करें" : "Sign In", href: "/login" },
      ],
    };
  }

  return {
    reply: isHi
      ? "मैं AgriAI हूँ — मिट्टी की नमी, फ़सल सीज़न, AI पत्ती स्कैन, बाज़ार पूछताछ और प्रमाणित विशेषज्ञों से जुड़ने में आपकी मदद कर सकता हूँ। कृपया अपना प्रश्न थोड़ा स्पष्ट लिखें या नीचे दिए सुझाव चुनें।"
      : "I am AgriAI — I can help with soil moisture practices, seasonal crop checklists, taking clear leaf-scan photos, direct marketplace enquiries, and connecting with verified agronomists. Try asking a specific question or tap a quick topic below.",
    category: "GENERAL",
    allowDosageGuidance: false,
    escalated: false,
    source: "policy-knowledge",
    suggestedLinks: [
      { label: isHi ? "ज्ञान केंद्र" : "Knowledge Center", href: "/knowledge" },
      { label: isHi ? "बाज़ार देखें" : "Explore Market", href: "/marketplace" },
      { label: isHi ? "विशेषज्ञ सलाह" : "Verified Experts", href: "/advisory" },
    ],
  };
}
