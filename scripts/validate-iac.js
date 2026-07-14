import { access, readFile } from "node:fs/promises";

const requiredFiles = [
  "Dockerfile",
  "ci/Jenkinsfile",
  "infra/terraform/main.tf",
  "infra/terraform/variables.tf",
  "infra/terraform/outputs.tf",
  "k8s/namespace.yaml",
  "k8s/deployment.yaml",
  "k8s/service.yaml",
  "k8s/hpa.yaml"
];

const requiredContent = {
  "ci/Jenkinsfile": ["Quality Gate", "Terraform Plan", "Kubernetes Deploy"],
  "infra/terraform/main.tf": ["aws_eks_cluster", "aws_eks_node_group"],
  "k8s/deployment.yaml": ["readinessProbe", "livenessProbe", "resources:"],
  "Dockerfile": ["HEALTHCHECK", "node:24-alpine"]
};

const failures = [];

for (const file of requiredFiles) {
  try {
    await access(file);
  } catch {
    failures.push(`${file}: missing`);
  }
}

for (const [file, snippets] of Object.entries(requiredContent)) {
  try {
    const text = await readFile(file, "utf8");
    for (const snippet of snippets) {
      if (!text.includes(snippet)) {
        failures.push(`${file}: missing ${snippet}`);
      }
    }
  } catch {
    failures.push(`${file}: unreadable`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.info("iac validation passed");
