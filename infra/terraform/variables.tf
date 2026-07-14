variable "region" {
  description = "AWS region used for the AI compute cluster."
  type        = string
  default     = "us-west-2"
}

variable "cluster_name" {
  description = "EKS cluster name."
  type        = string
  default     = "ai-compute-prod"
}

variable "environment" {
  description = "Deployment environment."
  type        = string
  default     = "prod"
}

variable "vpc_id" {
  description = "Existing VPC ID."
  type        = string
}

variable "private_subnet_ids" {
  description = "Private subnet IDs for EKS node groups."
  type        = list(string)
}

variable "gpu_node_instance_types" {
  description = "Approved accelerator instance types."
  type        = list(string)
  default     = ["p5.48xlarge"]
}

variable "gpu_node_min_size" {
  type    = number
  default = 2
}

variable "gpu_node_max_size" {
  type    = number
  default = 8
}

variable "gpu_node_desired_size" {
  type    = number
  default = 5
}

