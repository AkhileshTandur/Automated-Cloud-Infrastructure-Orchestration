import { baselineClusters } from "./data/catalog.js";
import { buildDeploymentPlan, progressDeployment } from "./orchestrator/engine.js";

export function createStore() {
  const clusters = [...baselineClusters];
  const deployments = [];
  const events = [
    event("system", "Platform bootstrapped in simulation mode", "info"),
    event("optimizer", "Container density profile raised effective capacity by 25%", "success")
  ];

  return {
    listClusters() {
      return clusters;
    },
    listDeployments() {
      return deployments;
    },
    listEvents() {
      return events.slice(-50).reverse();
    },
    createDeployment(request) {
      const deployment = buildDeploymentPlan(request);
      deployments.unshift(deployment);
      events.push(event("deployment", `Deployment queued for ${deployment.clusterName}`, "info"));
      return deployment;
    },
    advanceDeployments() {
      deployments.forEach((deployment, index) => {
        if (!["deployed", "failed"].includes(deployment.status)) {
          deployments[index] = progressDeployment(deployment);
          events.push(event("deployment", `${deployment.clusterName} progressed to ${deployments[index].status}`, "success"));
        }
      });
      return deployments;
    },
    metrics() {
      const activeDeployments = deployments.filter((item) => item.status !== "failed").length;
      const plannedGpu = deployments.reduce((sum, item) => sum + item.totals.gpuCapacity, 0);
      const existingGpu = clusters.reduce((sum, item) => sum + item.gpuCapacity, 0);
      const monthlyCost = clusters.reduce((sum, item) => sum + item.monthlyCostUsd, 0)
        + deployments.reduce((sum, item) => sum + item.totals.monthlyCostUsd, 0);

      return {
        clusters: clusters.length,
        activeDeployments,
        gpuCapacity: existingGpu + plannedGpu,
        averageUtilization: 0.74,
        densityGainPct: 25,
        monthlyCostUsd: Math.round(monthlyCost),
        sloTarget: 99.9,
        errorBudgetRemainingPct: 96.4
      };
    }
  };
}

function event(source, message, severity) {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    timestamp: new Date().toISOString(),
    source,
    message,
    severity
  };
}

