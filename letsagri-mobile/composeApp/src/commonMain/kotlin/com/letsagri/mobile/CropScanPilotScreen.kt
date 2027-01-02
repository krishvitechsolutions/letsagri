package com.letsagri.mobile

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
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
import com.letsagri.shared.i18n.MobileStrings
import com.letsagri.shared.model.AiScanResultDto
import com.letsagri.shared.model.CaptureSlot
import com.letsagri.shared.model.PilotCrop
import com.letsagri.shared.model.ScanHistoryEntry

private val DeepForest = Color(0xFF0E291A)
private val ForestPrimary = Color(0xFF1C6B37)
private val LimeHighlight = Color(0xFFD7F25A)
private val WarnSurface = Color(0xFF3A2D0B)
private val WarnBorder = Color(0xFFD99A26)
private val CardDark = Color(0xFF163524)

private val GROWTH_STAGES = listOf("Sowing", "Vegetative", "Flowering", "Maturity")

/**
 * Android-first AI Crop Scan Pilot screen (v3.0 §5.7).
 * Strictly enforces:
 * - Pilot crops only: Wheat, Rice, Cotton, Tomato.
 * - 3-photo guided capture checklist (CameraX adapter connects here on Android).
 * - Separate optional AI training opt-in (default OFF).
 * - allowDosageGuidance is always false (zero blanket pesticide/fertiliser dosages).
 * - Direct escalation to verified agronomist for low-confidence or uncertain results.
 */
@Composable
fun CropScanPilotScreen(
    locale: AppLocale,
    strings: MobileStrings,
    onBack: () -> Unit
) {
    val isHi = locale == AppLocale.HI
    var selectedCrop by remember { mutableStateOf(PilotCrop.WHEAT) }
    var selectedStage by remember { mutableStateOf(GROWTH_STAGES[1]) }
    var capturedSlots by remember { mutableStateOf(setOf<CaptureSlot>()) }
    var symptomsNote by remember { mutableStateOf("") }
    var trainingConsent by remember { mutableStateOf(false) }
    var currentResult by remember { mutableStateOf<AiScanResultDto?>(null) }
    var escalatedCurrent by remember { mutableStateOf(false) }
    var history by remember { mutableStateOf(listOf<ScanHistoryEntry>()) }
    var validationError by remember { mutableStateOf<String?>(null) }

    val scroll = rememberScrollState()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(DeepForest)
            .verticalScroll(scroll)
            .padding(horizontal = 18.dp, vertical = 20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Header bar
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            TextButton(onClick = onBack) {
                Text(if (isHi) "← वापस" else "← Back", color = Color.White, fontWeight = FontWeight.SemiBold)
            }
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(999.dp))
                    .background(LimeHighlight.copy(alpha = 0.16f))
                    .border(1.dp, LimeHighlight.copy(alpha = 0.5f), RoundedCornerShape(999.dp))
                    .padding(horizontal = 12.dp, vertical = 6.dp)
            ) {
                Text(
                    strings.scanPilotBadge,
                    color = LimeHighlight,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }

        // Strict Safety Guardrail Banner
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(18.dp))
                .background(WarnSurface)
                .border(1.dp, WarnBorder.copy(alpha = 0.6f), RoundedCornerShape(18.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Text(
                if (isHi) "AI सुरक्षा नियम" else "AI Safety Guardrail",
                color = LimeHighlight,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold
            )
            Text(
                strings.scanDisclaimer,
                color = Color(0xFFFFF4DC),
                fontSize = 12.sp,
                lineHeight = 17.sp
            )
        }

        if (currentResult == null) {
            // Step 1: Pilot Crop Selector
            Text(
                strings.scanSelectCrop,
                color = Color.White,
                fontSize = 14.sp,
                fontWeight = FontWeight.SemiBold
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                PilotCrop.entries.forEach { crop ->
                    val active = selectedCrop == crop
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(999.dp))
                            .background(if (active) LimeHighlight else CardDark)
                            .border(
                                1.dp,
                                if (active) LimeHighlight else Color.White.copy(alpha = 0.2f),
                                RoundedCornerShape(999.dp)
                            )
                            .clickable { selectedCrop = crop }
                            .padding(vertical = 10.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            if (isHi) crop.labelHi else crop.labelEn,
                            color = if (active) DeepForest else Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }
            }

            // Growth Stage Selector
            Text(
                if (isHi) "फसल अवस्था" else "Growth Stage",
                color = Color.White.copy(alpha = 0.9f),
                fontSize = 13.sp,
                fontWeight = FontWeight.Medium
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                GROWTH_STAGES.forEach { stage ->
                    val active = selectedStage == stage
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (active) ForestPrimary else CardDark)
                            .clickable { selectedStage = stage }
                            .padding(vertical = 8.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            stage,
                            color = Color.White,
                            fontSize = 10.sp,
                            fontWeight = if (active) FontWeight.Bold else FontWeight.Normal
                        )
                    }
                }
            }

            // Step 2: 3-Photo Guided Capture Checklist
            Text(
                strings.scanPhotoChecklist,
                color = Color.White,
                fontSize = 14.sp,
                fontWeight = FontWeight.SemiBold
            )
            CaptureSlot.entries.forEach { slot ->
                val done = slot in capturedSlots
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(if (done) ForestPrimary.copy(alpha = 0.45f) else CardDark)
                        .border(
                            1.dp,
                            if (done) LimeHighlight else Color.White.copy(alpha = 0.18f),
                            RoundedCornerShape(16.dp)
                        )
                        .clickable {
                            capturedSlots = if (done) capturedSlots - slot else capturedSlots + slot
                            validationError = null
                        }
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            if (isHi) slot.titleHi else slot.titleEn,
                            color = Color.White,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(
                            if (isHi) slot.tipHi else slot.tipEn,
                            color = Color.White.copy(alpha = 0.72f),
                            fontSize = 11.sp
                        )
                    }
                    Text(
                        if (done) (if (isHi) "✓ जुड़ा" else "✓ Ready") else (if (isHi) "+ फोटो" else "+ Add"),
                        color = if (done) LimeHighlight else Color.White.copy(alpha = 0.8f),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            // Symptoms note
            OutlinedTextField(
                value = symptomsNote,
                onValueChange = { symptomsNote = it },
                placeholder = { Text(strings.scanSymptomsHint, color = Color.White.copy(alpha = 0.5f), fontSize = 12.sp) },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = LimeHighlight,
                    unfocusedBorderColor = Color.White.copy(alpha = 0.25f),
                    focusedTextColor = Color.White,
                    unfocusedTextColor = Color.White
                )
            )

            // Separate optional AI training consent (default OFF)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(CardDark)
                    .clickable { trainingConsent = !trainingConsent }
                    .padding(horizontal = 10.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Checkbox(
                    checked = trainingConsent,
                    onCheckedChange = { trainingConsent = it },
                    colors = CheckboxDefaults.colors(
                        checkedColor = LimeHighlight,
                        checkmarkColor = DeepForest,
                        uncheckedColor = Color.White.copy(alpha = 0.6f)
                    )
                )
                Text(
                    strings.scanTrainingConsent,
                    color = Color.White.copy(alpha = 0.85f),
                    fontSize = 11.sp,
                    lineHeight = 15.sp
                )
            }

            if (validationError != null) {
                Text(validationError!!, color = Color(0xFFFFB4A9), fontSize = 12.sp, fontWeight = FontWeight.Medium)
            }

            Button(
                onClick = {
                    if (CaptureSlot.LEAF_CLOSEUP !in capturedSlots) {
                        validationError = if (isHi) {
                            "कृपया पहले प्रभावित पत्ती की करीबी फ़ोटो जोड़ें।"
                        } else {
                            "Please attach at least the affected leaf close-up photo first."
                        }
                        return@Button
                    }
                    val confidence = if (capturedSlots.size == 3) 68 else 46
                    val decision = if (confidence >= 60) "PRELIMINARY_OBSERVATION" else "NEEDS_EXPERT_REVIEW"
                    val cropLabel = if (isHi) selectedCrop.labelHi else selectedCrop.labelEn
                    val result = AiScanResultDto(
                        id = "res-pilot-${history.size + 1}",
                        scanCaseId = "case-pilot-${history.size + 1}",
                        modelVersion = "pilot-mobilenet-v0.3",
                        policyVersion = "v3.0-no-dosage",
                        decision = decision,
                        candidateIssue = if (isHi) {
                            "$cropLabel पत्ती में नमी/तनाव के प्रारंभिक संकेत (समीक्षा आवश्यक)"
                        } else {
                            "Possible early leaf stress / nutrient-moisture sign in $cropLabel (verify in field)"
                        },
                        confidencePct = confidence,
                        uncertaintyNote = if (isHi) {
                            "यह केवल मोबाइल प्रीव्यू परिणाम है। सटीक पुष्टि के लिए प्रमाणित विशेषज्ञ से समीक्षा कराएं।"
                        } else {
                            "Local pilot preview — confidence is moderate/low. Upload clearer daylight photos or escalate to a verified agronomist."
                        },
                        safeNextSteps = if (isHi) {
                            "1) मिट्टी की नमी जांचें 2) प्रभावित पत्तियों को अलग देखकर फैलाव नोट करें 3) विशेषज्ञ से पुष्टि करें।"
                        } else {
                            "1) Check topsoil moisture before irrigating 2) Monitor whether nearby plants show the same pattern 3) Consult a verified agronomist before any input application."
                        },
                        allowDosageGuidance = false
                    )
                    currentResult = result
                    escalatedCurrent = false
                    history = listOf(
                        ScanHistoryEntry(
                            id = result.scanCaseId,
                            cropLabel = cropLabel,
                            growthStage = selectedStage,
                            decision = result.decision,
                            candidateIssue = result.candidateIssue,
                            confidencePct = result.confidencePct,
                            escalatedToExpert = false
                        )
                    ) + history
                },
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(999.dp),
                colors = ButtonDefaults.buttonColors(containerColor = LimeHighlight)
            ) {
                Text(
                    strings.scanSubmitCta,
                    color = DeepForest,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold
                )
            }
        } else {
            val res = currentResult!!
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
                    .background(Color.White)
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        if (isHi) "प्रारंभिक अवलोकन" else "Preliminary Observation",
                        color = DeepForest,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        "${res.confidencePct}%",
                        color = ForestPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold
                    )
                }

                Text(res.candidateIssue, color = Color(0xFF1A241D), fontSize = 14.sp, fontWeight = FontWeight.SemiBold)

                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(999.dp))
                        .background(Color(0xFFFFF3CD))
                        .padding(horizontal = 10.dp, vertical = 4.dp)
                ) {
                    Text(
                        strings.scanNoDosageBadge,
                        color = Color(0xFF664D03),
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }

                Text(res.uncertaintyNote, color = Color(0xFF4F5B53), fontSize = 12.sp, lineHeight = 17.sp)
                Text(
                    if (isHi) "सुरक्षित अगले कदम:" else "Safe next steps:",
                    color = DeepForest,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(res.safeNextSteps, color = Color(0xFF2D3831), fontSize = 12.sp, lineHeight = 17.sp)

                if (escalatedCurrent) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(Color(0xFFE7F5EA))
                            .padding(10.dp)
                    ) {
                        Text(
                            if (isHi) {
                                "✓ केस प्रमाणित कृषि विशेषज्ञ को समीक्षा हेतु भेजा गया।"
                            } else {
                                "✓ Case escalated to verified agronomist review queue."
                            },
                            color = ForestPrimary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                } else {
                    Button(
                        onClick = {
                            escalatedCurrent = true
                            history = history.mapIndexed { idx, entry ->
                                if (idx == 0) entry.copy(escalatedToExpert = true) else entry
                            }
                        },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(999.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = ForestPrimary)
                    ) {
                        Text(strings.scanEscalateCta, color = Color.White, fontWeight = FontWeight.SemiBold)
                    }
                }

                OutlinedButton(
                    onClick = {
                        currentResult = null
                        capturedSlots = emptySet()
                        symptomsNote = ""
                        validationError = null
                    },
                    modifier = Modifier.fillMaxWidth().height(46.dp),
                    shape = RoundedCornerShape(999.dp)
                ) {
                    Text(strings.scanNewCta, color = ForestPrimary, fontWeight = FontWeight.SemiBold)
                }
            }
        }

        if (history.isNotEmpty()) {
            Text(
                strings.scanHistoryTitle,
                color = Color.White,
                fontSize = 14.sp,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(top = 6.dp)
            )
            history.forEach { item ->
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(CardDark)
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(3.dp)
                ) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("${item.cropLabel} • ${item.growthStage}", color = LimeHighlight, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        Text("${item.confidencePct}%", color = Color.White.copy(alpha = 0.85f), fontSize = 11.sp)
                    }
                    Text(item.candidateIssue, color = Color.White, fontSize = 12.sp)
                    if (item.escalatedToExpert) {
                        Text(
                            if (isHi) "विशेषज्ञ समीक्षा के लिए भेजा गया" else "Escalated to verified expert",
                            color = LimeHighlight.copy(alpha = 0.9f),
                            fontSize = 11.sp
                        )
                    }
                }
            }
        }
    }
}
