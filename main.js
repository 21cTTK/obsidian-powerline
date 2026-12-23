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

class PowerlineBar {
  constructor(plugin) {
    this.mode = plugin.addStatusBarItem();
    this.chord = plugin.addStatusBarItem();
    this.owned = [this.mode, this.chord];
    this.bar = this.mode.parentElement;
    this.bar.classList.add("powerline-bar");
    this.parts = new Map();

    // Watch the bar for structural changes, ignoring mode and chord text updates.
    this.changes = new MutationObserver(records => {
      const changed = records.some(({ target, type }) =>
        target === this.bar || (type === "attributes" && target.parentElement === this.bar));
      if (changed) this.syncItems();
    });
    this.changes.observe(this.bar, {
      childList: true, subtree: true, attributeFilter: ["class", "hidden", "style"],
    });
    // This also catches :empty and display changes caused by a media query.
    this.sizes = new ResizeObserver(() => this.updateAccents());
    this.native = [];
    this.syncItems();
  }

  syncItems() {
    // Vimrc Support inserts its chord first, appends the mode, and may load
    // after Powerline. Keep its real labels, tooltips and event handlers.
    const items = Array.from(this.bar.children).filter(item =>
      item.matches(".status-bar-item") && !this.owned.includes(item));
    const mode = items.find(item => item.matches(".vimrc-support-vim-mode")) ?? this.mode;
    const chord = items.find(item => item !== mode && item.matches(".plugin-obsidian-vimrc-support")) ?? this.chord;
    this.left = [mode, chord];
    const native = items.filter(item => !this.left.includes(item));
    for (const item of this.native) {
      if (!native.includes(item)) this.sizes.unobserve(item);
    }
    for (const item of native) {
      if (!this.native.includes(item)) this.sizes.observe(item);
    }
    this.native = native;
    this.updateAccents();
  }

  updateAccents() {
    const [mode, chord] = this.left;
    const next = new Map([[mode, "mode"], [chord, "chord"]]);
    for (const item of this.owned) {
      if (!next.has(item)) next.set(item, "unused");
    }

    // Read styles before writing attributes. A theme can hide a populated item
    // without touching its inline style, so CSS sibling counts aren't enough.
    let foundEnd = false;
    for (let i = this.native.length - 1; i >= 0; i--) {
      const item = this.native[i];
      if (item.hidden || item.matches(":empty")) continue;
      const style = getComputedStyle(item);
      if (style.display === "none" || style.visibility !== "visible") continue;
      next.set(item, foundEnd ? "dim" : "end");
      if (foundEnd) break;
      foundEnd = true;
    }

    for (const item of this.parts.keys()) {
      if (!next.has(item)) delete item.dataset.powerlinePart;
    }
    for (const [item, part] of next) {
      if (this.parts.get(item) !== part) item.dataset.powerlinePart = part;
    }
    this.parts = next;
  }

  applySettings(settings) {
    this.bar.classList.toggle("powerline-keep-chord", settings.keepChord);
    for (const [key, property] of [["height", "--powerline-height"], ["arrowDepth", "--powerline-depth"]]) {
      if (settings[key] === DEFAULTS[key]) this.bar.style.removeProperty(property);
      else this.bar.style.setProperty(property, settings[key] + "px");
    }
  }

  render({ mode, chord }) {
    if (this.mode.dataset.vimMode !== mode) {
      this.mode.dataset.vimMode = mode;
      this.mode.textContent = mode.toUpperCase();
    }
    const label = chord || "";
    if (this.chord.textContent !== label) this.chord.textContent = label;
  }

  destroy() {
    this.changes.disconnect();
    this.sizes.disconnect();
    for (const item of this.parts.keys()) delete item.dataset.powerlinePart;
    this.bar.classList.remove("powerline-bar", "powerline-keep-chord");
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
    this.settings = { ...DEFAULTS };
    for (const key of Object.keys(DEFAULTS)) {
      if (typeof saved?.[key] === typeof DEFAULTS[key]) this.settings[key] = saved[key];
    }
    this.addSettingTab(new PowerlineSettings(this.app, this));
    const { workspace } = this.app;
    workspace.onLayoutReady(() => {
      if (this.disposed) return;
      this.bar = new PowerlineBar(this);
      this.bar.applySettings(this.settings);
      this.register(() => {
        this.bindVim(null);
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
      this.update();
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
  }
}

module.exports = PowerlinePlugin;
