# Phase 0 Deliverable 5: GCP Environments Plan (Dev, Staging, Production)

> **Note:** Provisioning live GCP projects requires your GCP billing account and `gcloud` authentication. Terraform foundations are prepared in [`letsagri-infra/terraform/`](../../letsagri-infra/terraform/).

## 1. Environment Topology & Cost Optimization (`asia-south1`, Mumbai)

| Setting | `dev` | `staging` | `prod` |
|---|---|---|---|
| GCP Project | `letsagri-dev-<id>` | `letsagri-stg-<id>` | `letsagri-prod-<id>` |
| Cloud Run (`letsagri-backend`) | `0–1` inst, 1 vCPU, 512Mi | `0–2` inst, 1 vCPU, 1Gi | `1–10` inst, 2 vCPU, 2Gi (min 1 only at launch) |
| Cloud Run (`letsagri-web`) | `0–1` inst, 1 vCPU, 512Mi | `0–2` inst, 1 vCPU, 1Gi | `1–10` inst, 1 vCPU, 1Gi + Cloud CDN (public only) |
| Cloud SQL (PostgreSQL 17) | `db-f1-micro` (zonal) | `db-custom-1-3840` (zonal) | `db-custom-2-7680` (regional HA) |
| Automated Backups & PITR | Daily, 7-day retention | Daily, 14-day retention | Daily, 30-day retention + 7-day PITR |
| Cloud Storage | Standard (private + public buckets) | Standard + lifecycle | Standard + versioning + 365-day lifecycle |
| Secrets | Secret Manager (separate keys) | Secret Manager | Secret Manager (rotation policy) |
| Budget Alert Thresholds | Monthly cap alert (50/80/100%) | Monthly cap alert | Monthly + anomaly alerts |

## 2. Security & Backup Guardrails
- **Separate IAM per environment:** No shared service-account keys; Workload Identity Federation for GitHub Actions CI/CD (zero long-lived JSON keys).
- **Private Media Bucket:** `public_access_prevention = enforced`, `uniform_bucket_level_access = true`. Access strictly via short-lived signed URLs.
- **No private caching:** Cloud CDN caches only approved static public assets and public CMS pages — never `/dashboard`, `/admin`, or authenticated `/api/*`.
- **Disaster Recovery Drill:** Restore a `staging` Cloud SQL snapshot quarterly and record RTO/RPO measurements.

## 3. Cost-Optimization Principles
1. Modular monolith (1 backend Cloud Run service instead of 10+ microservices).
2. Scale-to-zero in `dev` and `staging`.
3. Add Redis/Memorystore only when measured load justifies it (PostgreSQL handles Phase 1–4 cleanly).
4. Compress uploaded crop images on-device before GCS upload to cut bandwidth and storage costs.
