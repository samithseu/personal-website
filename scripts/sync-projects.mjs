#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  GITHUB_REPOS_URL,
  getGitHubHeaders,
  normalizeGitHubRepos,
} from "../shared/utils/github-projects.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const outputPath = path.join(rootDir, "server", "assets", "projects.json");

// Load .env or .env.local if available in environment
for (const envFile of [".env.local", ".env"]) {
  const envPath = path.join(rootDir, envFile);
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
    try {
      process.loadEnvFile(envPath);
    } catch {
      // Ignore env parsing errors
    }
  }
}

const githubToken =
  process.env.NUXT_GITHUB_TOKEN || process.env.GITHUB_TOKEN || "";
const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || "https://samith.dev";

if (!githubToken) {
  console.warn(
    "[sync-projects] NUXT_GITHUB_TOKEN is unset; using unauthenticated GitHub API quota (60 req/hr).",
  );
}

const headers = getGitHubHeaders(githubToken, "samithseu-portfolio-sync");

async function syncProjects() {
  console.log("[sync-projects] Starting GitHub repository sync...");

  try {
    const response = await fetch(GITHUB_REPOS_URL, {
      headers,
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(
        `GitHub API returned status ${response.status} (${response.statusText})`,
      );
    }

    const repos = await response.json();
    if (!Array.isArray(repos)) {
      throw new Error("GitHub API did not return an array of repositories");
    }

    const projects = normalizeGitHubRepos(repos, siteUrl);

    if (projects.length === 0) {
      console.warn(
        "[sync-projects] GitHub returned 0 matching portfolio projects. Retaining current snapshot if present.",
      );
      return;
    }

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(
      outputPath,
      JSON.stringify(projects, null, 2) + "\n",
      "utf8",
    );
    console.log(
      `[sync-projects] Successfully synced ${projects.length} projects to ${path.relative(rootDir, outputPath)}`,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[sync-projects] Sync skipped or failed: ${message}`);
    if (fs.existsSync(outputPath)) {
      try {
        const existing = JSON.parse(fs.readFileSync(outputPath, "utf8"));
        console.log(
          `[sync-projects] Using existing snapshot with ${existing.length} projects.`,
        );
      } catch {
        // Ignore snapshot read errors
      }
    } else {
      console.warn(
        `[sync-projects] No snapshot file found at ${path.relative(rootDir, outputPath)}`,
      );
    }
  }
}

syncProjects()
  .catch((err) => {
    console.error("[sync-projects] Unexpected error:", err);
  })
  .finally(() => {
    // Always exit 0 so build pipeline continues reliably
    process.exit(0);
  });
