import type { Locale } from "./types";

export const UI_COPY: Record<
  Locale,
  {
    nav: {
      home: string;
      dashboard: string;
      marketplace: string;
      knowledge: string;
      admin: string;
      contact: string;
    };
    hero: {
      headlineTop: string;
      headlineBottom: string;
      subheadline: string;
      primaryCta: string;
      secondaryCta: string;
      scrollNow: string;
    };
    servicesTitle: string;
    servicesSubtitle: string;
    mobileSection: {
      badge: string;
      title: string;
      body: string;
      disclaimer: string;
    };
    faqTitle: string;
    footerNote: string;
    marketplaceBanner: string;
    sendEnquiry: string;
  }
> = {
  en: {
    nav: {
      home: "Home",
      dashboard: "Dashboard",
      marketplace: "Market",
      knowledge: "Knowledge",
      admin: "Admin CMS",
      contact: "Contact Us",
    },
    hero: {
      headlineTop: "Grow Green, Grow Better",
      headlineBottom: "Empowering Agriculture",
      subheadline:
        "Discover sustainable farming solutions, verified crop guidance, and direct buyer–seller marketplace connections across India.",
      primaryCta: "Get Started",
      secondaryCta: "Explore Market",
      scrollNow: "Scroll Now",
    },
    servicesTitle: "Built for Every Stage of Indian Farming",
    servicesSubtitle:
      "One shared API platform powering our web portal, Android-first Kotlin Multiplatform app, and verified expert network.",
    mobileSection: {
      badge: "Android-First • Kotlin Multiplatform",
      title: "Guided AI Crop Scan in Your Pocket",
      body: "Designed for affordable Android phones and intermittent rural networks. Capture leaf photos, receive preliminary stress observations with confidence levels, and escalate uncertain cases directly to verified agronomists.",
      disclaimer:
        "Pilot scope: wheat, rice, cotton & selected vegetables. Preliminary observation only — never blanket pesticide or fertiliser dosages.",
    },
    faqTitle: "Frequently Asked Questions",
    footerNote:
      "Marketplace operates on listings and direct buyer–seller enquiries at launch. No online payment collection or delivery guarantees.",
    marketplaceBanner:
      "Listings & Direct Enquiries Only — Buyers and sellers connect directly to finalize terms.",
    sendEnquiry: "Send Enquiry",
  },
  hi: {
    nav: {
      home: "होम",
      dashboard: "डैशबोर्ड",
      marketplace: "बाज़ार",
      knowledge: "जानकारी",
      admin: "एडमिन CMS",
      contact: "संपर्क करें",
    },
    hero: {
      headlineTop: "हरा उगाएं, बेहतर उगाएं",
      headlineBottom: "भारतीय कृषि को सशक्त बनाएं",
      subheadline:
        "टिकाऊ खेती के समाधान, प्रमाणित फसल मार्गदर्शन और सीधे खरीदार–विक्रेता बाज़ार से जुड़ें।",
      primaryCta: "शुरू करें",
      secondaryCta: "बाज़ार देखें",
      scrollNow: "नीचे देखें",
    },
    servicesTitle: "भारतीय खेती के हर चरण के लिए उपयोगी सेवाएं",
    servicesSubtitle:
      "वेब पोर्टल, एंड्रॉइड-प्रथम कोटलिन मल्टीप्लेटफ़ॉर्म ऐप और प्रमाणित विशेषज्ञ नेटवर्क के लिए एक साझा API प्लेटफ़ॉर्म।",
    mobileSection: {
      badge: "एंड्रॉइड-प्रथम • कोटलिन मल्टीप्लेटफ़ॉर्म",
      title: "आपकी जेब में मार्गदर्शित AI फसल स्कैन",
      body: "कम कीमत वाले स्मार्टफोन और धीमे इंटरनेट के लिए डिज़ाइन किया गया। पत्ती की स्पष्ट फ़ोटो लें, प्रारंभिक अवलोकन व विश्वास स्तर देखें और ज़रूरत पड़ने पर प्रमाणित विशेषज्ञ से सलाह लें।",
      disclaimer:
        "पायलट कवरेज: गेहूं, धान, कपास और चुनी हुई सब्ज़ियाँ। यह केवल प्रारंभिक अवलोकन है — सामान्य कीटनाशक या उर्वरक खुराक नहीं दी जाती।",
    },
    faqTitle: "अक्सर पूछे जाने वाले प्रश्न",
    footerNote:
      "शुरुआती लॉन्च में बाज़ार केवल लिस्टिंग और सीधी पूछताछ पर आधारित है। प्लेटफ़ॉर्म ऑनलाइन भुगतान या डिलीवरी नहीं संभालता।",
    marketplaceBanner:
      "केवल लिस्टिंग और सीधी पूछताछ — खरीदार और विक्रेता आपस में संपर्क कर शर्तें तय करते हैं।",
    sendEnquiry: "पूछताछ भेजें",
  },
};
