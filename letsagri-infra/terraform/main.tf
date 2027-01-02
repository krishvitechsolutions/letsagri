terraform {
  required_version = ">= 1.9.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

locals {
  services = toset([
    "run.googleapis.com",
    "sqladmin.googleapis.com",
    "secretmanager.googleapis.com",
    "artifactregistry.googleapis.com",
    "storage.googleapis.com",
    "pubsub.googleapis.com",
    "logging.googleapis.com",
    "monitoring.googleapis.com",
  ])
  labels = {
    app         = "letsagri"
    environment = var.environment
    managed_by  = "terraform"
  }
}

resource "google_project_service" "enabled" {
  for_each           = local.services
  service            = each.value
  disable_on_destroy = false
}

# Artifact Registry for container images
resource "google_artifact_registry_repository" "containers" {
  location      = var.region
  repository_id = "letsagri"
  description   = "LetsAgri Docker images (${var.environment})"
  format        = "DOCKER"
  labels        = local.labels
  depends_on    = [google_project_service.enabled]
}

# Least-privilege Service Accounts (never use default compute SA)
resource "google_service_account" "backend" {
  account_id   = "letsagri-backend-sa"
  display_name = "LetsAgri Backend Cloud Run SA"
}

resource "google_service_account" "web" {
  account_id   = "letsagri-web-sa"
  display_name = "LetsAgri Web Cloud Run SA"
}

# Private bucket for crop-scan photos, business verification docs, and user uploads
resource "google_storage_bucket" "private_media" {
  name                        = "${var.project_id}-letsagri-private-media"
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  labels                      = local.labels

  versioning {
    enabled = true
  }

  lifecycle_rule {
    action { type = "Delete" }
    condition { age = 365 }
  }
  depends_on = [google_project_service.enabled]
}

# Public CMS assets bucket (approved brand images, banners, public article media only)
resource "google_storage_bucket" "public_cms_assets" {
  name                        = "${var.project_id}-letsagri-public-assets"
  location                    = var.region
  uniform_bucket_level_access = true
  labels                      = local.labels
  depends_on                  = [google_project_service.enabled]
}

resource "google_storage_bucket_iam_member" "backend_private_media" {
  bucket = google_storage_bucket.private_media.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.backend.email}"
}

# Pub/Sub topic + dead-letter queue for async AI crop-scan processing (Phase 6)
resource "google_pubsub_topic" "crop_scan_dlq" {
  name       = "letsagri-${var.environment}-crop-scan-dlq"
  labels     = local.labels
  depends_on = [google_project_service.enabled]
}

resource "google_pubsub_topic" "crop_scan_jobs" {
  name       = "letsagri-${var.environment}-crop-scan-jobs"
  labels     = local.labels
  depends_on = [google_project_service.enabled]
}

resource "google_pubsub_subscription" "crop_scan_worker" {
  name                 = "letsagri-${var.environment}-crop-scan-worker"
  topic                = google_pubsub_topic.crop_scan_jobs.id
  ack_deadline_seconds = 60
  dead_letter_policy {
    dead_letter_topic     = google_pubsub_topic.crop_scan_dlq.id
    max_delivery_attempts = 5
  }
}

resource "google_pubsub_topic_iam_member" "backend_publish_scans" {
  topic  = google_pubsub_topic.crop_scan_jobs.id
  role   = "roles/pubsub.publisher"
  member = "serviceAccount:${google_service_account.backend.email}"
}

# Secret Manager containers (populate secret versions out-of-band; never commit secret values!)
locals {
  secret_ids = toset([
    "letsagri-db-password",
    "letsagri-jwt-secret",
    "letsagri-admin-password",
  ])
}

resource "google_secret_manager_secret" "app" {
  for_each  = local.secret_ids
  secret_id = "${each.value}-${var.environment}"
  labels    = local.labels
  replication {
    auto {}
  }
  depends_on = [google_project_service.enabled]
}

resource "google_secret_manager_secret_iam_member" "backend_secret_access" {
  for_each  = google_secret_manager_secret.app
  secret_id = each.value.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.backend.email}"
}

# Cloud SQL PostgreSQL 17 with automated daily backups & SSL
resource "google_sql_database_instance" "postgres" {
  name                = "letsagri-${var.environment}-pg17"
  database_version    = "POSTGRES_17"
  region              = var.region
  deletion_protection = var.db_deletion_protection

  settings {
    tier              = var.db_tier
    availability_type = var.enable_db_ha ? "REGIONAL" : "ZONAL"
    disk_autoresize   = true
    user_labels       = local.labels

    ip_configuration {
      ipv4_enabled = true
      ssl_mode     = "ENCRYPTED_ONLY"
    }

    backup_configuration {
      enabled                        = true
      start_time                     = "20:30" # ~02:00 IST off-peak
      point_in_time_recovery_enabled = var.enable_pitr
      backup_retention_settings {
        retained_backups = var.backup_retention_days
      }
    }
  }
  depends_on = [google_project_service.enabled]
}

resource "google_sql_database" "letsagri" {
  name     = "letsagri"
  instance = google_sql_database_instance.postgres.name
}

resource "google_project_iam_member" "backend_sql_client" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = "serviceAccount:${google_service_account.backend.email}"
}

# Cloud Run v2 — Backend API (Spring Boot 4.2.1 / Java 25 modular monolith)
resource "google_cloud_run_v2_service" "backend" {
  name     = "letsagri-backend-${var.environment}"
  location = var.region
  labels   = local.labels

  template {
    service_account = google_service_account.backend.email
    scaling {
      min_instance_count = var.backend_min_instances
      max_instance_count = var.backend_max_instances
    }

    volumes {
      name = "cloudsql"
      cloud_sql_instance {
        instances = [google_sql_database_instance.postgres.connection_name]
      }
    }

    containers {
      image = var.backend_image
      ports { container_port = 8080 }
      resources {
        limits = {
          cpu    = "1"
          memory = var.environment == "prod" ? "2Gi" : "1Gi"
        }
      }
      volume_mounts {
        name       = "cloudsql"
        mount_path = "/cloudsql"
      }
      env {
        name  = "DATABASE_URL"
        value = "jdbc:postgresql:///letsagri?cloudSqlInstance=${google_sql_database_instance.postgres.connection_name}&socketFactory=com.google.cloud.sql.postgres.SocketFactory"
      }
      env {
        name  = "DATABASE_USER"
        value = "letsagri"
      }
      env {
        name = "DATABASE_PASSWORD"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.app["letsagri-db-password"].secret_id
            version = "latest"
          }
        }
      }
      env {
        name = "LETSAGRI_JWT_SECRET"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.app["letsagri-jwt-secret"].secret_id
            version = "latest"
          }
        }
      }
      env {
        name  = "LETSAGRI_ADMIN_USERNAME"
        value = var.admin_username
      }
      env {
        name = "LETSAGRI_ADMIN_PASSWORD"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.app["letsagri-admin-password"].secret_id
            version = "latest"
          }
        }
      }
      env {
        name  = "CORS_ALLOWED_ORIGINS"
        value = var.cors_allowed_origins
      }
    }
  }
  depends_on = [google_secret_manager_secret_iam_member.backend_secret_access]
}

# Cloud Run v2 — Web App (Next.js 16 standalone)
resource "google_cloud_run_v2_service" "web" {
  name     = "letsagri-web-${var.environment}"
  location = var.region
  labels   = local.labels

  template {
    service_account = google_service_account.web.email
    scaling {
      min_instance_count = var.web_min_instances
      max_instance_count = var.web_max_instances
    }
    containers {
      image = var.web_image
      ports { container_port = 3000 }
      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
      }
      env {
        name  = "LETSAGRI_API_URL"
        value = "${google_cloud_run_v2_service.backend.uri}/api/v1"
      }
    }
  }
}

# Allow public unauthenticated traffic to Next.js web UI (auth enforced inside app & backend API)
resource "google_cloud_run_v2_service_iam_member" "web_public" {
  name     = google_cloud_run_v2_service.web.name
  location = var.region
  role     = "roles/run.invoker"
  member   = "allUsers"
}
