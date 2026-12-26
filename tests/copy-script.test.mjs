import assert from "node:assert/strict";
import { describe, it } from "node:test";
import vm from "node:vm";
import { buildCopyScript } from "../app/utils/copy-script.ts";

class FakeElement {
  constructor({ dataset = {}, textContent = "", attrs = {} } = {}) {
    this.dataset = { ...dataset };
    this.textContent = textContent;
    this.innerText = textContent;
    this.attrs = { ...attrs };
    this.disabled = false;
    this.nextElementSibling = null;
  }
  getAttribute(k) { return this.attrs[k] ?? null; }
  closest(sel) { return sel === 'button[command="--copy"]' && this.attrs.command === "--copy" ? this : null; }
}

function runScript({ commandEvent = true, writeText = async () => {}, hasClipboard = true, anchorText = "contact@samith.dev" } = {}) {
  const listeners = new Map();
  const timers = [];
  const status = new FakeElement();
  const btn = new FakeElement({ dataset: { copyUser: "contact", copyHost: "samith.dev" }, textContent: "copy", attrs: { command: "--copy", commandfor: "contact-email" } });
  btn.nextElementSibling = status;
  const anchor = new FakeElement({ textContent: anchorText });

  const document = {
    addEventListener: (type, fn, capture) => listeners.set(type, { fn, capture }),
    getElementById: (id) => (id === "contact-email" ? anchor : null),
  };
  const window = commandEvent ? { CommandEvent: function CommandEvent() {} } : {};
  const ctx = {
    window,
    document,
    Element: FakeElement,
    navigator: hasClipboard ? { clipboard: { writeText } } : {},
    requestAnimationFrame: (fn) => fn(),
    setTimeout: (fn, ms) => { const entry = { fn, ms, cleared: false }; timers.push(entry); return entry; },
    clearTimeout: (entry) => { if (entry) entry.cleared = true; },
  };
  const code = buildCopyScript();
  vm.runInNewContext(code, ctx);
  vm.runInNewContext(code, ctx); // idempotency check
  return { listeners, timers, btn, status, anchor, code };
}

const flush = () => new Promise((r) => setImmediate(r));

describe("buildCopyScript", () => {
  it("emits valid compact JS under 1024 bytes without </script and guards re-init", () => {
    const code = buildCopyScript();
    assert.ok(new Function(code));
    assert.ok(Buffer.byteLength(code) < 1024, `expected <1024 bytes, got ${Buffer.byteLength(code)}`);
    assert.equal(code.toLowerCase().includes("</script"), false);
    assert.ok(code.includes("__copyInit"));
  });

  it("uses capture-phase CommandEvent and copies from data-copy-* over obfuscated anchor text", async () => {
    const copied = [];
    const { listeners, timers, btn, status, anchor } = runScript({
      commandEvent: true,
      anchorText: "[email protected]",
      writeText: async (t) => copied.push(t),
    });
    assert.equal(listeners.get("command").capture, true);
    assert.equal(listeners.has("click"), false);
    listeners.get("command").fn({ command: "--copy", source: btn, target: anchor });
    await flush();
    assert.deepEqual(copied, ["contact@samith.dev"]);
    assert.equal(btn.dataset.copied, "true");
    assert.equal(btn.textContent, "copied!");
    assert.equal(status.textContent, "Copied");
    assert.equal(btn.disabled, false);
    timers.at(-1).fn();
    assert.equal(btn.dataset.copied, undefined);
    assert.equal(btn.textContent, "copy");
    assert.equal(status.textContent, "");
  });

  it("falls back to single click listener when CommandEvent is absent", async () => {
    const copied = [];
    const { listeners, btn } = runScript({
      commandEvent: false,
      writeText: async (t) => copied.push(t),
    });
    assert.equal(listeners.has("command"), false);
    assert.equal(listeners.has("click"), true);
    listeners.get("click").fn({ defaultPrevented: false, target: btn });
    await flush();
    assert.deepEqual(copied, ["contact@samith.dev"]);
    assert.equal(btn.dataset.copied, "true");
  });

  it("shows failed state when clipboard is missing or writeText rejects", async () => {
    for (const opts of [
      { hasClipboard: false },
      { writeText: async () => { throw new Error("denied"); } },
    ]) {
      const { listeners, btn, status, anchor } = runScript(opts);
      listeners.get("command").fn({ command: "--copy", source: btn, target: anchor });
      await flush();
      assert.equal(btn.dataset.failed, "true");
      assert.equal(btn.dataset.copied, undefined);
      assert.equal(btn.textContent, "failed");
      assert.equal(status.textContent, "Copy failed");
      assert.equal(btn.disabled, false);
    }
  });

  it("clears previous timer and toggles NBSP on repeat copy announcements", async () => {
    const { listeners, timers, btn, status, anchor } = runScript();
    const fire = () => listeners.get("command").fn({ command: "--copy", source: btn, target: anchor });
    fire();
    await flush();
    assert.equal(status.textContent, "Copied");
    fire();
    await flush();
    assert.equal(timers[0].cleared, true);
    assert.equal(status.textContent, "Copied\u00A0");
  });
});
