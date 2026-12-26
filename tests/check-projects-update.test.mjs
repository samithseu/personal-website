import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkProjectsUpdate,
  isAllowedVercelDeployHookUrl,
} from "../scripts/check-projects-update.mjs";
import { computeProjectsHash, normalizeGitHubRepos } from "../scripts/github-projects.mjs";

const HOOK = "https://api.vercel.com/v1/integrations/deploy/prj_123/hook_ABC-9";
const rawRepo = {
  id: 1,
  name: "demo",
  description: "d",
  fork: false,
  private: false,
  visibility: "public",
  owner: { login: "samithseu" },
  topics: ["project", "vue"],
  homepage: "https://demo.samith.dev",
  html_url: "https://github.com/samithseu/demo",
  updated_at: "2026-12-01T00:00:00Z",
  language: "Vue",
};
const hash = computeProjectsHash(normalizeGitHubRepos([rawRepo]));
const json = (b, status = 200) => new Response(JSON.stringify(b), { status });

describe("isAllowedVercelDeployHookUrl", () => {
  it("accepts only exact Vercel deploy hook URLs", () => {
    assert.equal(isAllowedVercelDeployHookUrl(HOOK), true);
    for (const bad of [
      "",
      "http://api.vercel.com/v1/integrations/deploy/a/b",
      "https://evil.example/v1/integrations/deploy/a/b",
      `${HOOK}?x=1`,
      `${HOOK}#frag`,
      "https://api.vercel.com/v1/integrations/deploy/a/../b",
      "https://api.vercel.com/v1/integrations/deploy/a/b/c",
      "https://user:pass@api.vercel.com/v1/integrations/deploy/a/b",
    ]) assert.equal(isAllowedVercelDeployHookUrl(bad), false, bad);
  });
});

describe("checkProjectsUpdate", () => {
  it("rejects missing/invalid hookUrl", async () => {
    const r = await checkProjectsUpdate({ hookUrl: "https://evil.example/hook", githubToken: "t" });
    assert.equal(r.action, "error");
    assert.equal(r.exitCode, 1);
  });

  it("rejects missing githubToken when forceDeploy is false", async () => {
    const r = await checkProjectsUpdate({ hookUrl: HOOK, githubToken: "" });
    assert.equal(r.action, "error");
    assert.equal(r.exitCode, 1);
  });

  it("returns error on GitHub 401 or 403", async () => {
    for (const status of [401, 403]) {
      const r = await checkProjectsUpdate({
        hookUrl: HOOK,
        githubToken: "t",
        fetchImpl: async () => json({ message: "auth" }, status),
      });
      assert.equal(r.action, "error");
      assert.equal(r.exitCode, 1);
    }
  });

  it("skips with exitCode 0 on transient GitHub 500 or network error", async () => {
    let hookCalls = 0;
    for (const impl of [
      async (u) => { if (u === HOOK) hookCalls++; return json({}, 500); },
      async (u) => { if (u === HOOK) hookCalls++; throw new Error("offline"); },
    ]) {
      const r = await checkProjectsUpdate({ hookUrl: HOOK, githubToken: "t", fetchImpl: impl });
      assert.equal(r.action, "skip");
      assert.equal(r.exitCode, 0);
    }
    assert.equal(hookCalls, 0);
  });

  it("skips with exitCode 0 when normalized projects are empty", async () => {
    let hookCalls = 0;
    const r = await checkProjectsUpdate({
      hookUrl: HOOK,
      githubToken: "t",
      fetchImpl: async (u) => { if (u === HOOK) hookCalls++; return json([]); },
    });
    assert.equal(r.action, "skip");
    assert.equal(r.exitCode, 0);
    assert.equal(hookCalls, 0);
  });

  it("returns noop when live hash matches", async () => {
    let hookCalls = 0;
    const r = await checkProjectsUpdate({
      hookUrl: HOOK,
      githubToken: "t",
      fetchImpl: async (u) => {
        if (u === HOOK) hookCalls++;
        return u.endsWith("/projects-hash.txt") ? new Response(`${hash}\n`, { status: 200 }) : json([rawRepo]);
      },
    });
    assert.equal(r.action, "noop");
    assert.equal(r.exitCode, 0);
    assert.equal(hookCalls, 0);
  });

  it("deploys when live hash differs or returns 404", async () => {
    for (const live of [new Response("0".repeat(64), { status: 200 }), new Response("", { status: 404 })]) {
      let hookInit = null;
      const r = await checkProjectsUpdate({
        hookUrl: HOOK,
        githubToken: "t",
        fetchImpl: async (u, init) => {
          if (u === HOOK) { hookInit = init; return new Response("ok", { status: 201 }); }
          return u.endsWith("/projects-hash.txt") ? live : json([rawRepo]);
        },
      });
      assert.equal(r.action, "deploy");
      assert.equal(r.exitCode, 0);
      assert.equal(hookInit.method, "POST");
      assert.equal(hookInit.redirect, "error");
    }
  });

  it("forceDeploy skips GitHub and hash check even without token", async () => {
    const calls = [];
    const r = await checkProjectsUpdate({
      hookUrl: HOOK,
      githubToken: "",
      forceDeploy: true,
      fetchImpl: async (u) => { calls.push(u); return new Response("ok", { status: 201 }); },
    });
    assert.equal(r.action, "deploy");
    assert.equal(r.exitCode, 0);
    assert.deepEqual(calls, [HOOK]);
  });

  it("returns error and never logs secret hookUrl when hook POST throws or returns 500", async () => {
    const logs = [];
    const origErr = console.error;
    console.error = (...a) => logs.push(a.join(" "));
    try {
      const r1 = await checkProjectsUpdate({
        hookUrl: HOOK,
        forceDeploy: true,
        fetchImpl: async () => { throw new Error(`leak ${HOOK}`); },
      });
      const r2 = await checkProjectsUpdate({
        hookUrl: HOOK,
        forceDeploy: true,
        fetchImpl: async () => new Response("err", { status: 500 }),
      });
      assert.equal(r1.action, "error");
      assert.equal(r2.action, "error");
      assert.equal(r1.exitCode, 1);
      assert.equal(r2.exitCode, 1);
    } finally {
      console.error = origErr;
    }
    assert.equal(logs.some((l) => l.includes(HOOK)), false);
  });
});
