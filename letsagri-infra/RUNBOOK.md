# LetsAgri GCP Deployment & Operations Runbook

Region: **`asia-south1` (Mumbai)** · IaC: [`terraform/`](terraform/) · Deploy workflow: [`.github/workflows/deploy-gcp.yml`](../.github/workflows/deploy-gcp.yml)

---

## 0. Pending Configuration TODOs (`dev` / `staging` / `prod`)

- [ ] **Custom domains & CORS origins (`cors_allowed_origins`):**
  - `dev`: confirm final web origin(s) (currently placeholder `http://localhost:3000` in [`terraform.tfvars.example`](terraform/terraform.tfvars.example))
  - `staging`: confirm final custom domain (currently placeholder `https://staging.letsagri.com` in [`staging.tfvars.example`](terraform/staging.tfvars.example))
  - `prod`: confirm final custom domains (currently placeholder `https://www.letsagri.com,https://app.letsagri.com,https://admin.letsagri.com` in [`prod.tfvars.example`](terraform/prod.tfvars.example))
- [ ] **GCP Project IDs & Billing:** confirm real Project IDs for `dev`, `staging`, and `prod` to replace `letsagri-*-000000` placeholders.
- [ ] **Production web runtime env:** set `LETSAGRI_API_URL` and `LETSAGRI_ALLOW_PREVIEW_FALLBACK=false` on Cloud Run `letsagri-web-*`.

---

## 1. One-Time Environment Bootstrap (per `dev` / `staging` / `prod` project)

1. **Create GCP project & link billing** in Google Cloud Console (or via `gcloud`).
2. **Copy tfvars:**
   ```bash
   cd letsagri-infra/terraform
   cp staging.tfvars.example staging.tfvars
   # Replace project_id, cors_allowed_origins, and image URIs with your project ID
   ```
3. **Apply Terraform foundation (first pass creates Artifact Registry, Secret containers, Cloud SQL, Buckets, Pub/Sub & IAM):**
   ```bash
   terraform init
   terraform plan -var-file=staging.tfvars
   terraform apply -var-file=staging.tfvars
   ```
   *(If Cloud Run initial image pull fails because images aren't pushed yet, target `google_artifact_registry_repository.containers` and `google_secret_manager_secret.app` first, populate secrets, push images, then run full `terraform apply`.)*

4. **Populate Secret Manager values out-of-band (never commit secrets to Git or tfvars):**
   ```bash
   # Strong random DB password
   printf '%s' "<STRONG_DB_PASSWORD>" | gcloud secrets versions add letsagri-db-password-staging --data-file=- --project=<PROJECT_ID>

   # 32+ byte random JWT signing key
   openssl rand -base64 48 | tr -d '\n' | gcloud secrets versions add letsagri-jwt-secret-staging --data-file=- --project=<PROJECT_ID>

   # Initial Admin password
   printf '%s' "<STRONG_ADMIN_PASSWORD>" | gcloud secrets versions add letsagri-admin-password-staging --data-file=- --project=<PROJECT_ID>
   ```
5. **Create Cloud SQL database user `letsagri`:**
   ```bash
   gcloud sql users create letsagri \
     --instance=letsagri-staging-pg17 \
     --password="<SAME_DB_PASSWORD>" \
     --project=<PROJECT_ID>
   ```

---

## 2. Configure GitHub Actions Deployment (Zero JSON Keys via WIF)

Under **GitHub → Settings → Environments** (`dev`, `staging`, `prod`), set repository/environment variables:
- `GCP_PROJECT_ID` — target GCP project ID
- `GCP_WIF_PROVIDER` — Workload Identity Pool provider resource name
- `GCP_DEPLOY_SA` — dedicated CI deployer service account email (with `roles/run.developer`, `roles/artifactregistry.writer`, `roles/iam.serviceAccountUser` on the two runtime SAs)

Trigger deployment manually from **Actions → Deploy to GCP Cloud Run → Run workflow**.

---

## 3. Cloud Run Database Driver (Backend)
`com.google.cloud.sql:postgres-socket-factory:1.31.3` (`runtime` scope) is already wired into `letsagri-backend/pom.xml`, so Cloud Run connects natively over the Cloud SQL Unix socket (`/cloudsql/<CONNECTION_NAME>`).

---

## 4. Backup, Restore & Rollback Drills
- **Automated Backups:** Daily at `20:30 UTC` (`02:00 IST`), retained 7d (`dev`), 14d (`staging`), 30d + PITR (`prod`).
- **Restore Drill (quarterly):** Restore a `staging` Cloud SQL snapshot into a temp instance, verify Flyway `V1`–`V9` table counts, record RTO/RPO, then delete the temp instance.
- **Instant Cloud Run Rollback:**
  ```bash
  gcloud run services update-traffic letsagri-backend-prod --to-revisions=<PREV_REVISION>=100 --region=asia-south1 --project=<PROJECT_ID>
  ```
- **Budget Alerts:** Configure 50% / 80% / 100% monthly spend alerts under **Billing → Budgets & alerts** in every project.
