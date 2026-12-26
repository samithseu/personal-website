import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  GITHUB_AUTH_REPOS_URL,
  GITHUB_PUBLIC_REPOS_URL,
  computeProjectsHash,
  fetchGitHubRepos,
  getGitHubHeaders,
  getGitHubReposUrl,
  getNextLinkUrl,
  normalizeGitHubRepos,
} from "../scripts/github-projects.mjs";

const makeRepo = (overrides = {}) => ({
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
});

const makeRes = (body, { status = 200, headers = {} } = {}) =>
  new Response(body === null ? null : JSON.stringify(body), { status, headers });

describe("getGitHubReposUrl and getGitHubHeaders", () => {
  it("falls back to public URL and omits Authorization for empty tokens", () => {
    for (const token of [undefined, "", "   \t\n  "]) {
      assert.equal(getGitHubReposUrl(token), GITHUB_PUBLIC_REPOS_URL);
      assert.equal("Authorization" in getGitHubHeaders(token), false);
    }
  });

  it("uses authenticated URL and trimmed Bearer header for non-empty tokens", () => {
    assert.equal(getGitHubReposUrl("  ghp_secret  "), GITHUB_AUTH_REPOS_URL);
    const headers = getGitHubHeaders("  ghp_secret  ", "custom-agent");
    assert.equal(headers.Authorization, "Bearer ghp_secret");
    assert.equal(headers["User-Agent"], "custom-agent");
  });
});

describe("getNextLinkUrl", () => {
  it("accepts next links from https://api.github.com", () => {
    const header = '<https://api.github.com/user/repos?page=2>; rel="next", <https://api.github.com/user/repos?page=5>; rel="last"';
    assert.equal(getNextLinkUrl(header), "https://api.github.com/user/repos?page=2");
  });

  it("rejects non-GitHub origins and non-https schemes", () => {
    assert.equal(getNextLinkUrl('<https://evil.example/user/repos?page=2>; rel="next"'), null);
    assert.equal(getNextLinkUrl('<http://api.github.com/user/repos?page=2>; rel="next"'), null);
    assert.equal(getNextLinkUrl('<https://api.github.com/user/repos?page=1>; rel="prev"'), null);
    assert.equal(getNextLinkUrl(null), null);
  });
});

describe("normalizeGitHubRepos", () => {
  it("keeps public repos with project topic, valid homepage, and html_url", () => {
    const [item] = normalizeGitHubRepos([makeRepo()]);
    assert.deepEqual(item, {
      id: 1,
      title: "demo-app",
      description: "Demo description",
      tags: ["vue"],
      liveUrl: "https://demo.samith.dev",
      isExternal: true,
      sourceUrl: "https://github.com/samithseu/demo-app",
      language: "TypeScript",
    });
  });

  it("strips sourceUrl to null for private repos even when html_url is present", () => {
    const [item] = normalizeGitHubRepos([makeRepo({ id: 2, name: "secret-demo", private: true, visibility: "private" })]);
    assert.equal(item.title, "secret-demo");
    assert.equal(item.sourceUrl, null);
    assert.equal(item.liveUrl, "https://demo.samith.dev");
  });

  it("keeps private repos when html_url is null or omitted", () => {
    const items = normalizeGitHubRepos([
      makeRepo({ id: 3, private: true, visibility: "private", html_url: null }),
      makeRepo({ id: 4, private: true, visibility: "private", html_url: undefined }),
    ]);
    assert.equal(items.length, 2);
    assert.equal(items[0].sourceUrl, null);
    assert.equal(items[1].sourceUrl, null);
  });

  it("drops private repos without homepage, unsafe schemes, or without project topic", () => {
    assert.equal(
      normalizeGitHubRepos([
        makeRepo({ id: 5, private: true, homepage: null }),
        makeRepo({ id: 6, private: true, homepage: "javascript:alert(1)" }),
        makeRepo({ id: 7, private: true, homepage: "ftp://example.com/app" }),
        makeRepo({ id: 8, private: true, topics: ["vue"] }),
      ]).length,
      0,
    );
  });

  it("fails closed when private is omitted or visibility is internal", () => {
    const items = normalizeGitHubRepos([
      makeRepo({ id: 9, private: undefined, visibility: undefined }),
      makeRepo({ id: 10, private: false, visibility: "internal" }),
    ]);
    assert.equal(items.length, 2);
    assert.equal(items[0].sourceUrl, null);
    assert.equal(items[1].sourceUrl, null);
  });

  it("drops repos with wrong/missing owner, forks, archived, and disabled", () => {
    assert.equal(
      normalizeGitHubRepos([
        makeRepo({ id: 11, owner: { login: "other-user" } }),
        makeRepo({ id: 12, owner: null }),
        makeRepo({ id: 13, fork: true }),
        makeRepo({ id: 14, archived: true }),
        makeRepo({ id: 15, disabled: true }),
      ]).length,
      0,
    );
  });

  it("maps own-site root homepage to relative internal URL", () => {
    const [item] = normalizeGitHubRepos([makeRepo({ id: 16, homepage: "https://samith.dev/" })], "https://samith.dev");
    assert.equal(item.liveUrl, "/");
    assert.equal(item.isExternal, false);
  });

  it("deduplicates by id and tie-breaks equal updated_at by id desc", () => {
    const items = normalizeGitHubRepos([
      makeRepo({ id: 10, name: "dup-first" }),
      makeRepo({ id: 10, name: "dup-second" }),
      makeRepo({ id: 25, name: "higher-id" }),
    ]);
    assert.deepEqual(items.map((p) => p.id), [25, 10]);
    assert.equal(items[1].title, "dup-first");
  });
});

describe("fetchGitHubRepos", () => {
  it("returns repos and etag for single-page 200 response", async () => {
    const calls = [];
    const result = await fetchGitHubRepos({
      token: "  tok_123  ",
      etag: '"prev"',
      fetchImpl: async (url, init) => {
        calls.push({ url, headers: init.headers });
        return makeRes([makeRepo()], { headers: { etag: '"next"' } });
      },
    });
    assert.equal(result.status, 200);
    assert.equal(result.authMode, "authenticated");
    assert.equal(result.etag, '"next"');
    assert.equal(result.repos.length, 1);
    assert.equal(calls[0].url, GITHUB_AUTH_REPOS_URL);
    assert.equal(calls[0].headers["If-None-Match"], '"prev"');
    assert.equal(calls[0].headers.Authorization, "Bearer tok_123");
  });

  it("handles 304 Not Modified on page 1", async () => {
    const result = await fetchGitHubRepos({ etag: '"v1"', fetchImpl: async () => makeRes(null, { status: 304 }) });
    assert.equal(result.status, 304);
    assert.equal(result.repos, null);
    assert.equal(result.etag, '"v1"');
    assert.equal(result.authMode, "public");
  });

  it("paginates with Link header, sends If-None-Match only on page 1, and clears etag", async () => {
    const calls = [];
    const result = await fetchGitHubRepos({
      token: "tok",
      etag: '"p1-etag"',
      maxPages: 5,
      fetchImpl: async (url, init) => {
        calls.push({ url, headers: init.headers });
        return calls.length === 1
          ? makeRes([makeRepo({ id: 1 })], { headers: { etag: '"new"', link: '<https://api.github.com/user/repos?page=2>; rel="next"' } })
          : makeRes([makeRepo({ id: 2 })], { headers: { etag: '"p2"' } });
      },
    });
    assert.equal(result.status, 200);
    assert.equal(result.repos.length, 2);
    assert.equal(result.etag, null);
    assert.equal(calls[0].headers["If-None-Match"], '"p1-etag"');
    assert.equal("If-None-Match" in calls[1].headers, false);
  });

  it("caps pagination at maxPages and clears etag", async () => {
    let page = 0;
    const result = await fetchGitHubRepos({
      maxPages: 2,
      fetchImpl: async () => {
        page += 1;
        return makeRes([makeRepo({ id: page })], {
          headers: { etag: `"e${page}"`, link: `<https://api.github.com/users/samithseu/repos?page=${page + 1}>; rel="next"` },
        });
      },
    });
    assert.equal(page, 2);
    assert.equal(result.status, 200);
    assert.equal(result.repos.length, 2);
    assert.equal(result.etag, null);
  });

  it("returns repos: null when page 2 fails", async () => {
    let page = 0;
    const result = await fetchGitHubRepos({
      fetchImpl: async () =>
        ++page === 1
          ? makeRes([makeRepo()], { headers: { link: '<https://api.github.com/users/samithseu/repos?page=2>; rel="next"' } })
          : makeRes({ message: "Forbidden" }, { status: 403 }),
    });
    assert.equal(result.status, 403);
    assert.equal(result.repos, null);
    assert.equal(result.etag, null);
  });

  it("returns status 502 for non-array 200 body", async () => {
    const result = await fetchGitHubRepos({ fetchImpl: async () => makeRes({ unexpected: true }) });
    assert.equal(result.status, 502);
    assert.equal(result.repos, null);
  });

  it("returns status 0 on thrown network errors", async () => {
    const result = await fetchGitHubRepos({
      fetchImpl: async () => { throw new Error("network down"); },
    });
    assert.equal(result.status, 0);
    assert.equal(result.repos, null);
    assert.equal(result.error, "network down");
  });
});

describe("computeProjectsHash", () => {
  it("returns deterministic 64-char hex and changes on content or order changes", () => {
    const a = { id: 1, title: "a", description: "d", liveUrl: "https://a.dev", sourceUrl: null };
    const b = { id: 2, title: "b", description: "d", liveUrl: "https://b.dev", sourceUrl: "https://github.com/samithseu/b" };
    const h = computeProjectsHash([a, b]);
    assert.match(h, /^[0-9a-f]{64}$/);
    assert.equal(h, computeProjectsHash([a, b]));
    assert.notEqual(h, computeProjectsHash([b, a]));
    assert.notEqual(h, computeProjectsHash([{ ...a, title: "a2" }, b]));
    assert.notEqual(h, computeProjectsHash([{ ...a, description: "d2" }, b]));
    assert.notEqual(h, computeProjectsHash([{ ...a, liveUrl: "https://a2.dev" }, b]));
    assert.notEqual(h, computeProjectsHash([{ ...a, sourceUrl: "https://github.com/samithseu/a" }, b]));
  });

  it("hashes non-array input as empty array", () => {
    assert.equal(computeProjectsHash(null), computeProjectsHash([]));
    assert.equal(computeProjectsHash(undefined), computeProjectsHash([]));
  });
});
