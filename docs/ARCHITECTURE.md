# Architecture

The project is organized as a company-style cloud orchestration platform.

## Runtime

- `src/server.js` serves the REST API and frontend.
- `src/orchestrator/engine.js` validates policy and builds deployment plans.
- `src/store.js` keeps local simulation state for clusters, deployments, metrics, and events.
- `src/web` is a static operations dashboard.

## Delivery

- Jenkins runs quality checks, tests, IaC validation, image build, Terraform plan, Kubernetes deploy, and rollout verification.
- Terraform owns the EKS control plane and GPU node groups.
- Kubernetes manifests deploy the orchestrator with probes, resource controls, HPA, and a restricted container security context.

## Production Integration Points

- Replace simulation mode with provider execution that invokes Terraform through a controlled job runner.
- Store deployments and events in PostgreSQL or DynamoDB.
- Publish metrics to Prometheus and traces to OpenTelemetry.
- Move secrets to External Secrets Operator backed by AWS Secrets Manager.

