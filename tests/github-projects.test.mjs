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
} from "../shared/utils/github-projects.mjs";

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

describe("getGitHubReposUrl and getGitHubHeaders", () => {
  it("falls back to public URL and omits Authorization for empty or whitespace tokens", () => {
    for (const token of [undefined, "", "   \t\n  "]) {
      assert.equal(getGitHubReposUrl(token), GITHUB_PUBLIC_REPOS_URL);
      const headers = getGitHubHeaders(token);
      assert.equal("Authorization" in headers, false);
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
    const header =
      '<https://api.github.com/user/repos?page=2>; rel="next", <https://api.github.com/user/repos?page=5>; rel="last"';
    assert.equal(
      getNextLinkUrl(header),
      "https://api.github.com/user/repos?page=2",
    );
  });

  it("rejects non-GitHub origins and non-https schemes (SSRF guard)", () => {
    assert.equal(
      getNextLinkUrl('<https://evil.example/user/repos?page=2>; rel="next"'),
      null,
    );
    assert.equal(
      getNextLinkUrl('<http://api.github.com/user/repos?page=2>; rel="next"'),
      null,
    );
    assert.equal(
      getNextLinkUrl('<https://api.github.com/user/repos?page=1>; rel="prev"'),
      null,
    );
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
    const [item] = normalizeGitHubRepos([
      makeRepo({
        id: 2,
        name: "secret-demo",
        private: true,
        visibility: "private",
        html_url: "https://github.com/samithseu/secret-demo",
      }),
    ]);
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

  it("drops private repos without homepage, with unsafe schemes, or without project topic", () => {
    const items = normalizeGitHubRepos([
      makeRepo({ id: 5, private: true, homepage: null }),
      makeRepo({ id: 6, private: true, homepage: "javascript:alert(1)" }),
      makeRepo({ id: 7, private: true, homepage: "ftp://example.com/app" }),
      makeRepo({ id: 8, private: true, topics: ["vue"] }),
    ]);
    assert.equal(items.length, 0);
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

  it("drops repos with wrong or missing owner, forks, archived, and disabled repos", () => {
    const items = normalizeGitHubRepos([
      makeRepo({ id: 11, owner: { login: "other-user" } }),
      makeRepo({ id: 12, owner: null }),
      makeRepo({ id: 13, fork: true }),
      makeRepo({ id: 14, archived: true }),
      makeRepo({ id: 15, disabled: true }),
    ]);
    assert.equal(items.length, 0);
  });

  it("maps own-site root homepage to relative internal URL", () => {
    const [item] = normalizeGitHubRepos(
      [makeRepo({ id: 16, homepage: "https://samith.dev/" })],
      "https://samith.dev",
    );
    assert.equal(item.liveUrl, "/");
    assert.equal(item.isExternal, false);
  });

  it("deduplicates by id and tie-breaks equal updated_at by id desc", () => {
    const items = normalizeGitHubRepos([
      makeRepo({ id: 10, name: "dup-first", updated_at: "2026-12-01T00:00:00Z" }),
      makeRepo({ id: 10, name: "dup-second", updated_at: "2026-12-01T00:00:00Z" }),
      makeRepo({ id: 25, name: "higher-id", updated_at: "2026-12-01T00:00:00Z" }),
    ]);
    assert.deepEqual(
      items.map((p) => p.id),
      [25, 10],
    );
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
        return makeResponse([makeRepo({ id: 1 })], {
          status: 200,
          headers: { etag: '"next"' },
        });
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
    const result = await fetchGitHubRepos({
      etag: '"v1"',
      fetchImpl: async () => makeResponse(null, { status: 304 }),
    });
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
        if (calls.length === 1) {
          return makeResponse([makeRepo({ id: 1 })], {
            headers: {
              etag: '"new-p1-etag"',
              link: '<https://api.github.com/user/repos?page=2>; rel="next"',
            },
          });
        }
        return makeResponse([makeRepo({ id: 2 })], {
          headers: { etag: '"p2-etag"' },
        });
      },
    });

    assert.equal(result.status, 200);
    assert.equal(result.repos.length, 2);
    assert.equal(result.etag, null);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].headers["If-None-Match"], '"p1-etag"');
    assert.equal("If-None-Match" in calls[1].headers, false);
  });

  it("caps pagination at maxPages and clears etag", async () => {
    let page = 0;
    const result = await fetchGitHubRepos({
      maxPages: 2,
      fetchImpl: async () => {
        page += 1;
        return makeResponse([makeRepo({ id: page })], {
          headers: {
            etag: `"e${page}"`,
            link: `<https://api.github.com/users/samithseu/repos?page=${page + 1}>; rel="next"`,
          },
        });
      },
    });

    assert.equal(page, 2);
    assert.equal(result.status, 200);
    assert.equal(result.repos.length, 2);
    assert.equal(result.etag, null);
  });

  it("returns repos: null when page 2 fails with non-200 status", async () => {
    let page = 0;
    const result = await fetchGitHubRepos({
      fetchImpl: async () => {
        page += 1;
        if (page === 1) {
          return makeResponse([makeRepo({ id: 1 })], {
            headers: {
              link: '<https://api.github.com/users/samithseu/repos?page=2>; rel="next"',
            },
          });
        }
        return makeResponse({ message: "Forbidden" }, { status: 403 });
      },
    });

    assert.equal(result.status, 403);
    assert.equal(result.repos, null);
    assert.equal(result.etag, null);
  });

  it("returns status 502 for non-array 200 body", async () => {
    const result = await fetchGitHubRepos({
      fetchImpl: async () => makeResponse({ unexpected: true }),
    });
    assert.equal(result.status, 502);
    assert.equal(result.repos, null);
    assert.equal(result.etag, null);
  });

  it("returns status 0 on thrown network or timeout errors", async () => {
    const result = await fetchGitHubRepos({
      fetchImpl: async () => {
        throw new Error("network down");
      },
    });
    assert.equal(result.status, 0);
    assert.equal(result.repos, null);
    assert.equal(result.etag, null);
    assert.equal(result.error, "network down");
  });
});

describe("computeProjectsHash", () => {
  const baseProject = {
    id: 1,
    title: "demo-app",
    description: "Demo description",
    tags: ["vue", "nuxt"],
    liveUrl: "https://demo.samith.dev",
    isExternal: true,
    sourceUrl: "https://github.com/samithseu/demo-app",
    language: "TypeScript",
  };

  it("returns a 64-character lowercase hex SHA-256 digest", async () => {
    const hash = await computeProjectsHash([baseProject]);
    assert.match(hash, /^[a-f0-9]{64}$/);
  });

  it("is deterministic across object key order and ignores extra properties", async () => {
    const reorderedWithExtra = {
      extra: "ignored",
      language: baseProject.language,
      sourceUrl: baseProject.sourceUrl,
      isExternal: baseProject.isExternal,
      liveUrl: baseProject.liveUrl,
      tags: [...baseProject.tags],
      description: baseProject.description,
      title: baseProject.title,
      id: baseProject.id,
    };

    const h1 = await computeProjectsHash([baseProject]);
    const h2 = await computeProjectsHash([reorderedWithExtra]);
    assert.equal(h1, h2);
  });

  it("changes when any ProjectItem field or array order changes", async () => {
    const baseHash = await computeProjectsHash([baseProject]);
    const mutations = [
      { ...baseProject, id: 2 },
      { ...baseProject, title: "other-app" },
      { ...baseProject, description: "Updated description" },
      { ...baseProject, tags: ["nuxt", "vue"] },
      { ...baseProject, liveUrl: "https://other.samith.dev" },
      { ...baseProject, isExternal: false },
      { ...baseProject, sourceUrl: null },
      { ...baseProject, language: "JavaScript" },
    ];

    for (const mutated of mutations) {
      assert.notEqual(await computeProjectsHash([mutated]), baseHash);
    }

    const second = { ...baseProject, id: 99, title: "second-app" };
    assert.notEqual(
      await computeProjectsHash([baseProject, second]),
      await computeProjectsHash([second, baseProject]),
    );
  });

  it("handles empty, non-array, null elements, and non-array tags defensively", async () => {
    const emptyHash = await computeProjectsHash([]);
    assert.equal(await computeProjectsHash(null), emptyHash);
    assert.equal(await computeProjectsHash(undefined), emptyHash);
    assert.equal(await computeProjectsHash("not-an-array"), emptyHash);

    const withNulls = await computeProjectsHash([null, { ...baseProject, tags: "invalid" }]);
    const normalizedNulls = await computeProjectsHash([null, { ...baseProject, tags: [] }]);
    assert.match(withNulls, /^[a-f0-9]{64}$/);
    assert.equal(withNulls, normalizedNulls);
  });
});
