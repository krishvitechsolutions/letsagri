# LetsAgri AI Crop Scan Service (Phase 6 Skeleton)

Asynchronous inference & agronomic safety-policy service for the **Phase 6 pilot**:
- **Pilot Crops:** Wheat, Rice, Cotton, and selected vegetables (scoped by variety & region).
- **Pipeline:** Signed GCS upload → Pub/Sub / Cloud Tasks job → image quality check (blur/lighting) → out-of-distribution check → versioned model inference → safety policy engine → PostgreSQL result persistence → farmer notification.

## Mandatory Agronomic Safety Rules
1. Always return **preliminary observation** status with confidence & uncertainty band.
2. Route low-confidence, poor-quality, unsupported crops, or high-risk cases to **more photos/context** or **verified expert review**.
3. **Never** generate blanket pesticide/fertiliser dosages or unsafe mixing/application instructions.
4. Record `model_version` and `policy_version` on every inference.
5. Secondary use of farmer photos for training requires separate explicit consent.

## Structure
- `app/policy.py` — Safety-policy gating & uncertainty routing rules
- `model_registry.yaml` — Pilot crop coverage & threshold registry
- `requirements.txt` — Minimal serving dependencies (FastAPI / Pydantic)
