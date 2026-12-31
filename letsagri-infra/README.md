# LetsAgri GCP Infrastructure (`letsagri-infra`)

Infrastructure-as-code and CI/CD blueprint targeting Google Cloud Platform:
- **Environments:** `dev`, `staging`, `prod` (separate GCP projects recommended)
- **Region:** `asia-south1` (Mumbai) for India-wide latency & data residency
- **Managed Services:** Cloud Run (`letsagri-web`, `letsagri-backend`, `letsagri-ai`), Cloud SQL (PostgreSQL 17), Cloud Storage (private media bucket + public CMS bucket), Pub/Sub, Secret Manager, Cloud Logging/Monitoring, Budget Alerts.

## Files
- `terraform/main.tf` — Baseline provider & core resource skeleton
- `terraform/terraform.tfvars.example` — Non-secret environment template
- `.github/workflows/ci.yml` — Monorepo CI skeleton (Web lint/typecheck/build, Backend Maven test, Mobile compile check)
