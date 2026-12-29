terraform {
  required_version = ">= 1.5.0"
}

variable "environment" {
  type    = string
  default = "production"
}

variable "database_url" {
  type      = string
  sensitive = true
}

variable "hmac_secret_key" {
  type      = string
  sensitive = true
}

# Declarative service specification for the hardened non-root IRONCLAD Policy Engine
locals {
  service_config = {
    service_name = "ironclad-policy-engine-${var.environment}"
    container    = "ironclad-policy-engine:latest"
    runtime_user = "appuser"
    port         = 8000
    health_path  = "/health"
    env_vars = {
      DATABASE_URL    = var.database_url
      HMAC_SECRET_KEY = var.hmac_secret_key
    }
  }
}

output "deployed_service_spec" {
  value       = local.service_config.service_name
  description = "Provisioned Zero-Trust Policy Firewall target"
}