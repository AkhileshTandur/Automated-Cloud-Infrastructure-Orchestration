# Runbook

## Local Health Check

```powershell
npm run check
npm start
```

Open `http://localhost:8080` and verify:

- Metrics render.
- Cluster list renders.
- Creating a deployment returns "Deployment accepted and queued."
- Deployment stages progress on refresh.

## Incident Checks

1. Confirm `/api/health` returns `status: ok`.
2. Check pod restarts with `kubectl -n cloud-orchestration get pods`.
3. Check rollout state with `kubectl -n cloud-orchestration rollout status deployment/cloud-orchestrator`.
4. Review recent events from `/api/events`.
5. If Terraform failed, inspect the archived Jenkins `tfplan` and provider errors.

## Rollback

Use Kubernetes deployment history:

```bash
kubectl -n cloud-orchestration rollout undo deployment/cloud-orchestrator
```

Terraform rollback should be handled by applying the last known-good module inputs through Jenkins.

