import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkProjectsUpdate,
  isAllowedVercelDeployHookUrl,
} from "../scripts/check-projects-update.mjs";
import {
  computeProjectsHash,
  normalizeGitHubRepos,
} from "../shared/utils/github-projects.mjs";

const VALID_HOOK_URL =
  "https://api.vercel.com/v1/integrations/deploy/prj_abc123/hook_xyz789";

function makeRepo(overrides = {}) {
  return {
    id: 1,
    name: "demo-app",
    description: "Demo description",
    fork: false,
    archived: false,
    disabled: false,
    private: false,
    visibility: "public",
    owner: { login: "samithseu" },
    topics: ["project", "vue"],
    homepage: "https://demo.samith.dev",
    html_url: "https://github.com/samithseu/demo-app",
    updated_at: "2026-12-01T00:00:00Z",
    language: "TypeScript",
    ...overrides,
  };
}

function makeResponse(body, { status = 200, headers = {} } = {}) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers,
  });
}

describe("isAllowedVercelDeployHookUrl", () => {
  it("accepts a valid Vercel deploy hook URL", () => {
    assert.equal(isAllowedVercelDeployHookUrl(VALID_HOOK_URL), true);
  });

  it("rejects non-HTTPS, wrong hosts, credentials, ports, queries, hashes, traversal, and empty segments", () => {
    const invalidUrls = [
      "",
      null,
      undefined,
      ` ${VALID_HOOK_URL} `,
      "http://api.vercel.com/v1/integrations/deploy/prj_abc/hook_xyz",
      "https://evil.example/v1/integrations/deploy/prj_abc/hook_xyz",
      "https://api.vercel.com.evil.example/v1/integrations/deploy/prj_abc/hook_xyz",
      "https://user:pass@api.vercel.com/v1/integrations/deploy/prj_abc/hook_xyz",
      "https://api.vercel.com:443/v1/integrations/deploy/prj_abc/hook_xyz",
      "https://api.vercel.com/v1/integrations/deploy/prj_abc/hook_xyz?foo=bar",
      "https://api.vercel.com/v1/integrations/deploy/prj_abc/hook_xyz#frag",
      "https://api.vercel.com/v1/integrations/deploy/prj_abc/../hook_xyz",
      "https://api.vercel.com/v1/integrations/deploy/prj_abc/%2e%2e/hook_xyz",
      "https://api.vercel.com/v1/integrations/deploy/prj_abc%2fhook_xyz",
      "https://api.vercel.com/v1/integrations/deploy//hook_xyz",
      "https://api.vercel.com/v1/integrations/deploy/prj_abc/",
      "https://api.vercel.com/v1/integrations/deploy/prj_abc",
      "https://api.vercel.com/v2/integrations/deploy/prj_abc/hook_xyz",
    ];

    for (const url of invalidUrls) {
      assert.equal(isAllowedVercelDeployHookUrl(url), false, `Expected false for: ${String(url)}`);
    }
  });
});

describe("checkProjectsUpdate", () => {
  it("returns noop when live hash matches fresh hash", async () => {
    const repos = [makeRepo()];
    const expectedHash = await computeProjectsHash(
      normalizeGitHubRepos(repos, "https://samith.dev"),
    );

    const calls = [];
    const result = await checkProjectsUpdate({
      token: "ghp_test",
      siteUrl: "https://samith.dev",
      deployHookUrl: VALID_HOOK_URL,
      fetchImpl: async (url) => {
        calls.push(String(url));
        if (String(url).startsWith("https://api.github.com/")) {
          return makeResponse(repos);
        }
        if (String(url) === "https://samith.dev/projects-hash.json") {
          return makeResponse({ hash: expectedHash, count: 1 });
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
    });

    assert.equal(result.action, "noop");
    assert.equal(result.exitCode, 0);
    assert.equal(result.freshHash, expectedHash);
    assert.equal(result.liveHash, expectedHash);
    assert.equal(result.count, 1);
    assert.equal(calls.length, 2);
  });

  it("triggers deploy on hash mismatch, accepts 201 Created, and extracts job.id", async () => {
    const repos = [makeRepo({ id: 42 })];
    const staleHash = "0".repeat(64);
    let hookInit = null;

    const result = await checkProjectsUpdate({
      token: "ghp_test",
      siteUrl: "https://samith.dev",
      deployHookUrl: VALID_HOOK_URL,
      fetchImpl: async (url, init) => {
        if (String(url).startsWith("https://api.github.com/")) {
          return makeResponse(repos);
        }
        if (String(url) === "https://samith.dev/projects-hash.json") {
          return makeResponse({ hash: staleHash, count: 1 });
        }
        if (String(url) === VALID_HOOK_URL) {
          hookInit = init;
          return makeResponse({ job: { id: "job_123" } }, { status: 201 });
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
    });

    assert.equal(result.action, "deployed");
    assert.equal(result.exitCode, 0);
    assert.equal(result.jobId, "job_123");
    assert.equal(hookInit?.method, "POST");
    assert.equal(hookInit?.redirect, "error");
  });

  it("triggers bootstrap deploy when live /projects-hash.json returns 404", async () => {
    const repos = [makeRepo()];
    const result = await checkProjectsUpdate({
      token: "ghp_test",
      siteUrl: "https://samith.dev",
      deployHookUrl: VALID_HOOK_URL,
      fetchImpl: async (url) => {
        if (String(url).startsWith("https://api.github.com/")) {
          return makeResponse(repos);
        }
        if (String(url) === "https://samith.dev/projects-hash.json") {
          return makeResponse(null, { status: 404 });
        }
        if (String(url) === VALID_HOOK_URL) {
          return makeResponse({ job: { id: "boot_1" } }, { status: 201 });
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
    });

    assert.equal(result.action, "deployed");
    assert.equal(result.exitCode, 0);
    assert.equal(result.liveHash, null);
    assert.equal(result.jobId, "boot_1");
  });

  it("forwards normalized custom siteUrl into normalizeGitHubRepos", async () => {
    const customSite = "https://preview.example.com";
    const repos = [makeRepo({ homepage: `${customSite}/` })];
    const expectedHash = await computeProjectsHash(
      normalizeGitHubRepos(repos, customSite),
    );

    const result = await checkProjectsUpdate({
      token: "ghp_test",
      siteUrl: `${customSite}/some/path`,
      deployHookUrl: VALID_HOOK_URL,
      fetchImpl: async (url) => {
        if (String(url).startsWith("https://api.github.com/")) {
          return makeResponse(repos);
        }
        if (String(url) === `${customSite}/projects-hash.json`) {
          return makeResponse({ hash: expectedHash, count: 1 });
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
    });

    assert.equal(result.action, "noop");
    assert.equal(result.freshHash, expectedHash);
  });

  it("fails closed and skips deploy on malformed JSON or invalid hash in 200 live response", async () => {
    const repos = [makeRepo()];

    const htmlFallback = await checkProjectsUpdate({
      token: "ghp_test",
      deployHookUrl: VALID_HOOK_URL,
      fetchImpl: async (url) => {
        if (String(url).startsWith("https://api.github.com/")) {
          return makeResponse(repos);
        }
        return new Response("<html>error</html>", { status: 200 });
      },
    });
    assert.equal(htmlFallback.action, "skipped");
    assert.equal(htmlFallback.exitCode, 0);

    const badHash = await checkProjectsUpdate({
      token: "ghp_test",
      deployHookUrl: VALID_HOOK_URL,
      fetchImpl: async (url) => {
        if (String(url).startsWith("https://api.github.com/")) {
          return makeResponse(repos);
        }
        return makeResponse({ hash: "not-a-sha256", count: 1 });
      },
    });
    assert.equal(badHash.action, "skipped");
    assert.equal(badHash.exitCode, 0);
  });

  it("returns error on missing token, invalid siteUrl, or GitHub 401/403", async () => {
    const missingToken = await checkProjectsUpdate({ token: "   " });
    assert.equal(missingToken.action, "error");
    assert.equal(missingToken.exitCode, 1);

    const badSite = await checkProjectsUpdate({
      token: "ghp_test",
      siteUrl: "ftp://samith.dev",
    });
    assert.equal(badSite.action, "error");
    assert.equal(badSite.exitCode, 1);

    for (const status of [401, 403]) {
      const authFail = await checkProjectsUpdate({
        token: "ghp_bad",
        deployHookUrl: VALID_HOOK_URL,
        fetchImpl: async () => makeResponse({ message: "fail" }, { status }),
      });
      assert.equal(authFail.action, "error");
      assert.equal(authFail.exitCode, 1);
    }
  });

  it("skips with exitCode 0 on transient GitHub 5xx, live site 5xx, or zero matching projects", async () => {
    const gh500 = await checkProjectsUpdate({
      token: "ghp_test",
      fetchImpl: async () => makeResponse(null, { status: 503 }),
    });
    assert.equal(gh500.action, "skipped");
    assert.equal(gh500.exitCode, 0);

    const live502 = await checkProjectsUpdate({
      token: "ghp_test",
      fetchImpl: async (url) => {
        if (String(url).startsWith("https://api.github.com/")) {
          return makeResponse([makeRepo()]);
        }
        return makeResponse(null, { status: 502 });
      },
    });
    assert.equal(live502.action, "skipped");
    assert.equal(live502.exitCode, 0);

    const zeroProjects = await checkProjectsUpdate({
      token: "ghp_test",
      fetchImpl: async () => makeResponse([makeRepo({ topics: ["other"] })]),
    });
    assert.equal(zeroProjects.action, "skipped");
    assert.equal(zeroProjects.exitCode, 0);
  });

  it("supports forceDeploy without calling GitHub or live hash", async () => {
    const calls = [];
    const result = await checkProjectsUpdate({
      forceDeploy: true,
      deployHookUrl: VALID_HOOK_URL,
      fetchImpl: async (url) => {
        calls.push(String(url));
        return makeResponse({ job: { id: "forced_1" } }, { status: 201 });
      },
    });

    assert.equal(result.action, "deployed");
    assert.equal(result.exitCode, 0);
    assert.equal(result.jobId, "forced_1");
    assert.deepEqual(calls, [VALID_HOOK_URL]);
  });

  it("supports dryRun with or without deployHookUrl and rejects malformed hook URLs", async () => {
    const repos = [makeRepo()];
    const fetchForMismatch = async (url) => {
      if (String(url).startsWith("https://api.github.com/")) {
        return makeResponse(repos);
      }
      return makeResponse({ hash: "a".repeat(64), count: 1 });
    };

    const dryNoHook = await checkProjectsUpdate({
      token: "ghp_test",
      dryRun: true,
      fetchImpl: fetchForMismatch,
    });
    assert.equal(dryNoHook.action, "dry-run");
    assert.equal(dryNoHook.exitCode, 0);

    const dryValidHook = await checkProjectsUpdate({
      token: "ghp_test",
      dryRun: true,
      deployHookUrl: VALID_HOOK_URL,
      fetchImpl: fetchForMismatch,
    });
    assert.equal(dryValidHook.action, "dry-run");
    assert.equal(dryValidHook.exitCode, 0);

    const dryBadHook = await checkProjectsUpdate({
      token: "ghp_test",
      dryRun: true,
      deployHookUrl: "https://evil.example/hook-secret",
      fetchImpl: fetchForMismatch,
    });
    assert.equal(dryBadHook.action, "error");
    assert.equal(dryBadHook.exitCode, 1);
    assert.equal(dryBadHook.reason.includes("evil.example"), false);
  });

  it("never leaks the deploy hook URL when the POST fails", async () => {
    const result = await checkProjectsUpdate({
      forceDeploy: true,
      deployHookUrl: VALID_HOOK_URL,
      fetchImpl: async () => {
        throw new Error(`Failed to fetch ${VALID_HOOK_URL}`);
      },
    });

    assert.equal(result.action, "error");
    assert.equal(result.exitCode, 1);
    assert.equal(result.reason.includes(VALID_HOOK_URL), false);
    assert.equal(result.reason.includes("hook_xyz789"), false);
  });
});
