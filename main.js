const { MarkdownView, Plugin, PluginSettingTab, Setting } = require("obsidian");

const DEFAULTS = {
  keepChord: true,
  height: 27,
  arrowDepth: 10,
};

// The optional CodeMirror Vim adapter is internal to Obsidian. The rest of the
// plugin also works in plain editors, reading view and non-Markdown leaves.
function editorStatus(view) {
  if (!view) return { mode: "vault" };
  if (view.getMode() === "preview") return { mode: "read" };
  const cm = view.editor?.cm?.cm;
  const vim = cm?.state?.vim;
  if (!vim || !cm.on || !cm.off) return { mode: "edit" };

  let mode = "normal";
  if (vim.visualMode) mode = "visual";
  else if (vim.insertMode) mode = cm.state.overwrite ? "replace" : "insert";
  // Only command modes have pending chords. Inserted text is never a chord.
  return { cm, mode, chord: vim.insertMode ? "" : vim.status };
}

const ROLES = {
  "powerline:mode": ["Mode", "Powerline"],
  "powerline:chord": ["Chord", "Powerline"],
  "powerline:branch": ["Branch", "Git"],
};
const CORE = {
  backlink: ["backlinks", "Backlinks"],
  properties: ["properties", "Properties"],
  "editor-status": ["editor-status", "Editor status"],
  "word-count": ["word-count", "Word count"],
  sync: ["sync", "Sync"],
};
const PROVIDERS = {
  "obsidian-vimrc-support": "Vimrc Support",
  "obsidian-git": "Git",
  "better-word-count": "Better Word Count",
  "various-complements": "Various Complements",
};
const SIDES = ["left", "right"];
const SWATCHES = ["normal", "insert", "visual", "replace"];
const SLOT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CUSTOM = /^custom:[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const validProvider = id => typeof id === "string" && /^[^:\s]+$/.test(id);
const record = value => value && typeof value === "object" && !Array.isArray(value);

function validId(id) {
  if (typeof id !== "string") return false;
  if (Object.hasOwn(ROLES, id) || CUSTOM.test(id)) return true;
  const parts = id.split(":");
  if (parts[0] === "core") return parts.length === 2 && SLOT.test(parts[1]);
  return parts[0] === "plugin" && parts.length === 3 && validProvider(parts[1]) && SLOT.test(parts[2]);
}

function readColour(value) {
  const { rule, swatchId } = value ?? {};
  if (["fixed", "preserve-accents"].includes(rule) && typeof swatchId === "string" && validProvider(swatchId)) {
    return { rule, swatchId };
  }
  return { rule: rule === "preserve-accents" ? rule : "positional" };
}

function readSettings(data) {
  const settings = { ...DEFAULTS, items: {}, order: { left: [], right: [] }, definitions: {}, swatches: {} };
  if (typeof data?.keepChord === "boolean") settings.keepChord = data.keepChord;
  for (const [key, min, max] of [["height", 22, 40], ["arrowDepth", 4, 18]]) {
    const value = data?.[key];
    if (Number.isInteger(value) && value >= min && value <= max) settings[key] = value;
  }
  // Configuration only. Never serialize a StatusItem, provider label or sampled value.
  for (const [id, def] of Object.entries(data?.definitions ?? {})) {
    if (CUSTOM.test(id) && typeof def?.name === "string" && typeof def.text === "string") {
      settings.definitions[id] = { name: def.name, text: def.text };
    }
  }
  for (const [id, swatch] of Object.entries(data?.swatches ?? {})) {
    if (validProvider(id) && id !== "__proto__" && typeof swatch === "string" && /^#[0-9a-f]{6}$/i.test(swatch)) {
      settings.swatches[id] = swatch;
    }
  }
  const known = id => validId(id) && (!CUSTOM.test(id) || Object.hasOwn(settings.definitions, id));
  for (const [id, value] of Object.entries(data?.items ?? {})) {
    if (!known(id) || !record(value)) continue;
    const item = { visible: value.visible !== false, colour: readColour(value.colour) };
    if (Object.hasOwn(ROLES, id) && record(value.options)) {
      item.options = Object.fromEntries(Object.entries(value.options).filter(([, v]) =>
        ["boolean", "string", "number"].includes(typeof v)));
    }
    settings.items[id] = item;
  }
  const seen = new Set();
  for (const side of SIDES) {
    const ids = data?.order?.[side];
    if (!Array.isArray(ids)) continue;
    for (const id of ids) {
      if (!known(id) || seen.has(id)) continue;
      settings.order[side].push(id);
      seen.add(id);
    }
  }
  return settings;
}

function providerName(app, id) {
  return app.plugins?.manifests?.[id]?.name ?? app.plugins?.plugins?.[id]?.manifest?.name ??
    (Object.hasOwn(PROVIDERS, id) ? PROVIDERS[id] : id);
}

function describeSaved(app, id) {
  if (Object.hasOwn(ROLES, id)) {
    const [name, provider] = ROLES[id];
    return { id, name, provider, kind: id.split(":")[1] };
  }
  const [type, source, slot] = id.split(":");
  if (type === "core") {
    const core = Object.values(CORE).find(([key]) => key === source);
    return { id, name: core?.[1] ?? source, provider: "Obsidian" };
  }
  const provider = providerName(app, source);
  const name = slot === "default" ? provider : slot[0].toUpperCase() + slot.slice(1).replaceAll("-", " ");
  return { id, provider, name };
}

// Identify roles before any registration. Neither text nor neighbour position
// identifies a slot. In particular Git can expose any subset of its three items.
function roleOf(app, el) {
  if (el.classList.contains("plugin-obsidian-vimrc-support")) {
    const vim = app.plugins?.plugins?.["obsidian-vimrc-support"];
    if (vim?.vimStatusBar === el || el.classList.contains("vimrc-support-vim-mode")) return "mode";
    if (vim?.vimChordStatusBar === el || el.style.marginRight === "auto") return "chord";
  }
  if (el.classList.contains("plugin-obsidian-git")) {
    const git = app.plugins?.plugins?.["obsidian-git"];
    if (git?.branchBar?.statusBarEl === el) return "branch";
    if (!git?.branchBar && el.matches(".mod-clickable:not(.git-changes-status-bar, .obsidian-git-statusbar-message)") &&
        !el.childElementCount && git?.statusBar?.statusBarEl !== el) return "branch";
  }
}

function inferId(app, el, source) {
  if (Object.hasOwn(CORE, source)) return "core:" + CORE[source][0];
  if (source === "obsidian-git") {
    if (el.classList.contains("git-changes-status-bar")) return "plugin:obsidian-git:diff";
    if (app.plugins?.plugins?.[source]?.statusBar?.statusBarEl === el ||
        el.matches(".obsidian-git-statusbar-message, :has(> :is(.obsidian-git-statusbar-icon, .obsidian-git-statusbar-text, .obsidian-git-statusbar-conflict-indicator))")) {
      return "plugin:obsidian-git:status";
    }
  }
  // These two providers each create a single outer status bar item by design.
  if (source === "better-word-count" || source === "various-complements") return "plugin:" + source + ":default";
}

function providerClass(id) {
  return "plugin-" + id.toLowerCase().replace(/[^_a-z0-9-]/, "-");
}

// Providers can leave empty wrappers or hidden counters in the bar. Keep
// visible graphics and icon fonts even when there is no text to measure.
function hasContent(el) {
  if (!el.childElementCount) return !!el.textContent.trim();
  for (const child of el.childNodes) {
    if (child.nodeType === Node.TEXT_NODE && child.data.trim()) return true;
    if (child.nodeType !== Node.ELEMENT_NODE || child.hidden) continue;
    const style = getComputedStyle(child);
    if (style.display === "none" || style.visibility !== "visible") continue;
    if (child.matches("svg, img, canvas, input, button") || style.backgroundImage !== "none" ||
        style.maskImage !== "none" || hasContent(child)) return true;
    const glyph = getComputedStyle(child, "::before").content;
    if (glyph && !["none", "normal", '""'].includes(glyph)) return true;
  }
  return false;
}

class StatusItem {
  constructor(binding, settings) {
    this.kind = "native";
    this.persistent = true;
    this.conflict = false;
    this.element = null;
    Object.assign(this, binding);
    this.available = binding.available ?? !!this.element;
    this.settings = { visible: true, colour: { rule: "positional" }, ...settings };
  }

  prepare(keepChord) {
    const el = this.element;
    const { visible, position } = this.settings;
    this.empty = !hasContent(el);
    this.reserve = this.kind === "chord" && keepChord && this.available && visible && this.empty;
    // Bypass only Obsidian's :empty rule. Overriding display would also
    // override a theme or the provider deliberately hiding this chord.
    if (this.reserve && !el.hasChildNodes()) {
      this.cap = el.ownerDocument.createElement("span");
      this.cap.hidden = true;
      el.append(this.cap);
    } else if (!this.reserve && this.cap) {
      this.cap.remove();
      this.cap = null;
    }
    setMarker(el, "Side", position.side);
    setMarker(el, "Hidden", !visible || !this.available || (this.empty && !this.reserve) ? "true" : null);
  }

  refresh(empty = this.element ? !hasContent(this.element) : true) {
    const el = this.element;
    this.shown = false;
    if (!this.persistent && !this.conflict) {
      this.name = el.getAttribute("aria-label") || el.title || el.textContent.trim() || "Unnamed item";
    }
    if (!this.settings.visible) this.state = "Hidden by you";
    else if (!this.available) this.state = "Provider unavailable";
    else {
      const style = getComputedStyle(el);
      setMarker(el, "Obscured", style.visibility !== "visible" ? "true" : null);
      const hidden = el.hidden || el.style.display === "none" || style.visibility !== "visible" ||
        ((!empty || this.reserve) && style.display === "none");
      this.state = hidden ? "Hidden by source or theme" : empty ? "Currently empty" : "Visible";
      this.shown = !hidden && (!empty || this.reserve);
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    const el = this.element;
    if (!el) return;
    this.cap?.remove();
    for (const key of ["Part", "Side", "Accent", "Hidden", "Obscured"]) {
      delete el.dataset["powerline" + key];
    }
    for (const prop of ["--pl-order", "--pl-fixed-bg", "--pl-fixed-fg"]) el.style.removeProperty(prop);
    if (this.noStyle && !el.getAttribute("style")) el.removeAttribute("style");
  }
}

function setMarker(el, key, value) {
  const name = "powerline" + key;
  if (value == null) delete el.dataset[name];
  else if (el.dataset[name] !== value) el.dataset[name] = value;
}

function setStyle(el, key, value) {
  if (!value) el.style.removeProperty(key);
  else if (el.style.getPropertyValue(key) !== value) el.style.setProperty(key, value);
}

class PowerlineBar {
  constructor(plugin) {
    this.plugin = plugin;
    this.app = plugin.app;
    this.mode = plugin.addStatusBarItem();
    this.chord = plugin.addStatusBarItem();
    this.bar = this.mode.parentElement;
    this.bar.classList.add("powerline-bar");
    this.items = [];
    this.vimEnabled = this.app.vault.getConfig?.("vimMode") !== false;
    this.custom = new Map();
    this.syncCustom();
    this.registrations = new Map();
    this.temporary = new Map();
    this.sizes = new ResizeObserver(() => this.paint());
    this.changes = new MutationObserver(records => {
      if (records.some(r => r.target === this.bar ||
          (r.target.parentElement === this.bar && (r.type === "attributes" ||
           r.target.classList.contains("plugin-obsidian-git"))))) {
        this.syncItems();
      } else {
        this.paint();
      }
    });
    this.changes.observe(this.bar, {
      childList: true, subtree: true, characterData: true,
      attributeFilter: ["class", "hidden", "style", "aria-label", "title"],
    });
    this.applySettings(plugin.settings);
    // Obsidian can inject styles.css after onload, while ResizeObserver is
    // paused in a background vault. Observe only until the stylesheet arrives.
    const styled = () => getComputedStyle(this.bar).getPropertyValue("--powerline-arrow");
    if (!styled()) {
      this.styles = new MutationObserver(() => {
        if (!styled()) return;
        this.styles.disconnect();
        this.paint();
      });
      this.styles.observe(document.head, { childList: true, subtree: true });
    }
  }

  registerStatusItem(provider, spec) {
    const { element, slot, name } = spec ?? {};
    const source = provider?.manifest?.id;
    if (this.destroyed || !validProvider(source) || provider === this.plugin ||
        this.app.plugins?.plugins?.[source] !== provider ||
        element?.parentElement !== this.bar || !element.classList.contains("status-bar-item") ||
        !element.classList.contains(providerClass(source)) ||
        typeof slot !== "string" || !SLOT.test(slot) || spec.role != null || spec.id != null ||
        roleOf(this.app, element)) {
      throw new Error("Expected the provider's own status item and a kebab-case slot");
    }
    const id = "plugin:" + source + ":" + slot;
    const previous = this.registrations.get(element);
    if (previous && previous.id !== id) throw new Error("Release the existing slot before changing it");
    const binding = { id, provider, name: typeof name === "string" ? name.trim() : "" };
    this.registrations.set(element, binding);
    this.syncItems();
    return () => {
      if (this.registrations.get(element) !== binding) return;
      this.registrations.delete(element);
      this.syncItems();
    };
  }

  discover() {
    const elements = Array.from(this.bar.children).filter(el => el.classList.contains("status-bar-item"));
    for (const [el, binding] of this.registrations) {
      const id = binding.provider.manifest.id;
      if (!elements.includes(el) || this.app.plugins.plugins[id] !== binding.provider ||
          !el.classList.contains(providerClass(id))) this.registrations.delete(el);
    }

    const sources = new Map();
    const general = [];
    for (const el of elements) {
      if (el === this.mode || el === this.chord || this.custom.has(el)) continue;
      const role = roleOf(this.app, el);
      if (!role) general.push(el);
      else if ((!sources.has(role) || this.isCurrentProvider(role, el)) && (role === "branch" || this.vimEnabled)) {
        sources.set(role, el);
      }
    }
    const roles = Object.keys(ROLES).map(id => {
      const role = describeSaved(this.app, id);
      const source = sources.get(role.kind);
      if (source && role.kind !== "branch") role.provider = "Vimrc Support";
      role.element = source ?? (role.kind === "branch" ? null : this[role.kind]);
      if (role.kind === "chord") role.available = !!source || !!this.hasVim;
      return role;
    });
    const bindings = [...roles];
    for (const el of general) {
      const registration = this.registrations.get(el);
      const source = Array.from(el.classList).find(c => c.startsWith("plugin-"))?.slice(7);
      const id = registration?.id ?? inferId(this.app, el, source);
      const info = id ? describeSaved(this.app, id) : {
        provider: source ? providerName(this.app, source) : null,
      };
      if (registration?.name) info.name = registration.name;
      bindings.push({ ...info, element: el });
    }
    for (const [element, id] of this.custom) {
      bindings.push({ id, element, name: this.plugin.settings.definitions[id].name, kind: "custom", provider: "Powerline" });
    }

    // Count hidden claimants too. A conflicted key is occupied, never absent
    // (and therefore never offered for forgetting).
    const claims = new Map();
    for (const { id } of bindings) if (id) claims.set(id, (claims.get(id) ?? 0) + 1);
    const temporary = new Map();
    for (const binding of bindings) {
      if (binding.id && claims.get(binding.id) === 1) continue;
      const el = binding.element;
      const entry = this.temporary.get(el) ?? { id: "session:" + crypto.randomUUID(), settings: {} };
      temporary.set(el, entry);
      Object.assign(binding, { conflict: !!binding.id, persistent: false, id: entry.id });
    }
    this.temporary = temporary;

    const { items, order } = this.plugin.settings;
    const saved = new Set([...Object.keys(items), ...order.left, ...order.right]);
    for (const id of saved) {
      if (!claims.has(id)) bindings.push(describeSaved(this.app, id));
    }
    return { bindings, elements };
  }

  isCurrentProvider(role, el) {
    const plugins = this.app.plugins?.plugins;
    if (role === "branch") return plugins?.["obsidian-git"]?.branchBar?.statusBarEl === el;
    return plugins?.["obsidian-vimrc-support"]?.[role === "mode" ? "vimStatusBar" : "vimChordStatusBar"] === el;
  }

  syncItems() {
    if (this.destroyed) return;
    const { bindings, elements } = this.discover();
    const previous = new Map(this.items.map(item => [item.id, item]));
    const next = bindings.map(binding => {
      const old = previous.get(binding.id);
      const prefs = binding.persistent === false
        ? this.temporary.get(binding.element).settings
        : this.plugin.settings.items[binding.id];
      if (old && !old.disposed && old.element === (binding.element ?? null)) {
        previous.delete(old.id);
        Object.assign(old, binding);
        old.settings = { visible: true, colour: { rule: "positional" }, ...prefs };
        return old;
      }
      return new StatusItem(binding, prefs);
    });
    for (const item of previous.values()) {
      if (item.element) this.sizes.unobserve(item.element);
      item.dispose();
    }
    for (const el of this.unused ?? []) {
      if (!elements.includes(el)) delete el.dataset.powerlinePart;
    }
    const used = new Set(next.map(item => item.element));
    this.unused = elements.filter(el => !used.has(el));
    for (const el of this.unused) setMarker(el, "Part", "unused");
    for (const item of next) {
      if (!item.element) continue;
      item.noStyle ??= !item.element.hasAttribute("style");
      this.sizes.observe(item.element);
    }
    this.items = this.arrange(next, elements);
    this.paint();
  }

  arrange(items, elements) {
    // Position is derived, never a second persisted counter. Without an explicit
    // move, follow the provider's DOM order on the right and put Mode/Chord left.
    const order = this.liveOrder ?? this.plugin.settings.order;
    const byId = new Map(items.map(item => [item.id, item]));
    const sides = { left: [], right: [] };
    for (const side of SIDES) {
      for (const id of order[side]) {
        if (!byId.has(id)) continue;
        sides[side].push(byId.get(id));
        byId.delete(id);
      }
    }
    const index = item => item.element ? elements.indexOf(item.element) : Infinity;
    const rest = Array.from(byId.values()).sort((a, b) => index(a) - index(b));
    for (const item of rest) {
      if (item.kind === "mode") sides.left.unshift(item);
      else if (item.kind === "chord") sides.left.push(item);
      else sides.right.push(item);
    }
    for (const side of SIDES) {
      sides[side].forEach((item, order) => { item.settings.position = { side, order }; });
    }
    return [...sides.left, ...sides.right];
  }

  paint() {
    if (this.destroyed) return;
    const { keepChord, swatches } = this.plugin.settings;
    const sides = { left: [], right: [] };
    for (const item of this.items) {
      const el = item.element;
      if (!el || item.disposed) continue;
      item.prepare(keepChord);
      const { position } = item.settings;
      const left = position.side === "left";
      setStyle(el, "--pl-order", String(left ? position.order - this.items.length : position.order + 1));
    }
    // Batch reads after visibility changes so all consumers use the same result.
    for (const item of this.items) {
      if (item.disposed) continue;
      item.refresh(item.empty);
      if (item.shown) sides[item.settings.position.side].push(item);
    }
    const ends = [sides.left[0], sides.right.at(-1)];
    const dims = [sides.left[1], sides.right.at(-2)];
    for (const item of this.items) {
      const el = item.element;
      if (!el || item.disposed) continue;
      const accent = ends.includes(item) ? "end" : dims.includes(item) ? "dim" : null;
      const part = ["mode", "chord"].includes(item.kind) ? item.kind : accent;
      setMarker(el, "Part", part);
      setMarker(el, "Accent", accent);
      const { rule, swatchId } = item.settings.colour;
      const fixed = rule === "fixed" || (rule === "preserve-accents" && !accent);
      const preset = SWATCHES.includes(swatchId);
      const bg = preset ? "var(--powerline-" + swatchId + "-bg)" :
        Object.hasOwn(swatches, swatchId) && swatches[swatchId];
      setStyle(el, "--pl-fixed-bg", fixed && bg);
      setStyle(el, "--pl-fixed-fg", fixed && bg && (preset ? "var(--powerline-" + swatchId + "-fg)" : "#fff"));
    }
    this.plugin.settingsTab?.refresh();
  }

  syncCustom() {
    const definitions = this.plugin.settings.definitions;
    for (const [el, id] of this.custom) {
      if (!definitions[id]) {
        this.custom.delete(el);
        el.remove();
      }
    }
    for (const [id, definition] of Object.entries(definitions)) {
      let el = Array.from(this.custom.keys()).find(el => this.custom.get(el) === id);
      if (!el) {
        el = this.plugin.addStatusBarItem();
        this.custom.set(el, id);
      }
      el.textContent = definition.text;
    }
  }

  applySettings(settings) {
    for (const [key, property] of [["height", "--powerline-height"], ["arrowDepth", "--powerline-depth"]]) {
      setStyle(this.bar, property, settings[key] !== DEFAULTS[key] && settings[key] + "px");
    }
    this.syncItems();
  }

  render({ mode, chord, cm }) {
    if (this.mode.dataset.vimMode !== mode) {
      this.mode.dataset.vimMode = mode;
      this.mode.textContent = mode.toUpperCase();
    }
    const label = chord || "";
    if (this.chord.textContent !== label) this.chord.textContent = label;
    const vimEnabled = this.app.vault.getConfig?.("vimMode") !== false;
    const hasVim = vimEnabled && !!cm;
    if (this.hasVim !== hasVim || this.vimEnabled !== vimEnabled) {
      this.hasVim = hasVim;
      this.vimEnabled = vimEnabled;
      this.syncItems();
    }
  }

  destroy() {
    this.destroyed = true;
    this.changes.disconnect();
    this.styles?.disconnect();
    this.sizes.disconnect();
    this.registrations.clear();
    this.temporary.clear();
    for (const item of this.items) item.dispose();
    for (const el of this.unused) delete el.dataset.powerlinePart;
    this.items = [];
    this.unused = [];
    this.custom.clear();
    this.plugin.settingsTab.hide();
    this.bar.classList.remove("powerline-bar");
    this.bar.style.removeProperty("--powerline-height");
    this.bar.style.removeProperty("--powerline-depth");
  }
}

class PowerlinePlugin extends Plugin {
  async onload() {
    this.disposed = false;
    this.register(() => { this.disposed = true; });
    const saved = await this.loadData();
    if (this.disposed) return;
    this.settings = readSettings(saved);
    this.settingsTab = new PowerlineSettings(this.app, this);
    this.addSettingTab(this.settingsTab);
    const { workspace } = this.app;
    workspace.onLayoutReady(() => {
      if (this.disposed) return;
      this.bar = new PowerlineBar(this);
      this.api = { v1: { registerStatusItem: this.bar.registerStatusItem.bind(this.bar) } };
      this.register(() => {
        this.bindVim(null);
        this.api = undefined;
        this.bar.destroy();
      });

      for (const event of ["active-leaf-change", "layout-change", "file-open"]) {
        this.registerEvent(workspace.on(event, this.scheduleUpdate));
      }
      this.registerEvent(workspace.on("css-change", () => this.bar.syncItems()));
      this.registerEvent(this.app.vault.on("config-changed", key => {
        if (key === "vimMode") this.scheduleUpdate();
      }));
      this.registerDomEvent(document, "focusin", this.scheduleUpdate);
      this.registerDomEvent(document, "visibilitychange", () => this.bar.paint());
      this.update();
      workspace.trigger("powerline:ready");
    });
  }

  // A Vim keypress can fire before the command completes. Read the final
  // editor state once at the end of the current event, even in background tabs.
  scheduleUpdate = () => {
    if (this.pending) return;
    this.pending = true;
    queueMicrotask(() => {
      this.pending = false;
      if (!this.disposed) this.update();
    });
  };

  update() {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    const status = editorStatus(view);
    this.bindVim(status.cm);
    this.bar.render(status);
  }

  bindVim(cm) {
    if (this.cm === cm) return;
    for (const event of ["vim-mode-change", "vim-command-done", "vim-keypress"]) {
      this.cm?.off(event, this.scheduleUpdate);
      cm?.on(event, this.scheduleUpdate);
    }
    this.cm = cm;
  }

  async configure(changes) {
    Object.assign(this.settings, changes);
    this.bar?.applySettings(this.settings);
    await this.saveData(this.settings);
  }

  async editItem(item, changes) {
    if (!this.bar.items.includes(item)) return;
    if (!item.persistent) {
      Object.assign(this.bar.temporary.get(item.element).settings, changes);
      this.bar.syncItems();
      return;
    }
    const { visible, colour, options } = item.settings;
    this.settings.items[item.id] = { visible, colour, ...(options && { options }), ...changes };
    await this.configure({});
  }

  setVisible(item, visible) {
    return this.editItem(item, { visible });
  }

  setColour(item, colour) {
    return this.editItem(item, { colour: readColour(colour) });
  }

  async move(item, side, index) {
    if (!this.bar.items.includes(item) || !SIDES.includes(side)) return;
    const order = { left: [], right: [] };
    for (const other of this.bar.items) {
      if (other !== item) order[other.settings.position.side].push(other.id);
    }
    order[side].splice(Math.max(0, index), 0, item.id);
    // Keep suspended IDs in both lists even if another row moves mid-conflict.
    const present = new Set(this.bar.items.map(other => other.id));
    for (const key of SIDES) {
      this.settings.order[key].forEach((id, i) => {
        if (present.has(id)) return;
        const anchor = order[key].filter(validId)[i];
        const at = anchor ? order[key].indexOf(anchor) : order[key].length;
        order[key].splice(at, 0, id);
      });
      if (item.persistent) this.settings.order[key] = order[key].filter(validId);
    }
    this.bar.liveOrder = order;
    this.bar.syncItems();
    if (item.persistent) await this.saveData(this.settings);
  }

  async forget(item) {
    if (!this.bar.items.includes(item) || item.kind !== "native" || !item.persistent || item.element) return;
    delete this.settings.items[item.id];
    for (const side of SIDES) {
      this.settings.order[side] = this.settings.order[side].filter(id => id !== item.id);
      const order = this.bar.liveOrder;
      if (order) order[side] = order[side].filter(id => id !== item.id);
    }
    await this.configure({});
  }

  // Edits retain identity. A new definition (including a copy) gets a fresh ID.
  async saveCustom({ name, text }, id = "custom:" + crypto.randomUUID()) {
    if (!CUSTOM.test(id) || typeof name !== "string" || typeof text !== "string") throw new Error("Invalid custom item");
    this.settings.definitions[id] = { name, text };
    this.bar.syncCustom();
    await this.configure({});
    return id;
  }
}

class PowerlineSettings extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl, plugin } = this;
    containerEl.empty();
    new Setting(containerEl)
      .setName("Keep empty chord visible")
      .setDesc("Show the dimmed chevron next to the mode when no command is pending.")
      .addToggle(control => control.setValue(plugin.settings.keepChord)
        .onChange(keepChord => plugin.configure({ keepChord })));

    const slider = (key, name, min, max) => new Setting(containerEl)
      .setName(name)
      .addSlider(control => control.setLimits(min, max, 1).setDynamicTooltip()
        .setValue(plugin.settings[key]).onChange(value => plugin.configure({ [key]: value })));

    slider("height", "Bar height (px)", 22, 40);
    slider("arrowDepth", "Arrow depth (px)", 4, 18);
    new Setting(containerEl).setName("Restore defaults").addButton(button =>
      button.setButtonText("Reset").onClick(async () => {
        await plugin.configure(DEFAULTS);
        this.display();
      }));

    const section = append(containerEl, "section");
    section.className = "powerline-items";
    append(section, "h3", "Items");
    this.search = append(section, "input");
    this.search.type = "search";
    this.search.placeholder = "Search items or providers";
    this.search.setAttribute("aria-label", "Search items or providers");
    this.search.oninput = () => this.filter();
    const header = append(section, "div");
    header.className = "powerline-columns";
    for (const label of ["Show", "Item", "Provider", "State"]) append(header, "span", label);
    this.list = append(section, "div");
    this.rows = new Map();
    plugin.bar?.paint();
  }

  hide() {
    this.list?.replaceChildren();
    this.rows = null;
  }

  filter() {
    const query = this.search.value.trim().toLowerCase();
    for (const [item, row] of this.rows) {
      row.hidden = ![item.name, item.provider, item.id, item.state].join(" ").toLowerCase().includes(query);
    }
  }

  refresh() {
    if (!this.rows) return;
    const { plugin, rows, list } = this;
    const items = plugin.bar?.items ?? [];
    for (const [item, row] of rows) {
      if (items.includes(item)) continue;
      row.remove();
      rows.delete(item);
    }
    items.forEach((item, index) => {
      let row = rows.get(item);
      if (!row) {
        row = append(list, "div");
        rows.set(item, row);
        row.className = "powerline-item";
        const checkbox = append(row, "input");
        checkbox.type = "checkbox";
        checkbox.onchange = () => plugin.setVisible(item, checkbox.checked);
        const details = append(row, "details");
        append(details, "summary");
        details.ontoggle = () => {
          if (details.open) this.controls(item, row);
          else row.querySelector(".powerline-controls")?.remove();
        };
        append(row, "span");
        append(row, "span");
        if (item.kind === "native" && item.persistent && !item.element) {
          const forget = append(row, "button", "Forget saved preferences");
          forget.onclick = () => plugin.forget(item);
        }
      }
      if (list.children[index] !== row) list.insertBefore(row, list.children[index]);
      const [checkbox, details, provider, state] = row.children;
      checkbox.checked = item.settings.visible;
      checkbox.setAttribute("aria-label", "Show " + item.name);
      details.firstChild.textContent = item.name;
      details.title = item.persistent ? item.id : "This session only";
      provider.textContent = item.provider || "Unknown";
      state.textContent = item.state + (item.persistent ? "" : " · This session only") +
        (item.conflict ? " · ID conflict" : "");
      if (details.open) this.controls(item, row);
    });
    this.filter();
  }

  controls(item, row) {
    const { plugin } = this;
    const { position, colour } = item.settings;
    const { side, order } = position;
    let panel = row.querySelector(".powerline-controls");
    if (!panel) {
      panel = append(row, "div");
      panel.className = "powerline-controls";
      const select = (label, choices, onChange) => {
        const el = append(panel, "select");
        el.setAttribute("aria-label", label);
        for (const [value, text] of choices) append(el, "option", text).value = value;
        el.onchange = () => onChange(el.value);
        return el;
      };
      select("Side", [["left", "Left"], ["right", "Right"]], side => plugin.move(item, side, Infinity));
      for (const delta of [-1, 1]) {
        const button = append(panel, "button", delta === -1 ? "Earlier" : "Later");
        button.onclick = () => {
          const { side, order } = item.settings.position;
          plugin.move(item, side, order + delta);
        };
      }
      const colours = [...SWATCHES, ...Object.keys(plugin.settings.swatches)];
      select("Colour", [["positional", "By position"], ...colours.map(id => [id, id])], id =>
        plugin.setColour(item, id === "positional" ? { rule: id } : { rule: "fixed", swatchId: id }));
    }
    const [run, earlier, later, swatch] = panel.children;
    run.value = side;
    earlier.disabled = order === 0;
    later.disabled = order === plugin.bar.items.filter(i => i.settings.position.side === side).length - 1;
    swatch.value = colour.swatchId ?? "positional";
  }
}

function append(parent, tag, text) {
  const el = parent.ownerDocument.createElement(tag);
  if (text) el.textContent = text;
  parent.append(el);
  return el;
}

module.exports = PowerlinePlugin;
