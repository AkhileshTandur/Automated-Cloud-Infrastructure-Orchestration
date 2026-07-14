import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { createStore } from "./store.js";
import { validateDeploymentRequest } from "./orchestrator/engine.js";

const rootDir = fileURLToPath(new URL("..", import.meta.url));
const publicDir = join(rootDir, "src", "web");
const store = createStore();

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

      if (url.pathname === "/api/health" && req.method === "GET") {
        return sendJson(res, 200, {
          status: "ok",
          service: "cloud-orchestrator",
          mode: config.orchestratorMode,
          timestamp: new Date().toISOString()
        });
      }

      if (url.pathname === "/api/clusters" && req.method === "GET") {
        return sendJson(res, 200, { clusters: store.listClusters() });
      }

      if (url.pathname === "/api/deployments" && req.method === "GET") {
        store.advanceDeployments();
        return sendJson(res, 200, { deployments: store.listDeployments() });
      }

      if (url.pathname === "/api/deployments" && req.method === "POST") {
        const body = await readBody(req);
        const errors = validateDeploymentRequest(body);
        if (errors.length > 0) {
          return sendJson(res, 422, { errors });
        }
        return sendJson(res, 201, { deployment: store.createDeployment(body) });
      }

      if (url.pathname === "/api/metrics" && req.method === "GET") {
        return sendJson(res, 200, store.metrics());
      }

      if (url.pathname === "/api/events" && req.method === "GET") {
        return sendJson(res, 200, { events: store.listEvents() });
      }

      if (url.pathname.startsWith("/api/")) {
        return sendJson(res, 404, { error: "API route not found" });
      }

      return serveStatic(url.pathname, res);
    } catch (error) {
      return sendJson(res, 500, { error: "internal_server_error", detail: error.message });
    }
  });
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  if (chunks.length === 0) {
    return {};
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function serveStatic(pathname, res) {
  const requested = pathname === "/" ? "/index.html" : pathname;
  const safePath = normalize(requested).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(publicDir, safePath);

  if (!filePath.startsWith(publicDir)) {
    return sendJson(res, 403, { error: "forbidden" });
  }

  try {
    const data = await readFile(filePath);
    res.writeHead(200, {
      "Content-Type": contentType(extname(filePath)),
      "Cache-Control": "no-store"
    });
    res.end(data);
  } catch {
    const data = await readFile(join(publicDir, "index.html"));
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(data);
  }
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function contentType(extension) {
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8"
  }[extension] || "application/octet-stream";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createServer().listen(config.port, () => {
    console.log(`Cloud orchestration platform running on http://localhost:${config.port}`);
  });
}

