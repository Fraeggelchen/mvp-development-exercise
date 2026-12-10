import { copyFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

// Applet requires its entry point inside the deployment project. Reuse the
// complete bundle produced by build:learning rather than copying product code.
const cwd = resolve("deployments/learning");
await mkdir(resolve(cwd, "generated"), { recursive: true });
await copyFile("generated/worker-check.js", resolve(cwd, "generated/worker.js"));
const result = spawnSync("applet", ["deploy"], {
  cwd,
  // The CLI otherwise prefers npm's INIT_CWD over the process working directory.
  env: { ...process.env, APPLET_INIT_CWD: cwd },
  stdio: "inherit",
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
