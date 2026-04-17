import { existsSync, readdirSync } from "node:fs";
import { execSync } from "node:child_process";

function listChangedFiles() {
  try {
    const output = execSync("git diff --name-only", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    return output ? output.split(/\r?\n/) : [];
  } catch {
    return [];
  }
}

const changedFiles = listChangedFiles();
const reminders = [];

if (changedFiles.includes("prisma/schema.prisma")) {
  const changedMigrationFiles = changedFiles.filter((file) =>
    file.startsWith("prisma/migrations/"),
  );
  const migrationDirs = existsSync("prisma/migrations")
    ? readdirSync("prisma/migrations", { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
    : [];

  if (migrationDirs.length === 0 || changedMigrationFiles.length === 0) {
    reminders.push(
      "Schema changed but no matching Prisma migration change is in the current diff. Add or update a migration before finishing the task.",
    );
  }
}

const touchedApiFiles = changedFiles.filter(
  (file) =>
    file.startsWith("apps/backend/src/") &&
    (file.endsWith(".controller.ts") || file.endsWith(".service.ts")),
);

if (touchedApiFiles.length > 0) {
  reminders.push(
    "Backend API files changed. Verify Swagger, frontend API client, metrics, and README walkthrough still match the current behaviour.",
  );
}

if (reminders.length > 0) {
  console.log(
    `[signal-lab hooks] ${reminders.join(" ")}`,
  );
}
