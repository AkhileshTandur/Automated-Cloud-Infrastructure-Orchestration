import test from "node:test";
import assert from "node:assert/strict";
import { buildDeploymentPlan, validateDeploymentRequest, progressDeployment } from "../src/orchestrator/engine.js";

const validRequest = {
  clusterName: "gpu-training-prod",
  environment: "prod",
  region: "us-west-2",
  nodePools: [
    {
      name: "gpu-workers",
      instanceType: "p5.48xlarge",
      minSize: 2,
      maxSize: 8,
      gpuPerNode: 8,
      containerDensityTarget: 28
    }
  ],
  enableJenkinsQualityGate: true
};

test("validates deployment policy input", () => {
  assert.deepEqual(validateDeploymentRequest(validRequest), []);

  const errors = validateDeploymentRequest({
    clusterName: "Bad Name",
    environment: "qa",
    region: "moon-1",
    nodePools: []
  });

  assert.equal(errors.length, 4);
});

test("builds cost, GPU, and density plan", () => {
  const plan = buildDeploymentPlan(validRequest, new Date("2026-01-01T00:00:00.000Z"));

  assert.equal(plan.clusterName, "gpu-training-prod");
  assert.equal(plan.status, "queued");
  assert.equal(plan.totals.desiredNodes, 5);
  assert.equal(plan.totals.gpuCapacity, 40);
  assert.equal(plan.totals.averageDensityGainPct, 27);
  assert.equal(plan.stages.find((stage) => stage.name === "provision").status, "running");
});

test("progresses deployment stages until deployed", () => {
  let plan = buildDeploymentPlan(validRequest);

  for (let i = 0; i < 4; i += 1) {
    plan = progressDeployment(plan);
  }

  assert.equal(plan.status, "deployed");
  assert.ok(plan.stages.every((stage) => ["completed", "skipped"].includes(stage.status)));
});

