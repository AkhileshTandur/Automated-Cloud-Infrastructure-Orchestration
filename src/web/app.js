const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

const number = new Intl.NumberFormat("en-US");

document.getElementById("refreshButton").addEventListener("click", loadDashboard);
document.getElementById("deploymentForm").addEventListener("submit", submitDeployment);

await loadDashboard();
setInterval(loadDashboard, 8000);

async function loadDashboard() {
  const [metrics, clusters, deployments, events] = await Promise.all([
    api("/api/metrics"),
    api("/api/clusters"),
    api("/api/deployments"),
    api("/api/events")
  ]);

  document.getElementById("gpuCapacity").textContent = number.format(metrics.gpuCapacity);
  document.getElementById("densityGain").textContent = `${metrics.densityGainPct}%`;
  document.getElementById("monthlyCost").textContent = currency.format(metrics.monthlyCostUsd);
  document.getElementById("errorBudget").textContent = `${metrics.errorBudgetRemainingPct}%`;

  renderClusters(clusters.clusters);
  renderDeployments(deployments.deployments);
  renderEvents(events.events);
}

async function submitDeployment(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = {
    clusterName: String(form.get("clusterName")),
    environment: String(form.get("environment")),
    region: String(form.get("region")),
    nodePools: [
      {
        name: "gpu-workers",
        instanceType: String(form.get("instanceType")),
        minSize: Number(form.get("minSize")),
        maxSize: Number(form.get("maxSize")),
        containerDensityTarget: Number(form.get("containerDensityTarget"))
      }
    ],
    enableJenkinsQualityGate: form.has("enableJenkinsQualityGate")
  };

  const message = document.getElementById("formMessage");
  try {
    await api("/api/deployments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    message.textContent = "Deployment accepted and queued.";
    message.className = "message status-completed";
    await loadDashboard();
  } catch (error) {
    message.textContent = error.message;
    message.className = "message status-running";
  }
}

function renderClusters(clusters) {
  document.getElementById("clusterList").innerHTML = clusters.map((cluster) => `
    <article class="item">
      <div class="item-head">
        <strong>${escapeHtml(cluster.name)}</strong>
        <span class="badge">${escapeHtml(cluster.status)}</span>
      </div>
      <p>${cluster.environment} / ${cluster.region}</p>
      <p>${cluster.readyNodes}/${cluster.desiredNodes} nodes ready, ${number.format(cluster.gpuCapacity)} GPUs</p>
      <p>${Math.round(cluster.utilization * 100)}% utilized, ${cluster.densityGainPct}% density gain</p>
    </article>
  `).join("");
}

function renderDeployments(deployments) {
  const target = document.getElementById("deploymentList");
  if (deployments.length === 0) {
    target.innerHTML = `<article class="item"><p>No active deployments. Create one from the deployment form.</p></article>`;
    return;
  }

  target.innerHTML = deployments.map((deployment) => `
    <article class="item">
      <div class="item-head">
        <strong>${escapeHtml(deployment.clusterName)}</strong>
        <span class="badge status-${deployment.status}">${escapeHtml(deployment.status)}</span>
      </div>
      <p>${deployment.environment} / ${deployment.region} / ${deployment.totals.desiredNodes} nodes / ${deployment.totals.gpuCapacity} GPUs</p>
      <p>${currency.format(deployment.totals.monthlyCostUsd)} monthly estimate, ${deployment.totals.averageDensityGainPct}% density gain</p>
      ${deployment.stages.map((stage) => `
        <div class="stage-row">
          <strong>${escapeHtml(stage.name)}</strong>
          <span>${escapeHtml(stage.description)}</span>
          <span class="status-${stage.status}">${escapeHtml(stage.status)}</span>
        </div>
      `).join("")}
    </article>
  `).join("");
}

function renderEvents(events) {
  document.getElementById("eventList").innerHTML = events.map((event) => `
    <article class="item">
      <small>${new Date(event.timestamp).toLocaleTimeString()}</small>
      <strong class="severity-${event.severity}">${escapeHtml(event.source)}</strong>
      <span>${escapeHtml(event.message)}</span>
    </article>
  `).join("");
}

async function api(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.errors ? data.errors.join("; ") : data.error || "request failed");
  }
  return data;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
