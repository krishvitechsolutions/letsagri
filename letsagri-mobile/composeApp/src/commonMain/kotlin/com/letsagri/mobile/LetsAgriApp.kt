package com.letsagri.mobile

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.letsagri.shared.i18n.AppLocale
import com.letsagri.shared.i18n.stringsFor

private val ForestGreen = Color(0xFF1C6B37)
private val LeafGreen = Color(0xFF4C9A2A)
private val LimeAccent = Color(0xFFD7F25A)
private val CanvasNeutral = Color(0xFFF4F5F2)
private val InkDark = Color(0xFF111813)

enum class MobileScreen { ONBOARDING, HOME, SCAN }

/**
 * Shared Compose Multiplatform root matching docs/mobile_app.jpg.
 * Renders identically on Android now and iOS when the SwiftUI host is activated.
 * Brand name is injected from SiteConfig API (zero hardcoded brand copy).
 */
@Composable
fun LetsAgriApp(brandName: String = "LetsAgri") {
    var locale by remember { mutableStateOf(AppLocale.EN) }
    var screen by remember { mutableStateOf(MobileScreen.ONBOARDING) }
    val strings = stringsFor(locale)

    MaterialTheme(
        colorScheme = lightColorScheme(
            primary = ForestGreen,
            secondary = LeafGreen,
            background = CanvasNeutral,
            surface = Color.White,
            onSurface = InkDark
        )
    ) {
        Surface(modifier = Modifier.fillMaxSize(), color = CanvasNeutral) {
            when (screen) {
                MobileScreen.ONBOARDING -> OnboardingView(
                    brandName = brandName,
                    tagline = strings.tagline,
                    ctaLabel = strings.startScanCta,
                    locale = locale,
                    onToggleLocale = { locale = if (locale == AppLocale.EN) AppLocale.HI else AppLocale.EN },
                    onContinue = { screen = MobileScreen.HOME }
                )
                MobileScreen.HOME -> HomeView(
                    brandName = brandName,
                    strings = strings,
                    locale = locale,
                    onToggleLocale = { locale = if (locale == AppLocale.EN) AppLocale.HI else AppLocale.EN },
                    onOpenScan = { screen = MobileScreen.SCAN }
                )
                MobileScreen.SCAN -> CropScanView(
                    disclaimer = strings.scanDisclaimer,
                    onBack = { screen = MobileScreen.HOME }
                )
            }
        }
    }
}

@Composable
private fun OnboardingView(
    brandName: String,
    tagline: String,
    ctaLabel: String,
    locale: AppLocale,
    onToggleLocale: () -> Unit,
    onContinue: () -> Unit
) {
    Column(
        modifier = Modifier.fillMaxSize().background(Color.White).padding(24.dp),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(brandName, fontSize = 26.sp, fontWeight = FontWeight.Bold, color = ForestGreen)
            TextButton(onClick = onToggleLocale) {
                Text(if (locale == AppLocale.EN) "हिन्दी" else "EN")
            }
        }
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(tagline, fontSize = 22.sp, fontWeight = FontWeight.SemiBold, color = InkDark)
            Text(
                "Android-first low-bandwidth experience • Kotlin Multiplatform",
                fontSize = 13.sp,
                color = Color(0xFF566159)
            )
        }
        Button(
            onClick = onContinue,
            modifier = Modifier.fillMaxWidth().height(52.dp),
            shape = RoundedCornerShape(999.dp),
            colors = ButtonDefaults.buttonColors(containerColor = ForestGreen)
        ) {
            Text(ctaLabel, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
private fun HomeView(
    brandName: String,
    strings: com.letsagri.shared.i18n.MobileStrings,
    locale: AppLocale,
    onToggleLocale: () -> Unit,
    onOpenScan: () -> Unit
) {
    Column(modifier = Modifier.fillMaxSize(), verticalArrangement = Arrangement.SpaceBetween) {
        Column(modifier = Modifier.weight(1f)) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(bottomStart = 28.dp, bottomEnd = 28.dp))
                    .background(ForestGreen)
                    .padding(horizontal = 20.dp, vertical = 28.dp)
            ) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        Text("${strings.greetingPrefix}, Farmer", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                        Text(brandName, color = LimeAccent, fontSize = 13.sp)
                    }
                    OutlinedButton(onClick = onToggleLocale, shape = RoundedCornerShape(999.dp)) {
                        Text(if (locale == AppLocale.EN) "हिन्दी" else "EN", color = Color.White)
                    }
                }
            }

            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Card(
                    modifier = Modifier.fillMaxWidth().clickable { onOpenScan() },
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = LimeAccent)
                ) {
                    Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(strings.scanBannerTitle, color = InkDark, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                        Text(strings.scanBannerSubtitle, color = Color(0xFF2B3A18), fontSize = 13.sp)
                    }
                }
                SectionCard(title = strings.articlesTitle, subtitle = "Soil moisture conservation & guided photo tips (CMS-fed)")
                SectionCard(title = strings.communityTitle, subtitle = "Public, private & invite-only farmer groups (Phase 4)")
                SectionCard(title = strings.askExpertTitle, subtitle = "${strings.askExpertCta} — verified agronomists (Phase 7)")
            }
        }

        Surface(color = Color.White, tonalElevation = 4.dp) {
            Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceAround,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(strings.navHome, fontSize = 11.sp, color = ForestGreen, fontWeight = FontWeight.Bold)
                Text(strings.navLearn, fontSize = 11.sp, color = Color(0xFF566159))
                Box(
                    modifier = Modifier.size(50.dp).clip(CircleShape).background(LeafGreen).clickable { onOpenScan() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(strings.navScan, color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
                Text(strings.navCommunity, fontSize = 11.sp, color = Color(0xFF566159))
                Text(strings.navProfile, fontSize = 11.sp, color = Color(0xFF566159))
            }
        }
    }
}

@Composable
private fun CropScanView(disclaimer: String, onBack: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxSize().background(Color(0xFF101912)).padding(20.dp),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        TextButton(onClick = onBack) { Text("← Back", color = Color.White) }
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(300.dp)
                .border(2.dp, Color.White.copy(alpha = 0.7f), RoundedCornerShape(24.dp))
                .padding(16.dp),
            contentAlignment = Alignment.BottomCenter
        ) {
            Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = Color.Black.copy(alpha = 0.65f))) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Pilot Viewfinder (CameraX Adapter Pending)", color = LimeAccent, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    Text(disclaimer, color = Color.White, fontSize = 12.sp)
                }
            }
        }
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
            Box(
                modifier = Modifier.size(68.dp).clip(CircleShape).border(3.dp, Color.White, CircleShape).background(LeafGreen)
            )
        }
    }
}

@Composable
private fun SectionCard(title: String, subtitle: String) {
    Card(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = Color.White)) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(title, fontWeight = FontWeight.SemiBold, color = InkDark, fontSize = 15.sp)
            Text(subtitle, color = Color(0xFF566159), fontSize = 13.sp)
        }
    }
}
