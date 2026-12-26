#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  computeProjectsHash,
  fetchGitHubRepos,
  normalizeGitHubRepos,
} from "./github-projects.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const projectsPath = path.join(rootDir, "shared", "data", "projects.json");
const hashPath = path.join(rootDir, "public", "projects-hash.txt");

for (const envFile of [".env.local", ".env"]) {
  const envPath = path.join(rootDir, envFile);
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
    try { process.loadEnvFile(envPath); } catch {}
  }
}

const githubToken = process.env.NUXT_GITHUB_TOKEN || process.env.GITHUB_TOKEN || "";
const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || "https://samith.dev";

if (!githubToken.trim()) {
  const where = process.env.VERCEL === "1" ? " in Vercel Environment Variables" : "";
  console.warn(`[sync-projects] NUXT_GITHUB_TOKEN is unset${where}; syncing public repos only.`);
}

async function syncProjects() {
  try {
    const result = await fetchGitHubRepos({
      token: githubToken,
      userAgent: "samithseu-portfolio-sync",
      timeoutMs: 10000,
      maxPages: 5,
    });
    if (result.status !== 200 || !result.repos) {
      throw new Error(result.error || `GitHub API returned status ${result.status}`);
    }
    const projects = normalizeGitHubRepos(result.repos, siteUrl);
    if (projects.length === 0) {
      console.warn("[sync-projects] 0 matching projects returned; keeping existing snapshot.");
    } else {
      fs.mkdirSync(path.dirname(projectsPath), { recursive: true });
      fs.writeFileSync(projectsPath, JSON.stringify(projects, null, 2) + "\n", "utf8");
      console.log(`[sync-projects] Synced ${projects.length} projects (${result.authMode}).`);
    }
  } catch (err) {
    console.warn(`[sync-projects] Sync failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  let finalProjects = [];
  if (fs.existsSync(projectsPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(projectsPath, "utf8"));
      if (Array.isArray(parsed)) finalProjects = parsed;
    } catch {}
  }
  const hash = computeProjectsHash(finalProjects);
  fs.mkdirSync(path.dirname(hashPath), { recursive: true });
  fs.writeFileSync(hashPath, `${hash}\n`, "utf8");
  console.log(`[sync-projects] Wrote projects-hash.txt (${hash.slice(0, 12)}).`);
}

syncProjects()
  .catch((err) => console.error("[sync-projects] Unexpected error:", err))
  .finally(() => process.exit(0));
