import assert from "node:assert/strict";
import { describe, it } from "node:test";
import vm from "node:vm";
import zlib from "node:zlib";
import {
  buildHomeEnhanceScript,
  getProjectsSignature,
  isSafeProjectUrl,
} from "../shared/utils/home-enhance.mjs";

function makeProject(overrides = {}) {
  return {
    id: 1,
    title: "demo-app",
    description: "Demo description",
    tags: ["vue", "nuxt"],
    liveUrl: "https://demo.samith.dev",
    isExternal: true,
    sourceUrl: "https://github.com/samithseu/demo-app",
    language: "TypeScript",
    ...overrides,
  };
}

class FakeElement {
  constructor(tagName) {
    this.tagName = String(tagName).toUpperCase();
    this.className = "";
    this.textContent = "";
    this.attributes = new Map();
    this.dataset = {};
    this.children = [];
  }

  setAttribute(name, value) {
    const str = String(value);
    this.attributes.set(name, str);
    if (name.startsWith("data-")) {
      const key = name
        .slice(5)
        .replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
      this.dataset[key] = str;
    }
  }

  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }

  removeAttribute(name) {
    this.attributes.delete(name);
    if (name.startsWith("data-")) {
      const key = name
        .slice(5)
        .replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
      delete this.dataset[key];
    }
  }

  append(...nodes) {
    this.children.push(...nodes);
  }

  appendChild(node) {
    this.children.push(node);
    return node;
  }

  replaceChildren(...nodes) {
    this.children = [...nodes];
  }

  closest(selector) {
    if (selector === "[data-copy-email]" && this.attributes.has("data-copy-email")) {
      return this;
    }
    if (selector === "[data-email-link]" && this.attributes.has("data-email-link")) {
      return this;
    }
    return null;
  }

  querySelector(selector) {
    if (selector === "[data-projects-list]") {
      return this._list ?? null;
    }
    if (selector === "[data-projects-count]") {
      return this._count ?? null;
    }
    return null;
  }
}

function collectNodes(root, predicate, out = []) {
  if (!root || typeof root !== "object") return out;
  if (predicate(root)) out.push(root);
  if (Array.isArray(root.children)) {
    for (const child of root.children) {
      collectNodes(child, predicate, out);
    }
  }
  return out;
}

function createHarness({
  initialSig = "",
  readyState = "loading",
  fetchImpl = async () => ({ ok: false, json: async () => null }),
  clipboardImpl = undefined,
} = {}) {
  const emailLink = new FakeElement("a");
  emailLink.setAttribute("data-email-link", "");
  emailLink.setAttribute("data-email-user", "contact");
  emailLink.setAttribute("data-email-host", "samith.dev");
  emailLink.textContent = "contact [at] samith.dev";

  const copyBtn = new FakeElement("button");
  copyBtn.setAttribute("data-copy-email", "");
  copyBtn.textContent = "copy";

  const copyStatus = new FakeElement("span");
  copyStatus.setAttribute("data-copy-status", "");
  copyStatus.textContent = "";

  const countBadge = new FakeElement("span");
  countBadge.setAttribute("data-projects-count", "");
  countBadge.setAttribute("data-empty", "true");

  let replaceChildrenCalls = 0;
  const projectsList = new FakeElement("div");
  projectsList.setAttribute("data-projects-list", "");
  const origReplace = projectsList.replaceChildren.bind(projectsList);
  projectsList.replaceChildren = (...nodes) => {
    replaceChildrenCalls += 1;
    origReplace(...nodes);
  };

  const projectsSection = new FakeElement("section");
  projectsSection.dataset.projectsSig = initialSig;
  projectsSection._list = projectsList;
  projectsSection._count = countBadge;

  const docListeners = new Map();
  const winListeners = new Map();
  const timers = [];

  const fakeDocument = {
    readyState,
    createElement: (tag) => new FakeElement(tag),
    createDocumentFragment: () => ({
      children: [],
      append(...nodes) {
        this.children.push(...nodes);
      },
    }),
    getElementById: (id) => (id === "projects" ? projectsSection : null),
    querySelector: (selector) => {
      if (selector === "[data-email-link]") return emailLink;
      if (selector === "[data-copy-status]") return copyStatus;
      return null;
    },
    addEventListener: (event, fn) => {
      docListeners.set(event, fn);
    },
  };

  const fakeWindow = {
    addEventListener: (event, fn) => {
      winListeners.set(event, fn);
    },
  };

  const context = {
    window: fakeWindow,
    document: fakeDocument,
    navigator: clipboardImpl === undefined ? {} : { clipboard: clipboardImpl },
    fetch: fetchImpl,
    URL,
    AbortController,
    setTimeout: (fn, ms) => {
      const id = timers.length + 1;
      timers.push({ id, fn, ms, cleared: false });
      return id;
    },
    clearTimeout: (id) => {
      const found = timers.find((item) => item.id === id);
      if (found) found.cleared = true;
    },
  };

  vm.createContext(context);
  const script = buildHomeEnhanceScript();
  vm.runInContext(script, context);

  return {
    context,
    script,
    emailLink,
    copyBtn,
    copyStatus,
    countBadge,
    projectsList,
    projectsSection,
    timers,
    getReplaceChildrenCalls: () => replaceChildrenCalls,
    click: (target) => docListeners.get("click")?.({ target }),
    fireLoad: () => winListeners.get("load")?.(),
    runTimers: (msFilter) => {
      const pending = timers.filter(
        (t) => !t.cleared && (msFilter === undefined || t.ms === msFilter),
      );
      for (const timer of pending) {
        timer.cleared = true;
        timer.fn();
      }
    },
  };
}

const flushAsync = async () => {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
};

describe("getProjectsSignature", () => {
  it("returns deterministic count:hex16 format", () => {
    const a = getProjectsSignature([makeProject()]);
    const b = getProjectsSignature([makeProject()]);
    assert.match(a, /^1:[a-f0-9]{16}$/);
    assert.equal(a, b);
  });

  it("caps at 100 items and filters entries without non-empty string title", () => {
    const valid = Array.from({ length: 105 }, (_, i) =>
      makeProject({ id: i + 1, title: `proj-${i + 1}` }),
    );
    const first100 = valid.slice(0, 100);
    assert.equal(getProjectsSignature(valid), getProjectsSignature(first100));

    const noisy = [
      null,
      {},
      makeProject({ title: "   " }),
      makeProject({ title: 123 }),
      makeProject({ id: 42, title: "kept" }),
    ];
    assert.equal(
      getProjectsSignature(noisy),
      getProjectsSignature([makeProject({ id: 42, title: "kept" })]),
    );
    assert.equal(getProjectsSignature(null), "0:" + getProjectsSignature([]).split(":")[1]);
  });

  it("changes on every rendered field including unicode, quotes, tags[0], null description, sourceUrl: null, and liveUrl '/'", () => {
    const base = makeProject();
    const baseSig = getProjectsSignature([base]);
    const mutations = [
      makeProject({ id: 2 }),
      makeProject({ title: 'quoted "🚀" title' }),
      makeProject({ description: null }),
      makeProject({ language: null, tags: ["astro"] }),
      makeProject({ liveUrl: "/", isExternal: false }),
      makeProject({ isExternal: false }),
      makeProject({ sourceUrl: null }),
    ];
    for (const mutated of mutations) {
      assert.notEqual(getProjectsSignature([mutated]), baseSig);
    }
  });
});

describe("isSafeProjectUrl", () => {
  it("accepts valid http/https URLs and root '/' only when allowRoot is true", () => {
    assert.equal(isSafeProjectUrl("https://demo.samith.dev"), true);
    assert.equal(isSafeProjectUrl("http://localhost:3000/app"), true);
    assert.equal(isSafeProjectUrl("/"), false);
    assert.equal(isSafeProjectUrl("/", { allowRoot: true }), true);
  });

  it("rejects unsafe schemes, control chars, malformed URLs, protocol-relative, and relative paths", () => {
    const bad = [
      "",
      "   ",
      null,
      undefined,
      123,
      "https://",
      "https://example.com/\npath",
      "https://example.com/\u0000",
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "ftp://example.com/file",
      "//evil.example/app",
      "/about",
      "projects/demo",
    ];
    for (const candidate of bad) {
      assert.equal(isSafeProjectUrl(candidate), false, `expected false for ${String(candidate)}`);
      assert.equal(
        isSafeProjectUrl(candidate, { allowRoot: true }),
        false,
        `expected false (allowRoot) for ${String(candidate)}`,
      );
    }
  });
});

describe("buildHomeEnhanceScript", () => {
  it("emits valid compact JS with no </script breakout and idempotency guard", () => {
    const script = buildHomeEnhanceScript();
    const rawBytes = Buffer.byteLength(script, "utf8");
    const gzipBytes = zlib.gzipSync(script).length;
    assert.doesNotThrow(() => new Function(script));
    assert.equal(/<\/script/i.test(script), false);
    assert.ok(rawBytes < 5000, `expected < 5000 raw bytes, got ${rawBytes}`);
    assert.ok(gzipBytes < 2500, `expected < 2500 gzip bytes, got ${gzipBytes}`);
    assert.ok(script.includes("__samithEnhanced"));
  });

  it("upgrades email link on load and sets mailto on early click before load", () => {
    const h = createHarness();
    h.click(h.emailLink);
    assert.equal(h.emailLink.getAttribute("href"), "mailto:contact@samith.dev");

    h.emailLink.removeAttribute("href");
    h.fireLoad();
    assert.equal(h.emailLink.getAttribute("href"), "mailto:contact@samith.dev");
    assert.equal(h.emailLink.getAttribute("aria-label"), "Send email to contact@samith.dev");
    assert.equal(h.emailLink.textContent, "contact@samith.dev");
  });

  it("copies email, updates status and data-copied, and resets after 2s", async () => {
    let copiedText = "";
    const h = createHarness({
      clipboardImpl: {
        writeText: async (text) => {
          copiedText = text;
        },
      },
    });
    h.click(h.copyBtn);
    await flushAsync();

    assert.equal(copiedText, "contact@samith.dev");
    assert.equal(h.copyBtn.dataset.copied, "true");
    assert.equal(h.copyBtn.textContent, "copied!");
    assert.equal(h.copyStatus.textContent, "Email address copied to clipboard");

    h.runTimers(2000);
    assert.equal(h.copyBtn.dataset.copied, undefined);
    assert.equal(h.copyBtn.textContent, "copy");
    assert.equal(h.copyStatus.textContent, "");
  });

  it("is a safe no-op when navigator.clipboard is missing or writeText rejects", async () => {
    const missing = createHarness({ clipboardImpl: undefined });
    assert.doesNotThrow(() => missing.click(missing.copyBtn));
    await flushAsync();
    assert.equal(missing.copyBtn.dataset.copied, undefined);

    const failing = createHarness({
      clipboardImpl: {
        writeText: async () => {
          throw new Error("denied");
        },
      },
    });
    assert.doesNotThrow(() => failing.click(failing.copyBtn));
    await flushAsync();
    assert.equal(failing.copyBtn.dataset.copied, undefined);
    assert.equal(failing.copyBtn.textContent, "copy");
  });

  it("skips all DOM writes when API payload signature matches server signature", async () => {
    const items = [makeProject()];
    const h = createHarness({
      initialSig: getProjectsSignature(items),
      readyState: "complete",
      fetchImpl: async () => ({
        ok: true,
        json: async () => items,
      }),
    });
    h.runTimers(0);
    await flushAsync();
    assert.equal(h.getReplaceChildrenCalls(), 0);
  });

  it("patches changed payload safely, strips unsafe URLs, and never renders Source for private demos", async () => {
    const payload = [
      null,
      makeProject({
        id: 1,
        title: "public-app",
        liveUrl: "https://public.example.com",
        sourceUrl: "https://github.com/samithseu/public-app",
      }),
      makeProject({
        id: 2,
        title: "private-demo",
        liveUrl: "https://private.example.com",
        sourceUrl: null,
      }),
      makeProject({
        id: 3,
        title: "unsafe-app",
        liveUrl: "javascript:alert(1)",
        sourceUrl: "data:text/html,hi",
      }),
    ];

    const h = createHarness({
      initialSig: "0:0000000000000000",
      readyState: "complete",
      fetchImpl: async () => ({
        ok: true,
        json: async () => payload,
      }),
    });
    h.runTimers(0);
    await flushAsync();

    assert.equal(h.getReplaceChildrenCalls(), 1);
    assert.equal(h.countBadge.textContent, "3 projects");
    assert.equal(h.countBadge.getAttribute("data-empty"), null);
    assert.equal(h.projectsSection.dataset.projectsSig, getProjectsSignature(payload));

    const allArticles = h.projectsList.children[0].children;
    assert.equal(allArticles.length, 3);

    const publicLinks = collectNodes(allArticles[0], (n) => n.tagName === "A");
    assert.equal(publicLinks.some((a) => a.textContent === "Source"), true);
    assert.equal(publicLinks.some((a) => a.textContent === "Live Demo"), true);

    const privateLinks = collectNodes(allArticles[1], (n) => n.tagName === "A");
    assert.equal(privateLinks.some((a) => a.textContent === "Source"), false);
    assert.equal(privateLinks.some((a) => a.textContent === "Live Demo"), true);

    const unsafeLinks = collectNodes(allArticles[2], (n) => n.tagName === "A");
    assert.equal(unsafeLinks.length, 0);
  });

  it("preserves prerendered DOM on network error, HTTP 500, malformed JSON, or empty array", async () => {
    const cases = [
      async () => {
        throw new Error("offline");
      },
      async () => ({ ok: false, status: 500, json: async () => [] }),
      async () => ({
        ok: true,
        json: async () => {
          throw new Error("bad json");
        },
      }),
      async () => ({ ok: true, json: async () => [] }),
    ];

    for (const fetchImpl of cases) {
      const h = createHarness({
        initialSig: "1:deadbeefdeadbeef",
        readyState: "complete",
        fetchImpl,
      });
      h.runTimers(0);
      await flushAsync();
      assert.equal(h.getReplaceChildrenCalls(), 0);
      assert.equal(h.projectsSection.dataset.projectsSig, "1:deadbeefdeadbeef");
    }
  });
});
