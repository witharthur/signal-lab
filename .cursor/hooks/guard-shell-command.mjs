import { readFileSync } from "node:fs";

const stdin = readStdin();
const payload = parsePayload(stdin);
const command = extractCommand(payload, stdin);

const blockedPatterns = [
  /git\s+reset\s+--hard/i,
  /git\s+checkout\s+--\s+/i,
  /rm\s+-rf\s+\/($|\s)/i,
];

const discouragedPatterns = [
  /\bpnpm\b/i,
  /\byarn\b/i,
  /\bbun\b/i,
];

if (blockedPatterns.some((pattern) => pattern.test(command))) {
  console.error(
    "[signal-lab hooks] Blocked a destructive shell command. Use safe, repo-scoped alternatives instead.",
  );
  process.exit(2);
}

if (discouragedPatterns.some((pattern) => pattern.test(command))) {
  console.error(
    "[signal-lab hooks] Signal Lab is standardized on npm workspaces. Use npm-based commands instead of pnpm/yarn/bun.",
  );
  process.exit(2);
}

if (/\.env(\s|$)/i.test(command) && !/\.env\.example/i.test(command)) {
  console.log(
    "[signal-lab hooks] Double-check that you are not reading or writing real secrets. Prefer .env.example and docker-compose defaults.",
  );
}

function readStdin() {
  try {
    return readFileSync(0, "utf8").trim();
  } catch {
    return "";
  }
}

function parsePayload(raw) {
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function extractCommand(payload, fallback) {
  if (!payload) {
    return fallback ?? "";
  }

  return (
    payload.command ??
    payload.shellCommand?.command ??
    payload.tool?.command ??
    fallback ??
    ""
  );
}
