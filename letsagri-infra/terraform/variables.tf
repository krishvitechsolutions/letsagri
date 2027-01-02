variable "project_id" {
  type        = string
  description = "GCP Project ID for the target environment"
}

variable "region" {
  type        = string
  default     = "asia-south1"
  description = "Primary GCP region (Mumbai) for India-wide workloads"
}

variable "environment" {
  type        = string
  description = "Environment label: dev, staging, or prod"
  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "environment must be one of: dev, staging, prod."
  }
}

variable "db_tier" {
  type        = string
  default     = "db-f1-micro"
  description = "Cloud SQL machine tier (use db-custom-2-7680 for prod)"
}

variable "enable_db_ha" {
  type        = bool
  default     = false
  description = "Enable REGIONAL HA on Cloud SQL (recommended true for prod)"
}

variable "backup_retention_days" {
  type        = number
  default     = 7
  description = "Automated daily Cloud SQL backup retention days"
}

variable "enable_pitr" {
  type        = bool
  default     = false
  description = "Enable point-in-time recovery (recommended true for prod)"
}

variable "db_deletion_protection" {
  type        = bool
  default     = false
  description = "Prevent accidental Cloud SQL instance deletion (true for prod)"
}

variable "backend_min_instances" {
  type    = number
  default = 0
}

variable "backend_max_instances" {
  type    = number
  default = 1
}

variable "web_min_instances" {
  type    = number
  default = 0
}

variable "web_max_instances" {
  type    = number
  default = 1
}

variable "cors_allowed_origins" {
  type        = string
  description = "Comma-separated allowed web origins for backend CORS"
}

variable "backend_image" {
  type        = string
  description = "Container image URI in Artifact Registry for letsagri-backend"
}

variable "web_image" {
  type        = string
  description = "Container image URI in Artifact Registry for letsagri-web"
}

variable "admin_username" {
  type    = string
  default = "admin@letsagri.com"
}
