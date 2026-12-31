terraform {
  required_version = ">= 1.9.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
  }
}

variable "project_id" {
  type        = string
  description = "GCP Project ID for the target environment"
}

variable "region" {
  type        = string
  default     = "asia-south1"
  description = "Primary GCP region for India-wide workloads"
}

variable "environment" {
  type        = string
  description = "Environment label: dev, staging, or prod"
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# Private bucket for crop-scan photos, business verification docs, and user uploads
resource "google_storage_bucket" "private_media" {
  name                        = "${var.project_id}-letsagri-private-media"
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"

  versioning {
    enabled = true
  }

  lifecycle_rule {
    action { type = "Delete" }
    condition { age = 365 }
  }
}

# Public CMS assets bucket (approved brand images, banners, public article media only)
resource "google_storage_bucket" "public_cms_assets" {
  name                        = "${var.project_id}-letsagri-public-assets"
  location                    = var.region
  uniform_bucket_level_access = true
}

# Pub/Sub topic for async AI crop-scan processing (Phase 6)
resource "google_pubsub_topic" "crop_scan_jobs" {
  name = "letsagri-${var.environment}-crop-scan-jobs"
}
