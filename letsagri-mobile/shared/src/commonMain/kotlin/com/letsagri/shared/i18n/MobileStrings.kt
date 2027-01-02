package com.letsagri.shared.i18n

enum class AppLocale(val code: String, val label: String) {
    EN("en", "English"),
    HI("hi", "हिन्दी")
}

data class MobileStrings(
    val greetingPrefix: String,
    val tagline: String,
    val startScanCta: String,
    val scanBannerTitle: String,
    val scanBannerSubtitle: String,
    val articlesTitle: String,
    val communityTitle: String,
    val askExpertTitle: String,
    val askExpertCta: String,
    val scanDisclaimer: String,
    val scanPilotBadge: String,
    val scanSelectCrop: String,
    val scanPhotoChecklist: String,
    val scanSymptomsHint: String,
    val scanTrainingConsent: String,
    val scanSubmitCta: String,
    val scanEscalateCta: String,
    val scanNewCta: String,
    val scanNoDosageBadge: String,
    val scanHistoryTitle: String,
    val navHome: String,
    val navLearn: String,
    val navScan: String,
    val navCommunity: String,
    val navProfile: String
)

fun stringsFor(locale: AppLocale): MobileStrings = when (locale) {
    AppLocale.EN -> MobileStrings(
        greetingPrefix = "Namaste",
        tagline = "Tailored crop guidance, communities & direct enquiries.",
        startScanCta = "Start Crop Scan",
        scanBannerTitle = "Scan Your Crop Now",
        scanBannerSubtitle = "Preliminary AI check • Expert escalation ready",
        articlesTitle = "Latest Articles",
        communityTitle = "Farmer Discussions",
        askExpertTitle = "Ask a Verified Expert",
        askExpertCta = "Open Advisory",
        scanDisclaimer = "Preliminary AI observation only — not a guaranteed diagnosis. No blanket dosages.",
        scanPilotBadge = "AI Crop Scan Pilot • Mobile Only",
        scanSelectCrop = "Select validated pilot crop",
        scanPhotoChecklist = "3-photo guided capture (tap to attach)",
        scanSymptomsHint = "Optional notes (e.g. yellowing leaf edges since 3 days)",
        scanTrainingConsent = "Optional: allow anonymised crop photos to improve AI models (OFF by default)",
        scanSubmitCta = "Run Preliminary Check",
        scanEscalateCta = "Escalate to Verified Expert",
        scanNewCta = "Start New Scan",
        scanNoDosageBadge = "No blanket chemical dosages issued",
        scanHistoryTitle = "Recent Pilot Scans",
        navHome = "Home",
        navLearn = "Learn",
        navScan = "Scan",
        navCommunity = "Groups",
        navProfile = "Profile"
    )
    AppLocale.HI -> MobileStrings(
        greetingPrefix = "नमस्ते",
        tagline = "फसल मार्गदर्शन, किसान समुदाय और सीधी बाज़ार पूछताछ।",
        startScanCta = "फसल स्कैन शुरू करें",
        scanBannerTitle = "अपनी फसल अभी स्कैन करें",
        scanBannerSubtitle = "प्रारंभिक AI जांच • विशेषज्ञ समीक्षा उपलब्ध",
        articlesTitle = "ताज़ा लेख",
        communityTitle = "किसान चर्चा",
        askExpertTitle = "प्रमाणित विशेषज्ञ से पूछें",
        askExpertCta = "सलाह लें",
        scanDisclaimer = "यह केवल प्रारंभिक AI अवलोकन है — निश्चित निदान नहीं। सामान्य खुराक नहीं दी जाती।",
        scanPilotBadge = "AI फसल स्कैन पायलट • केवल मोबाइल ऐप",
        scanSelectCrop = "मान्य पायलट फसल चुनें",
        scanPhotoChecklist = "3-फ़ोटो मार्गदर्शित कैप्चर (जोड़ने के लिए टैप करें)",
        scanSymptomsHint = "वैकल्पिक लक्षण लिखें (जैसे 3 दिन से पत्तियाँ पीली होना)",
        scanTrainingConsent = "वैकल्पिक: AI सुधार हेतु गुमनाम फ़ोटो उपयोग की अनुमति दें (डिफ़ॉल्ट बंद)",
        scanSubmitCta = "प्रारंभिक जांच चलाएं",
        scanEscalateCta = "प्रमाणित विशेषज्ञ को भेजें",
        scanNewCta = "नया स्कैन शुरू करें",
        scanNoDosageBadge = "कोई सामान्य कीटनाशक/उर्वरक खुराक नहीं",
        scanHistoryTitle = "हाल के पायलट स्कैन",
        navHome = "होम",
        navLearn = "जानकारी",
        navScan = "स्कैन",
        navCommunity = "समूह",
        navProfile = "प्रोफ़ाइल"
    )
}
