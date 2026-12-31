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
        navHome = "होम",
        navLearn = "जानकारी",
        navScan = "स्कैन",
        navCommunity = "समूह",
        navProfile = "प्रोफ़ाइल"
    )
}
