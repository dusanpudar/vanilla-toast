const VALID_TYPES = new Set(["info", "success", "warning", "error"]);
const VALID_POSITIONS = new Set([
  "top-right",
  "top-left",
  "top-center",
  "bottom-right",
  "bottom-left",
  "bottom-center",
]);
const VALID_THEMES = new Set(["graphite", "midnight", "light"]);

export function createToaster(initialOptions = {}) {
  const doc = initialOptions.document || (typeof document !== "undefined" ? document : null);
  const config = {
    position: VALID_POSITIONS.has(initialOptions.position) ? initialOptions.position : "bottom-right",
    theme: VALID_THEMES.has(initialOptions.theme) ? initialOptions.theme : "graphite",
    duration: Number.isFinite(initialOptions.duration) ? Math.max(0, initialOptions.duration) : 4000,
    maxVisible: Number.isFinite(initialOptions.maxVisible) ? Math.max(1, initialOptions.maxVisible) : 5,
    pauseOnHover: initialOptions.pauseOnHover !== false,
    dismissOnEscape: initialOptions.dismissOnEscape !== false,
    onDismiss: typeof initialOptions.onDismiss === "function" ? initialOptions.onDismiss : null,
  };

  let seq = 0;
  let region = null;
  const active = new Map();

  function onKeyDown(e) {
    if (e.key === "Escape" && active.size > 0) {
      const latestId = [...active.keys()].pop();
      if (latestId) dismiss(latestId);
    }
  }

  if (doc && config.dismissOnEscape && typeof doc.addEventListener === "function") {
    doc.addEventListener("keydown", onKeyDown);
  }

  function ensureRegion() {
    if (!doc) throw new Error("vanilla-toast requires a DOM document");
    if (region && region.isConnected !== false) return region;
    region = doc.createElement("section");
    region.className = "vt-region";
    region.setAttribute("aria-label", "Notifications");
    region.setAttribute("data-vt-pos", config.position);
    region.setAttribute("data-vt-theme", config.theme);
    (doc.body || doc.documentElement).appendChild(region);
    return region;
  }

  function dismiss(id) {
    const entry = active.get(id);
    if (!entry) return false;
    active.delete(id);
    if (entry.timer) clearTimeout(entry.timer);
    entry.el.classList.remove("is-visible");
    entry.el.classList.add("is-leaving");
    const remove = () => {
      if (entry.el.parentNode) entry.el.parentNode.removeChild(entry.el);
    };
    setTimeout(remove, 190);
    if (config.onDismiss) config.onDismiss(id);
    return true;
  }

  function clear() {
    for (const id of [...active.keys()]) dismiss(id);
  }

  function setPosition(pos) {
    if (!VALID_POSITIONS.has(pos)) return config.position;
    config.position = pos;
    if (region) region.setAttribute("data-vt-pos", pos);
    return pos;
  }

  function setTheme(theme) {
    if (!VALID_THEMES.has(theme)) return config.theme;
    config.theme = theme;
    if (region) region.setAttribute("data-vt-theme", theme);
    return theme;
  }

  function show(input, opts = {}) {
    const options = typeof input === "string" ? { ...opts, message: input } : { ...(input || {}) };
    const type = VALID_TYPES.has(options.type) ? options.type : "info";
    const duration = Number.isFinite(options.duration) ? Math.max(0, options.duration) : config.duration;
    const host = ensureRegion();

    while (active.size >= config.maxVisible) {
      const oldestId = active.keys().next().value;
      dismiss(oldestId);
    }

    const id = `vt-${++seq}`;
    const el = doc.createElement("div");
    el.className = "vt-toast";
    el.setAttribute("data-vt-type", type);
    el.setAttribute("role", type === "error" || type === "warning" ? "alert" : "status");
    el.setAttribute("aria-live", type === "error" || type === "warning" ? "assertive" : "polite");
    el.setAttribute("aria-atomic", "true");

    const dot = doc.createElement("span");
    dot.className = "vt-dot";
    dot.setAttribute("aria-hidden", "true");

    const body = doc.createElement("div");
    body.className = "vt-body";

    if (options.title) {
      const titleEl = doc.createElement("p");
      titleEl.className = "vt-title";
      titleEl.textContent = String(options.title);
      body.appendChild(titleEl);
    }

    if (options.message) {
      const msgEl = doc.createElement("p");
      msgEl.className = "vt-message";
      msgEl.textContent = String(options.message);
      body.appendChild(msgEl);
    }

    const actions = doc.createElement("div");
    actions.className = "vt-actions";

    if (options.action && typeof options.action.onClick === "function" && options.action.label) {
      const actBtn = doc.createElement("button");
      actBtn.type = "button";
      actBtn.className = "vt-action";
      actBtn.textContent = String(options.action.label);
      actBtn.addEventListener("click", () => {
        options.action.onClick(id);
        if (options.action.dismissOnClick !== false) dismiss(id);
      });
      actions.appendChild(actBtn);
    }

    if (options.dismissible !== false) {
      const closeBtn = doc.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "vt-close";
      closeBtn.setAttribute("aria-label", "Dismiss notification");
      closeBtn.textContent = "×";
      closeBtn.addEventListener("click", () => dismiss(id));
      actions.appendChild(closeBtn);
    }

    el.appendChild(dot);
    el.appendChild(body);
    el.appendChild(actions);
    host.appendChild(el);

    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => el.classList.add("is-visible"));
    } else {
      el.classList.add("is-visible");
    }

    const entry = { el, timer: null };
    const startTimer = () => {
      if (duration <= 0) return;
      entry.timer = setTimeout(() => dismiss(id), duration);
    };
    const pauseTimer = () => {
      if (entry.timer) {
        clearTimeout(entry.timer);
        entry.timer = null;
      }
    };

    if (config.pauseOnHover && duration > 0) {
      el.addEventListener("mouseenter", pauseTimer);
      el.addEventListener("mouseleave", startTimer);
      el.addEventListener("focusin", pauseTimer);
      el.addEventListener("focusout", startTimer);
    }

    active.set(id, entry);
    startTimer();
    return id;
  }

  function destroy() {
    clear();
    if (doc && config.dismissOnEscape && typeof doc.removeEventListener === "function") {
      doc.removeEventListener("keydown", onKeyDown);
    }
    if (region && region.parentNode) region.parentNode.removeChild(region);
    region = null;
  }

  return {
    show,
    info: (msg, opts) => show(msg, { ...opts, type: "info" }),
    success: (msg, opts) => show(msg, { ...opts, type: "success" }),
    warning: (msg, opts) => show(msg, { ...opts, type: "warning" }),
    error: (msg, opts) => show(msg, { ...opts, type: "error" }),
    dismiss,
    clear,
    setPosition,
    setTheme,
    destroy,
    get size() {
      return active.size;
    },
  };
}
