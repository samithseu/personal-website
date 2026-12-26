#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  computeProjectsHash,
  fetchGitHubRepos,
  normalizeGitHubRepos,
} from "./github-projects.mjs";

const VERCEL_HOOK_RE =
  /^https:\/\/api\.vercel\.com\/v1\/integrations\/deploy\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/;
const HASH_RE = /^[0-9a-f]{64}$/;

export function isAllowedVercelDeployHookUrl(value) {
  return typeof value === "string" && VERCEL_HOOK_RE.test(value);
}

export async function checkProjectsUpdate({
  githubToken = process.env.NUXT_GITHUB_TOKEN || process.env.GITHUB_TOKEN || "",
  hookUrl = process.env.VERCEL_DEPLOY_HOOK_URL || "",
  siteUrl = process.env.NUXT_PUBLIC_SITE_URL || "https://samith.dev",
  forceDeploy = process.env.FORCE_DEPLOY === "true",
  fetchImpl = fetch,
} = {}) {
  const hook = typeof hookUrl === "string" ? hookUrl.trim() : "";
  if (!isAllowedVercelDeployHookUrl(hook)) {
    console.error("[check-projects] Invalid or missing VERCEL_DEPLOY_HOOK_URL.");
    return { action: "error", exitCode: 1, reason: "invalid_hook_url" };
  }

  const baseSiteUrl = (typeof siteUrl === "string" ? siteUrl.trim() : "").replace(/\/+$/, "") || "https://samith.dev";
  try {
    const parsed = new URL(baseSiteUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("scheme");
  } catch {
    console.error("[check-projects] Invalid NUXT_PUBLIC_SITE_URL.");
    return { action: "error", exitCode: 1, reason: "invalid_site_url" };
  }

  let count = null;
  let authMode = null;
  let freshHash = null;

  if (!forceDeploy) {
    if (!githubToken.trim()) {
      console.error("[check-projects] Missing NUXT_GITHUB_TOKEN.");
      return { action: "error", exitCode: 1, reason: "missing_github_token" };
    }
    const result = await fetchGitHubRepos({
      token: githubToken,
      userAgent: "samithseu-portfolio-sync",
      timeoutMs: 10000,
      maxPages: 5,
      fetchImpl,
    });
    if (result.status === 401 || result.status === 403) {
      console.error(`[check-projects] GitHub auth failed (status ${result.status}).`);
      return { action: "error", exitCode: 1, reason: "github_auth_error" };
    }
    if (result.status !== 200 || !result.repos) {
      console.warn(`[check-projects] GitHub transient error (status ${result.status}); skipping.`);
      return { action: "skip", exitCode: 0, reason: "github_transient_error" };
    }
    const projects = normalizeGitHubRepos(result.repos, baseSiteUrl);
    if (projects.length === 0) {
      console.warn("[check-projects] Normalized projects empty; skipping.");
      return { action: "skip", exitCode: 0, reason: "empty_projects" };
    }
    count = projects.length;
    authMode = result.authMode;
    freshHash = computeProjectsHash(projects);

    let liveRes;
    try {
      liveRes = await fetchImpl(`${baseSiteUrl}/projects-hash.txt`, {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      console.warn("[check-projects] Failed to fetch live projects-hash.txt; skipping.");
      return { action: "skip", exitCode: 0, reason: "live_hash_fetch_error" };
    }
    if (liveRes.status === 200) {
      const liveHash = (await liveRes.text()).trim();
      if (HASH_RE.test(liveHash) && liveHash === freshHash) {
        console.log(`[check-projects] Unchanged (${freshHash.slice(0, 12)}, ${count} projects).`);
        return { action: "noop", exitCode: 0, reason: "unchanged" };
      }
    } else if (liveRes.status !== 404) {
      console.warn(`[check-projects] Live projects-hash.txt returned status ${liveRes.status}; skipping.`);
      return { action: "skip", exitCode: 0, reason: "live_hash_http_error" };
    }
  }

  let hookRes;
  try {
    hookRes = await fetchImpl(hook, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    console.error(`[check-projects] Deploy hook request failed (${err?.name || "Error"}).`);
    return { action: "error", exitCode: 1, reason: "hook_network_error" };
  }
  if (!hookRes.ok) {
    console.error(`[check-projects] Deploy hook returned status ${hookRes.status}.`);
    return { action: "error", exitCode: 1, reason: "hook_http_error" };
  }
  const detail = forceDeploy ? "force_deploy" : `${count} projects, ${authMode}, ${freshHash.slice(0, 12)}`;
  console.log(`[check-projects] Deploy triggered (${detail}).`);
  return { action: "deploy", exitCode: 0, reason: forceDeploy ? "force_deploy" : "hash_changed" };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  for (const envFile of [".env.local", ".env"]) {
    const envPath = path.join(rootDir, envFile);
    if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
      try { process.loadEnvFile(envPath); } catch {}
    }
  }
  checkProjectsUpdate().then((r) => process.exit(r.exitCode));
}
