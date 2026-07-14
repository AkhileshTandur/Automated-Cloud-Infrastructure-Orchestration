export const config = {
  port: Number(process.env.PORT || 8080),
  environment: process.env.NODE_ENV || "development",
  orchestratorMode: process.env.ORCHESTRATOR_MODE || "simulation",
  defaultRegion: process.env.DEFAULT_REGION || "us-west-2",
  sloTarget: Number(process.env.SLO_TARGET || 99.9)
};

