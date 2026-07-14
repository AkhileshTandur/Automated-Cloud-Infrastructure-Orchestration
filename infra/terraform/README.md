# Terraform

This directory models the production EKS control plane and GPU managed node group used by the orchestration workflow.

Required real-world inputs:

- `vpc_id`
- `private_subnet_ids`
- AWS credentials supplied by Jenkins or a deployment role

The local application does not execute Terraform automatically. CI owns `terraform init`, `terraform validate`, `terraform plan`, and gated apply.

