import test from "node:test";
import assert from "node:assert/strict";
import { createToaster } from "../src/index.mjs";

function createMockDocument() {
  class MockElement {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.children = [];
      this.attrs = {};
      this.listeners = {};
      this.parentNode = null;
      this._text = "";
      this.style = { setProperty: () => {} };
      this.classList = {
        set: new Set(),
        add: (...c) => c.forEach((x) => this.classList.set.add(x)),
        remove: (...c) => c.forEach((x) => this.classList.set.delete(x)),
        contains: (c) => this.classList.set.has(c),
      };
    }
    set className(v) {
      this.classList.set = new Set(String(v).split(/\s+/).filter(Boolean));
    }
    get className() {
      return [...this.classList.set].join(" ");
    }
    set textContent(v) {
      this._text = String(v);
    }
    get textContent() {
      return this._text + this.children.map((c) => c.textContent).join("");
    }
    setAttribute(k, v) {
      this.attrs[k] = String(v);
    }
    getAttribute(k) {
      return this.attrs[k] ?? null;
    }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i !== -1) {
        this.children.splice(i, 1);
        child.parentNode = null;
      }
      return child;
    }
    addEventListener(type, fn) {
      this.listeners[type] = this.listeners[type] || [];
      this.listeners[type].push(fn);
    }
    click() {
      (this.listeners.click || []).forEach((fn) => fn());
    }
    dispatch(type) {
      (this.listeners[type] || []).forEach((fn) => fn());
    }
    get isConnected() {
      return this.parentNode !== null;
    }
  }

  const body = new MockElement("body");
  body.parentNode = { dummy: true };
  const docListeners = {};
  return {
    body,
    documentElement: body,
    createElement: (tag) => new MockElement(tag),
    createElementNS: (_ns, tag) => new MockElement(tag),
    addEventListener: (type, fn) => {
      docListeners[type] = docListeners[type] || [];
      docListeners[type].push(fn);
    },
    removeEventListener: (type, fn) => {
      if (!docListeners[type]) return;
      docListeners[type] = docListeners[type].filter((f) => f !== fn);
    },
    dispatchKeydown: (key) => {
      (docListeners.keydown || []).forEach((fn) => fn({ key }));
    },
  };
}

test("creates accessible status/alert toasts and escapes XSS via textContent", () => {
  const doc = createMockDocument();
  const toast = createToaster({ document: doc, duration: 0 });

  const id1 = toast.success("<script>alert(1)</script>", { title: "Saved" });
  const id2 = toast.error("Failed to save");
  assert.equal(toast.size, 2);

  const region = doc.body.children[0];
  assert.equal(region.children.length, 2);
  const t1 = region.children[0];
  const t2 = region.children[1];

  assert.equal(t1.getAttribute("role"), "status");
  assert.equal(t1.getAttribute("aria-live"), "polite");
  assert.equal(t2.getAttribute("role"), "alert");
  assert.equal(t2.getAttribute("aria-live"), "assertive");
  assert.ok(t1.textContent.includes("<script>alert(1)</script>"));
  assert.ok(id1 !== id2);
  toast.destroy();
});

test("enforces maxVisible stack limit and dismiss/clear", () => {
  const doc = createMockDocument();
  const dismissed = [];
  const toast = createToaster({
    document: doc,
    duration: 0,
    maxVisible: 2,
    onDismiss: (id) => dismissed.push(id),
  });

  const a = toast.info("One");
  const b = toast.info("Two");
  const c = toast.info("Three");

  assert.equal(toast.size, 2);
  assert.deepEqual(dismissed, [a]);
  assert.equal(toast.dismiss(b), true);
  assert.equal(toast.dismiss("missing"), false);
  assert.equal(toast.size, 1);

  toast.clear();
  assert.equal(toast.size, 0);
  assert.deepEqual(dismissed, [a, b, c]);
  toast.destroy();
});

test("handles action button callbacks and position/theme updates", () => {
  const doc = createMockDocument();
  const toast = createToaster({ document: doc, duration: 0, position: "top-right", theme: "light" });
  let clicked = 0;

  toast.warning("Archived item", {
    action: {
      label: "Undo",
      onClick: () => { clicked++; },
    },
  });

  const region = doc.body.children[0];
  assert.equal(region.getAttribute("data-vt-pos"), "top-right");
  assert.equal(region.getAttribute("data-vt-theme"), "light");

  const toastEl = region.children[0];
  const actionsEl = toastEl.children[2];
  const actionBtn = actionsEl.children[0];
  actionBtn.click();

  assert.equal(clicked, 1);
  assert.equal(toast.size, 0);

  toast.setPosition("bottom-left");
  toast.setTheme("midnight");
  assert.equal(region.getAttribute("data-vt-pos"), "bottom-left");
  assert.equal(region.getAttribute("data-vt-theme"), "midnight");
  toast.setTheme("sunset");
  assert.equal(region.getAttribute("data-vt-theme"), "sunset");
  toast.setTheme("ocean");
  assert.equal(region.getAttribute("data-vt-theme"), "ocean");
  toast.setTheme("minimal");
  assert.equal(region.getAttribute("data-vt-theme"), "minimal");
  toast.destroy();
});

test("dismisses newest toast on Escape key and cleans up listener on destroy", () => {
  const doc = createMockDocument();
  const toast = createToaster({ document: doc, duration: 0 });
  toast.info("First");
  toast.info("Second");
  assert.equal(toast.size, 2);

  doc.dispatchKeydown("Escape");
  assert.equal(toast.size, 1);

  toast.destroy();
  assert.equal(toast.size, 0);
});

test("supports sound option and setSound without AudioContext", () => {
  const doc = createMockDocument();
  const toast = createToaster({ document: doc, duration: 0, sound: true });
  toast.success("Chime test");
  assert.equal(toast.size, 1);
  assert.equal(toast.setSound(false), false);
  assert.equal(toast.setSound(true), true);
  toast.destroy();
});

test("pauseOnHover clears prior timer on resume and ignores events after dismiss", () => {
  const doc = createMockDocument();
  const scheduled = [];
  const cleared = [];
  const origSetTimeout = globalThis.setTimeout;
  const origClearTimeout = globalThis.clearTimeout;
  let fakeId = 1000;

  globalThis.setTimeout = (fn, ms) => {
    const handle = ++fakeId;
    scheduled.push({ handle, ms });
    return handle;
  };
  globalThis.clearTimeout = (handle) => {
    cleared.push(handle);
  };

  try {
    const toast = createToaster({ document: doc, duration: 4000, pauseOnHover: true });
    const id = toast.info("Hover test");
    const toastEl = doc.body.children[0].children[0];

    // Initial auto-dismiss timer scheduled
    assert.equal(scheduled.filter((t) => t.ms === 4000).length, 1);
    const firstHandle = scheduled[0].handle;

    // Duplicate mouseleave/focusout clears the previous timer before scheduling a new one
    toastEl.dispatch("mouseleave");
    assert.ok(cleared.includes(firstHandle));
    assert.equal(scheduled.filter((t) => t.ms === 4000).length, 2);
    const secondHandle = scheduled[1].handle;

    toastEl.dispatch("focusout");
    assert.ok(cleared.includes(secondHandle));
    assert.equal(scheduled.filter((t) => t.ms === 4000).length, 3);
    const thirdHandle = scheduled[2].handle;

    // Dismissing cancels the active timer and ignores subsequent mouseleave/focusout
    assert.equal(toast.dismiss(id), true);
    assert.ok(cleared.includes(thirdHandle));
    const countBefore = scheduled.filter((t) => t.ms === 4000).length;
    toastEl.dispatch("mouseleave");
    toastEl.dispatch("focusout");
    assert.equal(scheduled.filter((t) => t.ms === 4000).length, countBefore);
    toast.destroy();

    // destroy() clears pending 230ms leave-animation timers
    const leaveHandles = scheduled.filter((t) => t.ms === 230).map((t) => t.handle);
    assert.ok(leaveHandles.length > 0);
    assert.ok(leaveHandles.every((h) => cleared.includes(h)));
  } finally {
    globalThis.setTimeout = origSetTimeout;
    globalThis.clearTimeout = origClearTimeout;
  }
});

test("rebinds Escape listener when toaster is reused after destroy()", () => {
  const doc = createMockDocument();
  const toast = createToaster({ document: doc, duration: 0 });

  toast.info("First");
  toast.destroy();
  assert.equal(toast.size, 0);

  toast.info("After destroy");
  assert.equal(toast.size, 1);
  doc.dispatchKeydown("Escape");
  assert.equal(toast.size, 0);
  toast.destroy();
});
