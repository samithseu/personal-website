#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  computeProjectsHash,
  fetchGitHubRepos,
  normalizeGitHubRepos,
} from "../shared/utils/github-projects.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const DEFAULT_SITE_URL = "https://samith.dev";
const DEFAULT_TIMEOUT_MS = 10000;
const USER_AGENT = "samithseu-portfolio-sync-check";
const SHA256_HEX_RE = /^[a-f0-9]{64}$/;
const VERCEL_HOOK_PATH_RE =
  /^\/v1\/integrations\/deploy\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/;

/**
 * Validate that a URL is a strict Vercel Deploy Hook endpoint.
 * Rejects non-HTTPS schemes, unexpected hosts, credentials, ports, queries,
 * fragments, whitespace, and path traversal sequences.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isAllowedVercelDeployHookUrl(value) {
  if (typeof value !== "string" || value.length === 0) return false;
  if (value !== value.trim()) return false;

  const lower = value.toLowerCase();
  if (lower.includes("%2e") || lower.includes("%2f") || value.includes("..")) {
    return false;
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;
  if (parsed.hostname !== "api.vercel.com") return false;
  if (parsed.username !== "" || parsed.password !== "") return false;
  if (parsed.port !== "") return false;
  if (parsed.search !== "" || parsed.hash !== "") return false;
  if (!VERCEL_HOOK_PATH_RE.test(parsed.pathname)) return false;
  if (parsed.toString() !== value) return false;

  return true;
}

/**
 * Parse and normalize the site base URL (http/https only).
 * @param {unknown} value
 * @returns {string | null}
 */
function normalizeSiteUrl(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Return a safe short error label without exposing URLs or secrets.
 * @param {unknown} error
 * @returns {string}
 */
function safeErrorCode(error) {
  if (error && typeof error === "object") {
    const name = typeof error.name === "string" ? error.name : "";
    if (name === "TimeoutError" || name === "AbortError") return "timeout";
    const code = typeof error.code === "string" ? error.code : "";
    if (code) return code;
  }
  return "network_error";
}

/**
 * Check whether normalized GitHub project data differs from the live
 * /projects-hash.json digest and trigger a Vercel Deploy Hook only when needed.
 * @param {{
 *   token?: string;
 *   siteUrl?: string;
 *   deployHookUrl?: string;
 *   forceDeploy?: boolean;
 *   dryRun?: boolean;
 *   timeoutMs?: number;
 *   fetchImpl?: typeof fetch;
 * }} [options]
 */
export async function checkProjectsUpdate(options = {}) {
  const {
    token = "",
    siteUrl = DEFAULT_SITE_URL,
    deployHookUrl = "",
    forceDeploy = false,
    dryRun = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchImpl = fetch,
  } = options;

  const normalizedSiteUrl = normalizeSiteUrl(siteUrl);
  if (!normalizedSiteUrl) {
    return {
      action: "error",
      exitCode: 1,
      reason: "Invalid site URL (must be http or https)",
      freshHash: null,
      liveHash: null,
      count: 0,
    };
  }

  let freshHash = null;
  let liveHash = null;
  let count = 0;

  if (!forceDeploy) {
    const trimmedToken = typeof token === "string" ? token.trim() : "";
    if (!trimmedToken) {
      return {
        action: "error",
        exitCode: 1,
        reason:
          "Missing NUXT_GITHUB_TOKEN (required to match authenticated build hashes)",
        freshHash: null,
        liveHash: null,
        count: 0,
      };
    }

    const ghResult = await fetchGitHubRepos({
      token: trimmedToken,
      userAgent: USER_AGENT,
      timeoutMs,
      maxPages: 5,
      fetchImpl,
    });

    if (ghResult.status === 401 || ghResult.status === 403) {
      return {
        action: "error",
        exitCode: 1,
        reason: `GitHub API authorization failed (HTTP ${ghResult.status})`,
        freshHash: null,
        liveHash: null,
        count: 0,
      };
    }

    if (ghResult.status !== 200 || !ghResult.repos) {
      return {
        action: "skipped",
        exitCode: 0,
        reason: `Transient GitHub API failure (status ${ghResult.status})`,
        freshHash: null,
        liveHash: null,
        count: 0,
      };
    }

    const projects = normalizeGitHubRepos(ghResult.repos, normalizedSiteUrl);
    if (projects.length === 0) {
      return {
        action: "skipped",
        exitCode: 0,
        reason: "GitHub returned 0 matching portfolio projects",
        freshHash: null,
        liveHash: null,
        count: 0,
      };
    }

    count = projects.length;
    freshHash = await computeProjectsHash(projects);

    const liveHashUrl = new URL("/projects-hash.json", normalizedSiteUrl).toString();
    let liveResponse;
    try {
      liveResponse = await fetchImpl(liveHashUrl, {
        cache: "no-store",
        headers: {
          Accept: "application/json",
          "User-Agent": USER_AGENT,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      return {
        action: "skipped",
        exitCode: 0,
        reason: `Could not fetch live /projects-hash.json (${safeErrorCode(error)})`,
        freshHash,
        liveHash: null,
        count,
      };
    }

    if (liveResponse.status === 200) {
      let payload;
      try {
        payload = await liveResponse.json();
      } catch {
        return {
          action: "skipped",
          exitCode: 0,
          reason: "Live /projects-hash.json returned malformed JSON",
          freshHash,
          liveHash: null,
          count,
        };
      }

      if (
        !payload ||
        typeof payload !== "object" ||
        typeof payload.hash !== "string" ||
        !SHA256_HEX_RE.test(payload.hash)
      ) {
        return {
          action: "skipped",
          exitCode: 0,
          reason: "Live /projects-hash.json returned an invalid hash payload",
          freshHash,
          liveHash: null,
          count,
        };
      }

      liveHash = payload.hash;
      if (liveHash === freshHash) {
        return {
          action: "noop",
          exitCode: 0,
          reason: "Projects unchanged; skipping deploy",
          freshHash,
          liveHash,
          count,
        };
      }
    } else if (liveResponse.status !== 404) {
      return {
        action: "skipped",
        exitCode: 0,
        reason: `Live /projects-hash.json returned HTTP ${liveResponse.status}`,
        freshHash,
        liveHash: null,
        count,
      };
    }
  }

  const hasDeployHookUrl =
    typeof deployHookUrl === "string" && deployHookUrl.trim().length > 0;

  if (dryRun) {
    if (hasDeployHookUrl && !isAllowedVercelDeployHookUrl(deployHookUrl)) {
      return {
        action: "error",
        exitCode: 1,
        reason: "Invalid Vercel Deploy Hook URL",
        freshHash,
        liveHash,
        count,
      };
    }

    return {
      action: "dry-run",
      exitCode: 0,
      reason: forceDeploy
        ? "Dry run: would trigger forced deploy"
        : liveHash === null
          ? "Dry run: live /projects-hash.json returned 404; would trigger bootstrap deploy"
          : "Dry run: project hash changed; would trigger deploy",
      freshHash,
      liveHash,
      count,
    };
  }

  if (!hasDeployHookUrl || !isAllowedVercelDeployHookUrl(deployHookUrl)) {
    return {
      action: "error",
      exitCode: 1,
      reason: "Missing or invalid Vercel Deploy Hook URL",
      freshHash,
      liveHash,
      count,
    };
  }

  let deployResponse;
  try {
    deployResponse = await fetchImpl(deployHookUrl, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    return {
      action: "error",
      exitCode: 1,
      reason: `Deploy hook request failed (${safeErrorCode(error)})`,
      freshHash,
      liveHash,
      count,
    };
  }

  if (!deployResponse.ok) {
    return {
      action: "error",
      exitCode: 1,
      reason: `Deploy hook returned HTTP ${deployResponse.status}`,
      freshHash,
      liveHash,
      count,
    };
  }

  let jobId = null;
  try {
    const body = await deployResponse.json();
    if (body && typeof body === "object" && body.job && typeof body.job === "object") {
      if (typeof body.job.id === "string" || typeof body.job.id === "number") {
        jobId = String(body.job.id);
      }
    }
  } catch {
    // Ignore optional JSON body parse errors
  }

  return {
    action: "deployed",
    exitCode: 0,
    reason: forceDeploy
      ? "Triggered forced deploy"
      : liveHash === null
        ? "Triggered bootstrap deploy (live /projects-hash.json returned 404)"
        : "Triggered deploy (project hash changed)",
    freshHash,
    liveHash,
    count,
    jobId,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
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

  const result = await checkProjectsUpdate({
    token: process.env.NUXT_GITHUB_TOKEN || process.env.GITHUB_TOKEN || "",
    siteUrl: process.env.NUXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL,
    deployHookUrl: process.env.VERCEL_DEPLOY_HOOK_URL || "",
    forceDeploy: process.env.FORCE_DEPLOY === "true",
    dryRun: process.env.DRY_RUN === "true",
  });

  const summary = {
    action: result.action,
    reason: result.reason,
    count: result.count,
    freshHash: result.freshHash ? result.freshHash.slice(0, 12) : null,
    liveHash: result.liveHash ? result.liveHash.slice(0, 12) : null,
    ...(result.jobId ? { jobId: result.jobId } : {}),
  };

  const log = result.exitCode === 0 ? console.log : console.error;
  log(`[check-projects] ${JSON.stringify(summary)}`);
  process.exitCode = result.exitCode;
}
