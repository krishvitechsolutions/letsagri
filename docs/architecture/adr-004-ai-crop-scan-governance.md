# ADR-004: Async AI Crop Scan & Agronomic Safety Governance

- **Status:** Accepted
- **Date:** 2026-12-31

## Context
Farmers will upload crop photos from low-end Android phones over intermittent networks. Misdiagnosing crop issues or providing blanket pesticide/fertiliser dosages creates severe financial, safety, and legal risks.

## Decision
1. **Asynchronous Pipeline:** Mobile captures photos with guided framing → backend issues short-lived signed GCS upload URL → mobile uploads & confirms → backend publishes job to Pub/Sub/Cloud Tasks and returns `PENDING` → `letsagri-ai` worker runs quality check, OOD detection, and versioned model inference → persists normalised result in PostgreSQL.
2. **Scoped Pilot:** Restricted to validated varieties and issue classes across **wheat, rice, cotton, and selected vegetables**.
3. **Uncertainty & Escalation:** Poor image quality, out-of-scope crop, or confidence below class-specific threshold triggers a request for more photos/context or routes to a verified agronomist (`expert_reviews`).
4. **No Blanket Dosages:** Output strictly avoids blanket pesticide/fertiliser dosage recommendations or mixing instructions. Formal chemical/nutrient guidance requires context-specific, label-compliant agronomist review.
5. **Consent & Audit:** Every scan stores `model_version`, `policy_version`, timestamps, and separate consent flag before any secondary use of images for model training. Original AI output is preserved separately from expert overrides.
