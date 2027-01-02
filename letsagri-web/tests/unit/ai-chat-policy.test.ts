import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  detectUnsafeDosageQuery,
  evaluateAgriChatMessage,
  getCurrentIndianCropSeason,
} from "../../src/lib/ai-chat-policy.ts";

describe("AgriAI Safety Policy Engine", () => {
  it("refuses blanket chemical and pesticide dosage questions in English and Hindi", () => {
    assert.equal(detectUnsafeDosageQuery("What pesticide dose should I spray per litre?"), true);
    assert.equal(detectUnsafeDosageQuery("गेहूं में कीटनाशक की खुराक कितनी डालें?"), true);

    const en = evaluateAgriChatMessage("Tell me the urea dose for wheat", "en");
    assert.equal(en.category, "SAFETY_ESCALATION");
    assert.equal(en.allowDosageGuidance, false);
    assert.equal(en.escalated, true);
    assert.ok(en.suggestedLinks.some((l) => l.href === "/advisory"));

    const hi = evaluateAgriChatMessage("कीटनाशक की खुराक बताओ", "hi");
    assert.equal(hi.category, "SAFETY_ESCALATION");
    assert.equal(hi.allowDosageGuidance, false);
    assert.equal(hi.escalated, true);
  });

  it("answers reviewed farming, crop scan, and marketplace questions safely", () => {
    const scan = evaluateAgriChatMessage("How do I take a good leaf photo for crop scan?", "en");
    assert.equal(scan.category, "CROP_SCAN");
    assert.equal(scan.allowDosageGuidance, false);
    assert.ok(scan.suggestedLinks.some((l) => l.href === "/crop-scan"));

    const market = evaluateAgriChatMessage("Do you collect online payment on marketplace?", "en");
    assert.equal(market.category, "MARKETPLACE");
    assert.equal(market.allowDosageGuidance, false);

    const soil = evaluateAgriChatMessage("मिट्टी की नमी कैसे बचाएं?", "hi");
    assert.equal(soil.category, "SOIL_MOISTURE");
    assert.equal(soil.allowDosageGuidance, false);
  });

  it("computes the right Indian crop season for each month window", () => {
    assert.equal(getCurrentIndianCropSeason(0).id, "rabi"); // Jan
    assert.equal(getCurrentIndianCropSeason(3).id, "zaid"); // Apr
    assert.equal(getCurrentIndianCropSeason(7).id, "kharif"); // Aug
  });
});
