import { defineRailway, project, service, volume } from "railway/iac";

export default defineRailway(() => {
  // Keep the volume and mount stable: this is the shared SQLite database.
  const helloworldRailwayVolume = volume("helloworld-railway-volume", {
    alerts: { usage: { "100": {}, "80": {}, "95": {} } },
    allowOnlineResize: true,
    region: "iad",
    sizeMB: 500,
  });
  const helloworldRailway = service("helloworld-railway", {
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    deploy: {
      healthcheckPath: "/api/counter",
      healthcheckTimeout: 30,
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 3,
    },
    // SQLite is local to this one replica; do not scale horizontally.
    replicas: { iad: 1 },
    volumeMounts: { "/data": helloworldRailwayVolume },
  });

  return project("helloworld-railway-test", {
    variables: { managed: false },
    resources: [helloworldRailway, helloworldRailwayVolume],
  });
});
