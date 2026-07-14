export const instanceCatalog = {
  "c7i.4xlarge": {
    vcpu: 16,
    memoryGb: 32,
    gpu: 0,
    hourlyUsd: 0.78,
    workload: "general-control-plane"
  },
  "g6.12xlarge": {
    vcpu: 48,
    memoryGb: 192,
    gpu: 4,
    hourlyUsd: 7.21,
    workload: "model-serving"
  },
  "p5.48xlarge": {
    vcpu: 192,
    memoryGb: 2048,
    gpu: 8,
    hourlyUsd: 98.32,
    workload: "frontier-training"
  },
  "trn2.48xlarge": {
    vcpu: 192,
    memoryGb: 2048,
    gpu: 16,
    hourlyUsd: 63.12,
    workload: "accelerator-training"
  }
};

export const baselineClusters = [
  {
    id: "clu-prod-a100",
    name: "ai-training-prod",
    environment: "prod",
    region: "us-west-2",
    status: "healthy",
    desiredNodes: 18,
    readyNodes: 18,
    gpuCapacity: 144,
    utilization: 0.81,
    densityGainPct: 25,
    monthlyCostUsd: 1274180
  },
  {
    id: "clu-staging-infer",
    name: "inference-staging",
    environment: "staging",
    region: "us-east-1",
    status: "scaling",
    desiredNodes: 9,
    readyNodes: 7,
    gpuCapacity: 28,
    utilization: 0.63,
    densityGainPct: 18,
    monthlyCostUsd: 46271
  }
];

