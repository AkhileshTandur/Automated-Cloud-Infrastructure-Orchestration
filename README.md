# Automated Cloud Infrastructure Orchestration

Production-style DevOps project for orchestrating high-performance AI compute clusters with a runnable API, operational dashboard, deployment simulation engine, infrastructure templates, Kubernetes manifests, and Jenkins CI/CD pipeline.

## What This Builds

- Automated cluster deployment engine with Terraform/Kubernetes workflow modeling.
- REST API for cluster plans, deployments, metrics, and events.
- Frontend operations dashboard served by the backend.
- Resource optimization logic that tracks compute density and estimated cost.
- Docker, Kubernetes, Terraform, and Jenkins assets for company-style delivery.
- Built-in tests and validators that run without external services.

## Quick Start

```powershell
npm install
npm run check
npm start
```

Open `http://localhost:8080`.

## API

- `GET /api/health`
- `GET /api/clusters`
- `POST /api/deployments`
- `GET /api/deployments`
- `GET /api/metrics`
- `GET /api/events`

Example deployment request:

```json
{
  "clusterName": "gpu-training-prod",
  "environment": "prod",
  "region": "us-west-2",
  "nodePools": [
    {
      "name": "gpu-workers",
      "instanceType": "p5.48xlarge",
      "minSize": 2,
      "maxSize": 8,
      "gpuPerNode": 8,
      "containerDensityTarget": 28
    }
  ],
  "enableJenkinsQualityGate": true
}
```

## Repository Layout

```text
src/                 API, orchestration engine, static frontend
tests/               Node test suite
scripts/             Local validators and quality checks
infra/terraform/     AWS EKS-style Terraform module templates
k8s/                 Kubernetes manifests
ci/Jenkinsfile       Jenkins quality, build, and deployment pipeline
docs/                Architecture and runbook documentation
```

## Notes

The local application simulates provider actions by default so it can run safely without AWS credentials or a Kubernetes cluster. The included infrastructure assets are structured for real delivery and can be wired to actual cloud credentials in CI.
