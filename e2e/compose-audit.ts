import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const project = "campushub-audit-" + randomBytes(6).toString("hex");
const env = {
  ...process.env,
  JWT_SECRET: randomBytes(32).toString("hex"),
  COMPOSE_TEST_URL: "http://127.0.0.1:13000",
  E2E_API_BASE_URL: "http://127.0.0.1:13000",
};

function compose(...args: string[]): void {
  execFileSync(
    "docker",
    [
      "compose",
      "-p",
      project,
      "-f",
      "docker-compose.yml",
      "-f",
      "compose.audit.yml",
      ...args,
    ],
    { env, stdio: "inherit" },
  );
}

compose("config", "--quiet");
if (!process.argv.includes("--config-only")) {
  execFileSync("docker", ["version", "--format", "{{.Server.Version}}"], {
    stdio: "inherit",
  });
  try {
    compose("up", "--build", "--detach", "--wait", "--wait-timeout", "180");
    compose("ps");
    compose("exec", "-T", "backend", "node", "dist/scripts/seed.js");
    execFileSync(
      process.execPath,
      ["node_modules/@playwright/test/cli.js", "test", "--project=chromium"],
      { env, stdio: "inherit" },
    );
  } finally {
    // Only this run's generated project and temporary database are removed.
    compose("down", "--volumes");
  }
}
