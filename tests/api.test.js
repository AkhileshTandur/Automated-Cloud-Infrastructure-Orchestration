import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../src/server.js";

test("serves health, metrics, frontend, and deployment API", async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const health = await getJson(`${baseUrl}/api/health`);
    assert.equal(health.status, "ok");

    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);
    assert.match(await home.text(), /Automated Cloud Infrastructure Orchestration/);

    const createResponse = await fetch(`${baseUrl}/api/deployments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clusterName: "gpu-training-prod",
        environment: "prod",
        region: "us-west-2",
        nodePools: [
          {
            name: "gpu-workers",
            instanceType: "p5.48xlarge",
            minSize: 2,
            maxSize: 8,
            containerDensityTarget: 28
          }
        ]
      })
    });

    assert.equal(createResponse.status, 201);
    const created = await createResponse.json();
    assert.equal(created.deployment.totals.gpuCapacity, 40);

    const deployments = await getJson(`${baseUrl}/api/deployments`);
    assert.equal(deployments.deployments.length, 1);

    const metrics = await getJson(`${baseUrl}/api/metrics`);
    assert.ok(metrics.gpuCapacity >= 212);
  } finally {
    server.close();
  }
});

async function getJson(url) {
  const response = await fetch(url);
  assert.equal(response.status, 200);
  return response.json();
}

