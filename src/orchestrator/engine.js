import { randomUUID } from "node:crypto";
import { instanceCatalog } from "../data/catalog.js";

const VALID_ENVIRONMENTS = new Set(["dev", "staging", "prod"]);
const VALID_REGIONS = new Set(["us-west-2", "us-east-1", "eu-west-1", "ap-south-1"]);

export function validateDeploymentRequest(input) {
  const errors = [];

  if (!input || typeof input !== "object") {
    return ["request body must be an object"];
  }

  if (!input.clusterName || !/^[a-z0-9][a-z0-9-]{2,38}$/.test(input.clusterName)) {
    errors.push("clusterName must be 3-39 lowercase characters, numbers, or hyphens");
  }

  if (!VALID_ENVIRONMENTS.has(input.environment)) {
    errors.push("environment must be one of dev, staging, prod");
  }

  if (!VALID_REGIONS.has(input.region)) {
    errors.push("region is not supported by the deployment policy");
  }

  if (!Array.isArray(input.nodePools) || input.nodePools.length === 0) {
    errors.push("at least one node pool is required");
  } else {
    input.nodePools.forEach((pool, index) => {
      if (!pool.name || !/^[a-z0-9][a-z0-9-]{1,30}$/.test(pool.name)) {
        errors.push(`nodePools[${index}].name is invalid`);
      }
      if (!instanceCatalog[pool.instanceType]) {
        errors.push(`nodePools[${index}].instanceType is not in the approved catalog`);
      }
      if (!Number.isInteger(pool.minSize) || pool.minSize < 1) {
        errors.push(`nodePools[${index}].minSize must be a positive integer`);
      }
      if (!Number.isInteger(pool.maxSize) || pool.maxSize < pool.minSize) {
        errors.push(`nodePools[${index}].maxSize must be greater than or equal to minSize`);
      }
      if (!Number.isInteger(pool.containerDensityTarget) || pool.containerDensityTarget < 4) {
        errors.push(`nodePools[${index}].containerDensityTarget must be at least 4`);
      }
    });
  }

  return errors;
}

export function buildDeploymentPlan(input, now = new Date()) {
  const nodePools = input.nodePools.map((pool) => {
    const instance = instanceCatalog[pool.instanceType];
    const desiredSize = Math.max(pool.minSize, Math.ceil((pool.minSize + pool.maxSize) / 2));
    const gpuPerNode = Number(pool.gpuPerNode ?? instance.gpu);
    const hourlyCost = desiredSize * instance.hourlyUsd;
    const baselineDensity = Math.max(1, Math.floor(pool.containerDensityTarget * 0.8));
    const densityGainPct = Math.round(((pool.containerDensityTarget - baselineDensity) / baselineDensity) * 100);

    return {
      ...pool,
      desiredSize,
      gpuPerNode,
      totalGpu: desiredSize * gpuPerNode,
      hourlyCostUsd: roundMoney(hourlyCost),
      monthlyCostUsd: roundMoney(hourlyCost * 730),
      densityGainPct,
      qosClass: pool.containerDensityTarget > 24 ? "burstable-gpu" : "guaranteed"
    };
  });

  const totalHourlyCost = nodePools.reduce((sum, pool) => sum + pool.hourlyCostUsd, 0);
  const totalGpu = nodePools.reduce((sum, pool) => sum + pool.totalGpu, 0);
  const totalNodes = nodePools.reduce((sum, pool) => sum + pool.desiredSize, 0);
  const averageDensityGain = Math.round(
    nodePools.reduce((sum, pool) => sum + pool.densityGainPct, 0) / nodePools.length
  );

  return {
    id: `dep-${randomUUID()}`,
    clusterName: input.clusterName,
    environment: input.environment,
    region: input.region,
    status: "queued",
    createdAt: now.toISOString(),
    qualityGate: input.enableJenkinsQualityGate !== false ? "required" : "skipped",
    nodePools,
    totals: {
      desiredNodes: totalNodes,
      gpuCapacity: totalGpu,
      hourlyCostUsd: roundMoney(totalHourlyCost),
      monthlyCostUsd: roundMoney(totalHourlyCost * 730),
      averageDensityGainPct: averageDensityGain
    },
    stages: [
      stage("validate", "Validate request, policy, and quota", "completed"),
      stage("terraform-plan", "Generate Terraform execution plan", "completed"),
      stage("quality-gate", "Run Jenkins quality and performance checks", input.enableJenkinsQualityGate === false ? "skipped" : "completed"),
      stage("provision", "Provision EKS control plane and managed node groups", "running"),
      stage("deploy-addons", "Install cluster autoscaler, metrics, and workload namespaces", "pending"),
      stage("verify", "Run health, capacity, and density checks", "pending")
    ],
    controls: {
      rollbackEnabled: true,
      maxUnavailableNodes: Math.max(1, Math.floor(totalNodes * 0.1)),
      policyPack: "ai-compute-production-v1",
      secretSource: "external-secrets"
    }
  };
}

export function progressDeployment(plan) {
  const stages = plan.stages.map((stageInfo) => ({ ...stageInfo }));
  const runningIndex = stages.findIndex((item) => item.status === "running");

  if (runningIndex >= 0) {
    stages[runningIndex].status = "completed";
    if (stages[runningIndex + 1]) {
      stages[runningIndex + 1].status = "running";
    }
  }

  const status = stages.every((item) => ["completed", "skipped"].includes(item.status))
    ? "deployed"
    : "running";

  return {
    ...plan,
    status,
    stages,
    updatedAt: new Date().toISOString()
  };
}

function stage(name, description, status) {
  return { name, description, status };
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

