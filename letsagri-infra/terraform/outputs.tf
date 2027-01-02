output "artifact_registry_repo" {
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.containers.repository_id}"
  description = "Push backend/web images here before deploying"
}

output "cloud_sql_connection_name" {
  value       = google_sql_database_instance.postgres.connection_name
  description = "Cloud SQL Unix socket connection name"
}

output "backend_service_url" {
  value       = google_cloud_run_v2_service.backend.uri
  description = "Live Cloud Run URL for letsagri-backend"
}

output "web_service_url" {
  value       = google_cloud_run_v2_service.web.uri
  description = "Live Cloud Run URL for letsagri-web"
}

output "private_media_bucket" {
  value = google_storage_bucket.private_media.name
}

output "public_assets_bucket" {
  value = google_storage_bucket.public_cms_assets.name
}
