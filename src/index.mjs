const SVG_NS = "http://www.w3.org/2000/svg";
const VALID_TYPES = new Set(["info", "success", "warning", "error"]);
const VALID_POSITIONS = new Set([
  "top-right",
  "top-left",
  "top-center",
  "bottom-right",
  "bottom-left",
  "bottom-center",
]);
const VALID_THEMES = new Set(["graphite", "midnight", "light", "sunset", "ocean", "minimal"]);

const ICON_PATHS = {
  info: ["M12 11v5", "M12 7.5h.01"],
  success: ["M5.5 12.5l4.2 4.2L18.5 7.5"],
  warning: ["M12 7.5v5.5", "M12 16.5h.01"],
  error: ["M16.5 7.5l-9 9", "M7.5 7.5l9 9"],
};

const CHIMES = {
  info: [[523.25, 0, 0.11]],
  success: [[523.25, 0, 0.09], [659.25, 0.07, 0.14]],
  warning: [[440, 0, 0.09], [392, 0.08, 0.14]],
  error: [[329.63, 0, 0.1], [246.94, 0.09, 0.16]],
};

let sharedAudioCtx = null;

function playChime(type) {
  try {
    const AudioCtx = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === "suspended" && typeof sharedAudioCtx.resume === "function") {
      sharedAudioCtx.resume().catch(() => {});
    }
    const notes = CHIMES[type] || CHIMES.info;
    const now = sharedAudioCtx.currentTime;
    for (const [freq, offset, dur] of notes) {
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.04, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.02);
    }
  } catch (e) { /* audio blocked or unsupported */ }
}

function createIcon(doc, type) {
  const badge = doc.createElement("span");
  badge.className = "vt-icon-badge";
  badge.setAttribute("aria-hidden", "true");
  if (typeof doc.createElementNS !== "function") return badge;

  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "vt-icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.6");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");

  for (const d of ICON_PATHS[type] || ICON_PATHS.info) {
    const path = doc.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  }
  badge.appendChild(svg);
  return badge;
}

export function createToaster(initialOptions = {}) {
  const doc = initialOptions.document || (typeof document !== "undefined" ? document : null);
  const config = {
    position: VALID_POSITIONS.has(initialOptions.position) ? initialOptions.position : "bottom-right",
    theme: VALID_THEMES.has(initialOptions.theme) ? initialOptions.theme : "graphite",
    duration: Number.isFinite(initialOptions.duration) ? Math.max(0, initialOptions.duration) : 4000,
    maxVisible: Number.isFinite(initialOptions.maxVisible) ? Math.max(1, initialOptions.maxVisible) : 5,
    pauseOnHover: initialOptions.pauseOnHover !== false,
    dismissOnEscape: initialOptions.dismissOnEscape !== false,
    sound: Boolean(initialOptions.sound),
    onDismiss: typeof initialOptions.onDismiss === "function" ? initialOptions.onDismiss : null,
  };

  let seq = 0;
  let region = null;
  let keyBound = false;
  const active = new Map();
  const leaveTimers = new Set();

  function onKeyDown(e) {
    if (e.key === "Escape" && active.size > 0) {
      const latestId = [...active.keys()].pop();
      if (latestId) dismiss(latestId);
    }
  }

  function bindKeyListener() {
    if (!keyBound && doc && config.dismissOnEscape && typeof doc.addEventListener === "function") {
      doc.addEventListener("keydown", onKeyDown);
      keyBound = true;
    }
  }

  function ensureRegion() {
    if (!doc) throw new Error("vanilla-toast requires a DOM document");
    bindKeyListener();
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
    let leaveTimer = null;
    const remove = () => {
      if (leaveTimer !== null) leaveTimers.delete(leaveTimer);
      if (entry.el.parentNode) entry.el.parentNode.removeChild(entry.el);
    };
    leaveTimer = setTimeout(remove, 230);
    leaveTimers.add(leaveTimer);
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

  function setSound(enabled) {
    config.sound = Boolean(enabled);
    return config.sound;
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

    const iconBadge = createIcon(doc, type);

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

    el.appendChild(iconBadge);
    el.appendChild(body);
    el.appendChild(actions);

    if (duration > 0) {
      const bar = doc.createElement("span");
      bar.className = "vt-progress";
      bar.setAttribute("aria-hidden", "true");
      if (bar.style && typeof bar.style.setProperty === "function") {
        bar.style.setProperty("--vt-dur", `${duration}ms`);
      }
      el.appendChild(bar);
    }

    host.appendChild(el);

    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => el.classList.add("is-visible"));
    } else {
      el.classList.add("is-visible");
    }

    const entry = { el, timer: null };
    const pauseTimer = () => {
      if (entry.timer) {
        clearTimeout(entry.timer);
        entry.timer = null;
      }
    };
    const startTimer = () => {
      pauseTimer();
      if (duration <= 0 || !active.has(id)) return;
      entry.timer = setTimeout(() => dismiss(id), duration);
    };

    if (config.pauseOnHover && duration > 0) {
      el.addEventListener("mouseenter", pauseTimer);
      el.addEventListener("mouseleave", startTimer);
      el.addEventListener("focusin", pauseTimer);
      el.addEventListener("focusout", startTimer);
    }

    active.set(id, entry);
    if (options.sound !== undefined ? Boolean(options.sound) : config.sound) {
      playChime(type);
    }
    startTimer();
    return id;
  }

  function destroy() {
    clear();
    for (const timer of leaveTimers) clearTimeout(timer);
    leaveTimers.clear();
    if (keyBound && doc && typeof doc.removeEventListener === "function") {
      doc.removeEventListener("keydown", onKeyDown);
      keyBound = false;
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
    setSound,
    destroy,
    get size() {
      return active.size;
    },
  };
}
