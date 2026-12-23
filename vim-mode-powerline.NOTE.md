# Powerline status bar — Obsidian snippet notes

Companion note for **`.obsidian/snippets/vim-mode-powerline.css`**.
It records what the snippet does, how it works, the Obsidian/theme facts behind it,
and — most importantly — **how to customise the look yourself**.

Environment this was built/verified against: **Obsidian 1.14.4**, theme **Minimal**
(`minimalStatus: true`, light scheme `minimal-nord-light`, dark scheme
`minimal-atom-dark`), plugins **obsidian-vimrc-support** (`displayChord: true`,
`displayVimMode: true`) and **js-engine** (startup script `__Meta/key-prompt.js`).
Reference pattern (not a palette): `D:\__TEST\vscode-snippets\vscode-powerline\`
(`powerline.css` + `NOTES.md`).

---

## TL;DR

* Edit the **palette block** at the top of the snippet to change colours, arrow
  depths, stroke width, fonts, bar height.
* Save the file — Obsidian hot-reloads an enabled CSS snippet. If it does not,
  **Settings → Appearance → CSS snippets → toggle `vim-mode-powerline` off/on**
  (or `Ctrl+P → Reload app without saving`). No app restart is needed for CSS.
* The pressed-key indicator is a separate script: **`__Meta/key-prompt.js`**
  (loaded by the JS Engine plugin). Delete/disable it and the rest of the bar is
  unaffected — the indicator just never appears.
* The full customisation guide is [below](#customisation-guide).

---

## What it looks like

```
┌──────────┬────────┬─────────╮                          ╭─────────┬────────┬──────────┐
│ NORMAL   │ chord  │ pressed │      bar colour          │ ✓ (dim) │ mian   │
│ (accent) │ (dim)  │ key     │                          │         │ (acc.) │
└──────────┴────────┴─────────┘                          └─────────┴────────┴──────────┘
        arrows pointing right  →                    ←  arrows pointing left
```

* **Left run** (pinned to the window's left edge, arrows `>`):
  1. **mode block** — current vim mode colour (outermost accent), flat left edge;
  2. **chord indicator** — dimmed mix of the mode colour (the "second" accent);
  3. **pressed-key indicator** — ordinary purple segment, only visible while a key
     is held (≤ 0.9 s), to the **right of the chord cap**. While idle it is removed
     from the layout, so the chord cap sits directly next to the mode block.
* **Right run** (pinned to the window's right edge, arrows `<`): every native
  status-bar item. The **rightmost visible** item is the accent (mode colour,
  flat right edge); the **second-from-right visible** item is the dimmed accent.
  Everything else is the dimmed bar colour.
* Each segment is a chevron: one fill colour inside, a **1 px outline stroke**
  only along the arrow edge (not a filled triangle). Neighbouring segments tile
  seamlessly, so the stroke is the shared boundary.
* Both runs sit **flush against the window borders** (the bar's inline padding is
  cancelled); the only bar colour visible is the gap between the two runs.
* Colours follow the mode: `NORMAL` blue, `INSERT` green, `VISUAL` orange,
  `REPLACE` red — both blocks at the two run ends plus the two dim caps all
  recolour together when the mode changes.

---

## How it works (implementation notes)

1. **Layout — two flex runs + spacer.**
   The bar is `display: flex; justify-content: flex-end` (core). A generated
   pseudo-element `.status-bar::before { order: 0; flex: 1 1 auto }` absorbs the
   free space between the runs. The left run uses negative `order` values
   (`mode -3`, `chord -2`, `pressed-key -1`), the native items use `order: 1`.
   Result: left run pinned left, native run pinned right, no absolute positioning.
2. **Chevron shape + 1 px stroke.**
   Each segment paints two layers:
   * the element itself is `background-color: var(--pl-edge)` (stroke colour) and
     `clip-path` cuts the chevron shape (point on the middle-facing side, notch on
     the other side);
   * `::before` is an inset copy of the same `clip-path`, filled with the segment
     colour (`--pl-fill`), pushed behind the content with `z-index: -1` and
     `isolation: isolate` on the element.

   The inset is one `--powerline-outline` narrower along the point edge, so the
   visible result is a stroke along the arrow edge only. The stroke colour
   `--pl-edge` is derived per segment: `color-mix(fill 70%, theme text colour)` —
   it darkens in light mode and lightens in dark mode.
3. **Tiling.** Each segment has `margin-inline-start: calc(-1 * point-depth)` and
   the bar's flex `gap` is zeroed, so a segment's notch sits exactly on the
   previous segment's point. Left-run segments point right (flat left edge on the
   mode block only); right-run segments point left (flat right edge on the
   rightmost item only). Point depths: `18px` left run, `10px` right run.
4. **Accents.** `--powerline-accent` / `--powerline-accent-fg` are set per mode by
   `:has([data-vim-mode="…"])` rules on the bar. The dim cap is
   `--powerline-accent-dim = color-mix(accent 60%, #000)`. The rightmost /
   second-from-right *visible* native items are found with `:has(~ …)` sibling
   chains; hidden items (`:empty`, or inline `display: none` from
   `hide()`/`toggle()`) are skipped. The pressed-key indicator is explicitly
   excluded from the right run because the script gives it `.status-bar-item` too.
5. **Pressed-key indicator.** `__Meta/key-prompt.js` appends
   `div.status-bar-item.vimrc-support-current-key` to `.status-bar`, writes the
   key label into it on `keydown`, and clears it 900 ms after the last key. The
   snippet hides it (`display: none`) while empty and otherwise renders it as the
   left run's last segment with the ordinary inner colour.
6. **Edges.** `.status-bar { padding: 0 !important }` under the `:has()` guard —
   core gives the bar `4px` inline padding (`8px` at the right edge in a
   non-fullscreen window), which otherwise shows as a bar-coloured strip between
   the end segments and the window border.
7. **Colours/theme.** The bar colour is forced in both `--status-bar-background`
   and `background-color` because Minimal's
   `body:not(.minimal-status-off) .status-bar { background-color: … }` wins over
   core's variable-based rule. `--powerline-fg` is the ordinary item text colour;
   accent segments use the mode foreground.

---

## Customisation guide

Everything below is done by editing **`.obsidian/snippets/vim-mode-powerline.css`**
and saving. Work top-down in the palette block; the structural rules below it
rarely need touching.

### 0. How to apply and test changes

1. Edit the snippet file and save.
2. Obsidian applies the change to enabled snippets automatically. If the bar does
   not update: **Settings → Appearance → CSS snippets → toggle the snippet
   off/on** (or `Ctrl+P → Reload app without saving`).
3. For quick experiments open DevTools (`Ctrl+Shift+I`) and use the
   `.status-bar` element's Styles pane to try values live; then write the winning
   value into the palette.
4. Keep a copy of the file before larger edits; the whole look lives in this one
   file (plus the optional pressed-key script).

### 1. Palette variables at a glance

| Variable | Controls |
| --- | --- |
| `--powerline-arrow` | Arrow point depth of the **left run** (mode/chord/key), default `18px`. |
| `--powerline-item-arrow` | Arrow point depth of the **right run** (native items), default `10px`. |
| `--powerline-outline` | Outline stroke width along every arrow edge, default `1px`. |
| `--powerline-accent` | Fill of the two run ends (mode block + rightmost item). Set per mode below. |
| `--powerline-accent-fg` | Text/icon colour on the accent segments. |
| `--powerline-accent-dim` | Fill of the two dim caps (chord + second-from-right item), derived from the accent. |
| `--powerline-inner-bg` | Fill of every ordinary segment (dimmed bar colour). |
| `--powerline-inner-bg-hl` | Segment fill on hover. |
| `--powerline-normal-bg/-fg` … `--powerline-replace-bg/-fg` | Per-mode palette (mode block, and both accents). |
| `--powerline-fg` | Text colour of ordinary right-run items; set per theme. |
| `--powerline-key-fg` | Text colour of the pressed-key segment. |
| `--powerline-mode-font-size`, `--powerline-chord-font-size`, `--powerline-key-font-size` | Font sizes of the three left-run labels. |
| `--powerline-seam` | Thickness of the 1 px ring that hides theme hairlines under the bar; `0px` disables it. |

The `:root`-like palette block is scoped to `.status-bar` (plus a plain
`.status-bar` fallback so the variables exist even when the vim item is missing).

### 2. Bar colour (per theme)

Edit the two theme blocks (**status bar colour** section):

```css
.theme-light .status-bar:has(.status-bar-item.vimrc-support-vim-mode),
.theme-light .status-bar {
  --status-bar-background: #c19fd5;      /* ← light-mode bar colour */
  background-color: #c19fd5 !important;  /* keep both in sync */
  --powerline-fg: #ffffff;               /* ordinary text colour */
}
```

Do the same in `.theme-dark …`. `--powerline-inner-bg` derives from this colour,
so the ordinary segments and the outline follow automatically. The accent
segments do **not** use it — they are the vim mode colours.

### 3. Mode colours (and the accents)

Edit the four pairs in the palette:

```css
--powerline-normal-bg: #3c6ebe;   --powerline-normal-fg: #ffffff;
--powerline-insert-bg: #29BC3A;   --powerline-insert-fg: #ffffff;
--powerline-visual-bg: #d75f00;   --powerline-visual-fg: #ffffff;
--powerline-replace-bg: #FF1A1A;  --powerline-replace-fg: #ffffff;
```

Changing a `*-bg` recolours that mode's block **and both accent segments**.
`-fg` colours their text/icons.

The dim cap is derived: `--powerline-accent-dim`. To make the dim segments less
dark, raise the accent share, e.g.

```css
--powerline-accent-dim: color-mix(in srgb, var(--powerline-accent) 75%, #000);
```

To make them a washed-out tint of the accent instead of a dark shade, mix with
the bar instead of black:

```css
--powerline-accent-dim: color-mix(in srgb, var(--powerline-accent) 55%, var(--status-bar-background));
```

If the vimrc plugin ever gains a new mode (another `data-vim-mode` value), add a
rule next to the existing per-mode rules:

```css
.status-bar:has(.status-bar-item.vimrc-support-vim-mode[data-vim-mode="visual-line"]) {
  --powerline-accent: var(--powerline-visual-bg);
  --powerline-accent-fg: var(--powerline-visual-fg);
}
```

### 4. Segment colours (accent / dim / inner / hover / outline)

* **Accent + dim caps**: see §3.
* **Ordinary segments** — the mix ratio of bar colour vs theme text colour:

  ```css
  --powerline-inner-bg:    color-mix(in srgb, var(--status-bar-background, var(--background-primary, #1e1e1e)) 88%, var(--text-normal, #888888));
  --powerline-inner-bg-hl: color-mix(in srgb, var(--status-bar-background, var(--background-primary, #1e1e1e)) 64%, var(--text-normal, #888888));
  ```

  The first number is how much bar colour is kept (lower = more contrast with the
  bar; higher = subtler). `-hl` is the hover shade. You can also replace either
  with a plain colour (e.g. `#303030`).

* **Outline colour** is not a single variable — it is computed per segment as
  `color-mix(fill 70%, theme text colour)` (`--pl-edge` in the arrow-runs
  section). This makes the stroke darker than the fill in light mode and lighter
  in dark mode. To make the stroke stronger/weaker, change that 70 % used in the
  two `--pl-edge:` declarations (lower = more text colour = stronger stroke), or
  override the property per group:

  ```css
  /* e.g. a fixed semitransparent black outline everywhere */
  .status-bar:has(.status-bar-item.vimrc-support-vim-mode) .status-bar-item,
  .status-bar:has(.status-bar-item.vimrc-support-vim-mode) .vimrc-support-current-key {
    --pl-edge: rgb(0 0 0 / 0.35);
  }
  ```

### 5. Geometry: arrows, stroke, bar height, fonts

* **Arrow depth**: `--powerline-arrow` (left run, currently 18 px) and
  `--powerline-item-arrow` (right run, 10 px). Deeper = sharper, more "powerline";
  shallow = more subtle. All segments in one run must share the depth, so do not
  set it per item.
* **Stroke width**: `--powerline-outline` (1 px). The inset is a horizontal
  offset, so the visible perpendicular stroke is slightly thinner than the value
  on slanted edges; `1.5px`–`2px` reads clearly, `0px` gives plain filled
  chevrons with no separation.
* **Bar height**: `min-height: 27px` in the *status bar height* section. Segments
  stretch to the bar height automatically; the arrow angles change with the
  height, and the stroke inset stays 1 px, so re-check the look after changing it.
* **Text sizes**: `--powerline-mode-font-size`, `--powerline-chord-font-size`,
  `--powerline-key-font-size`. They fall back to `var(--font-ui-smaller)`.
* **Mode-block typography** (weight/letter-spacing/family) is in the mode-block
  rule:

  ```css
  .status-bar:has(.status-bar-item.vimrc-support-vim-mode) .status-bar-item.vimrc-support-vim-mode {
    font-family: var(--font-monospace), 'Cascadia Mono', Consolas, monospace;
    font-weight: 700;
    letter-spacing: 0.06em;
    padding: 0 calc(var(--pl-point) + 6px) 0 13px !important;
  }
  ```

  The left padding (13 px) is what separates the label from the bar edge; the
  right padding clears the arrow point (`point depth + 6px`). The chord/key
  segments use symmetric padding of the same `point + 6px`.

### 6. Accent pattern: which segments are coloured

Current rule: **left run end = mode block**, **left second = chord cap**,
**right run end = rightmost visible native item**, **right second = second-from-
right visible native item**. Everything else is `--powerline-inner-bg`.

* **Make everything neutral** (no mode colours except the mode block): override
  the two accent variables on the bar, e.g. inside the palette block:

  ```css
  --powerline-accent: var(--powerline-inner-bg);
  --powerline-accent-fg: var(--powerline-fg);
  --powerline-accent-dim: var(--powerline-inner-bg-hl);
  ```

  (This also removes the dim caps' colour difference; delete the per-mode accent
  rules if you want it permanent.)

* **Different accent items** on the right: replace the `:has(~ …)` / `:not(:has(~
  …))` candidate selectors in the right-run section. In `Obsidian` DOM order the
  status items are direct children of `.status-bar`; "rightmost visible native"
  is the selector ending `:not(:has(~ …))`, "second-from-right" is
  `:has(~ …):not(:has(~ … ~ …))`. The `:empty` / `[style*="display: none"]` parts
  are what skip hidden items — keep them when editing.

* **Hide the blank chord cap at rest**: the chord segment is deliberately kept
  visible when empty (that is the dim cap). To make it disappear when there is no
  pending chord, add:

  ```css
  .status-bar:has(.status-bar-item.vimrc-support-vim-mode)
    .status-bar-item.plugin-obsidian-vimrc-support:not(.vimrc-support-vim-mode):empty {
      visibility: hidden;   /* or display: none to remove its space */
    }
  ```

  With `display: none` the cap disappears and the pressed-key segment takes its
  place as the left run's inner end; with `visibility: hidden` the box stays (no
  layout shift) but the dim cap is invisible.

### 7. Pressed-key indicator

* Look is the `.vimrc-support-current-key` rules (last segment, ordinary inner
  colour, `order: -1`). To give it a different fill/text:

  ```css
  .status-bar:has(.status-bar-item.vimrc-support-vim-mode) .vimrc-support-current-key {
    --pl-base-fill: var(--powerline-accent-dim);  /* e.g. make it the dim colour */
    color: var(--powerline-accent-fg) !important;
  }
  ```

* To **hide it completely**, add
  `.status-bar .vimrc-support-current-key { display: none !important; }`
  (the script keeps running and re-appending it; the CSS rule wins).
* Behaviour (timing, which key names are shown) lives in `__Meta/key-prompt.js`,
  not in this CSS. `VIM_KEY_IDLE_MS` there is the 900 ms clear delay.

### 8. Bar edges, seam, windowed mode

* The runs are flush with the window borders because of
  `.status-bar:has(…) { padding: 0 !important; }`. To get a small inset back, add
  e.g. `padding-inline: 4px !important;` inside that rule — or only on the right
  side (`padding-inline-end`) if the far-right accent fights the window resize
  zone in a non-fullscreen window.
* `--powerline-seam` draws a 1 px ring in the bar colour outside the bar; set it
  to `0px` to disable.
* On narrow windows the two runs can overlap/clamp (fixed flex-shrink: 0); the
  spacer shrinks first, then the line can overflow toward the left. Nothing
  breaks, but if you use a small window you may prefer `--powerline-item-arrow`
  at `8px` and a smaller chord font.

### 9. Hover

Hover changes `--pl-fill` to `--pl-fill-hl` (per-segment hover colour) and the
stroke follows automatically. In light mode the hover colour is darker than the
normal fill, in dark mode lighter — this matches the theme's own hover direction.
To change it, edit `--powerline-inner-bg-hl` (ordinary segments) or the
`--pl-fill-hl` declarations for the accent segments in the right-run rules.

---

## Environment / Obsidian quirks discovered (for future debugging)

These were verified against this vault; useful if the snippet ever breaks after an
Obsidian/Minimal update.

1. **The bar is normally a floating pill.** Core CSS has
   `.status-bar { position: var(--status-bar-position) /* fixed */; width: auto;
   inset-inline-end: 0; padding: var(--size-4-1) }` and Minimal keeps it fixed —
   it is a shrink-to-fit pill at the bottom-right. The snippet makes it a
   full-width in-flow bar by setting `position: relative`, `min-height: 27px`,
   cancelling vertical padding and (now) inline padding. Remove that and the
   segments will not span the window.
2. **Minimal's bar background rule must be beaten with `!important`.**
   `body:not(.minimal-status-off) .status-bar { background-color:
   var(--background-primary) }` out-specifies core's variable-based rule, so the
   snippet forces both `background-color` and `--status-bar-background`.
3. **Status-bar DOM**: `.app-container > .status-bar > .status-bar-item` (divs,
   direct children in 1.14.4). The vimrc plugin:
   * inserts the chord item as the bar's **first child** (class
     `status-bar-item plugin-obsidian-vimrc-support`),
   * appends the mode item **last** (classes `status-bar-item
     plugin-obsidian-vimrc-support vimrc-support-vim-mode`, plus
     `data-vim-mode`).
   The JS Engine script appends `div.status-bar-item.vimrc-support-current-key`
   **after** those — the extra `.status-bar-item` class is why every right-run
   selector must exclude `.vimrc-support-current-key`, otherwise it is treated as
   a native item (it used to steal the rightmost accent and flicker on keypresses).
4. **How items hide**: core has `.status-bar-item:empty { display: none }`;
   `hide()`/`toggle()` set an **inline** `display: none` (serialised as
   `display: none;`). There is no `.is-hidden` on status items. The right-run
   accent candidates filter on `:not(:empty):not([style*="display: none"])`.
   The snippet must never force `display: inline-flex` on the right run — that
   un-hides hidden items (various-complements' always-empty item, hidden
   "0 properties" item, editor-status in non-markdown views).
5. **Snippet injection**: all CSS snippets are concatenated into one
   `<style type="text/css">` inserted after the theme stylesheet. No JS runs from
   a snippet, and a snippet can override theme rules with plain specific
   selectors or `!important` as needed.
6. **CSS feature support** (Obsidian 1.14.4 ≈ Chromium 130): `:has()`, `:is()`,
   complex `:not()`, `clip-path`, `color-mix()`, `:where()` all work. **Nested
   `:has()` inside `:has()` is invalid** (the "second-from-right item"
   selector therefore uses the sibling chain `~ A ~ B` instead of
   `:has(~ A:has(~ B))`).
7. **Custom-property fallback nuance**: for unregistered custom properties a
   value that is invalid at computed-value time (e.g. `color-mix()` on an old
   browser) makes the *using* declaration invalid → falls back to
   `unset/initial`, **not** to the `var(--x, fallback)` literal. Fine on
   Chromium 130; only relevant if supporting very old Obsidian builds.
8. **Why the arrow is a clip-path**: the Nerd Font powerline glyph (U+E0B0) is
   not available in this vault's fonts (renders as tofu), and border triangles
   cannot follow the status bar's height (they leave a wedge/seam). `clip-path`
   percentages follow the element's height exactly.
9. **Why the layout is flex flow**: an earlier revision absolutely positioned the
   mode block at the left edge because the bar packs items to the right with
   `justify-content: flex-end`. A generated `flex: 1` spacer pseudo-element plus
   negative `order` values pins both runs without absolute positioning (and avoids
   sync issues when the chord/key indicators appear/disappear).
10. **Shell/tooling notes** (not needed to use the snippet): rendering a
    preview needed headless Chrome. Under the DSH sandbox Chrome cannot start
    (named pipes blocked) — it needs to run outside the sandbox or with full file
    access. A gotcha found in the preview script: in PowerShell, array elements
    like `@($flag, '--window-size=' + $w + ',' + $h)` are parsed as *separate*
    elements (the comma binds tighter than `+`), which made Chrome see two
    targets; build argument arrays with explicit `+=` appends instead.

---

## Reference mapping: what was taken from the VS Code stylesheet

Reference: `D:\__TEST\vscode-snippets\vscode-powerline\powerline.css` (+ its
`NOTES.md`). It is used as a **pattern**, not a colour source.

**Taken over**

* two runs of segments pointing at each other (left `>`, right `<`) with the empty
  middle of the bar between them;
* the accent pattern: run ends in the mode colour, the segments next to them a
  dimmed version of it, everything else neutral;
* the per-segment separator — implemented here as a 1 px outline stroke along the
  chevron edge (VS Code used border triangles), so it follows the row height
  exactly and the fill stays uniform;
* segments tiling without gaps.

**Deliberately not taken over**

* VS Code's palette (dark blue bar, lime/olive accents, the mode-coloured bar
  background): this vault keeps its Minimal-theme bar colour and its own vim mode
  colours;
* VS Code's translucent "second" segments / 1 px end caps — the dimmed accent mix
  plays the same role without depending on what is behind the segment;
* VS Code geometry constants (22/28 px bar, 11 px arrows) — the values here are
  tuned for the 27 px Obsidian bar and the narrower native items;
* VSCodeVim-only elements (window filler segments, `Ln/Col` pill, etc.).

---

## Verification performed (when the design was finalised)

* Headless-Chrome preview harness rendering the real Minimal theme CSS +
  Obsidian core status-bar CSS and a mock status-bar DOM (11 variants: light,
  dark, insert, chord-empty, key-empty, key-shown, hidden/empty native items at
  the end and mid-list, long labels, hover, and a native 3× zoom page). All pages
  rendered from the exact final snippet file and were pixel-checked:
  accent fills `#3c6ebe` (outermost) / `#244272` (dimmed), inner `#af92c3` light /
  `#343535` dark, runs flush to the bar edges, pressed-key order
  `[mode, chord, current-key]`, no blank chevrons for hidden items, no accent
  flicker when the pressed-key element appears/disappears.
* An independent static CSS review was used during development; it caught the two
  real bugs that were then fixed (pressed-key leaking into the right run; hidden
  items being un-hidden by a forced `display`).

The preview harness lived in `%TEMP%\powerline-preview` and is disposable — it is
not part of the vault. Regenerate it if needed by copying `app.css` from
`D:\Obsidian\resources\obsidian.asar` (asar: JSON header at byte 16, length at
byte 12), the Minimal theme CSS from `.obsidian/themes/Minimal/theme.css`, and the
snippet itself into a page that implements the Obsidian DOM above.

---

## Known limitations / gotchas

* **Blank dim cap at rest** — the chord indicator keeps its dimmed segment even
  when no chord is pending (that is the second accent of the pattern). See §6 to
  hide it.
* **Accent detection is DOM-based.** Hidden items are detected only via `:empty`
  and inline `display: none`. An item hidden by a *stylesheet* rule (class /
  `visibility`) with content would still be counted as the rightmost item. None
  exist in this vault.
* **Windowed (non-fullscreen) mode**: the rightmost accent now touches the window
  edge, which is also the resize zone. If that gets annoying, re-add
  `padding-inline-end` on `.status-bar` (see §8).
* **Arrow angles depend on bar height.** If you change `min-height`, re-check the
  look; the stroke inset (`--powerline-outline`) stays 1 px and therefore looks
  slightly thinner/taller at other heights.
* **Very narrow windows** can overflow (fixed `flex-shrink: 0` on the runs). The
  spacer gives up its space first.
* The chord indicator's width changes with its text (it is in flow). That is
  intentional — the two indicators are normal flex items, so no fixed offsets
  need retuning when the mode label or chord grows.
* `displayChord: false` (no chord item) or `displayVimMode: false` (no mode item)
  are both handled: with no mode item, the `:has()`-guarded rules simply do
  nothing; with no chord item, the pressed-key indicator becomes the run's last
  segment (or nothing, if the script is absent too).

---

## Decision log (what changed and why)

1. **First attempt** migrated the arrow items as a single right-pointing run with
   filled dim arrowhead triangles. Rejected: the user wanted the same fill inside
   with a ~1 px outline stroke, two runs pointing at each other, and mode-coloured
   end accents.
2. **Second attempt** introduced the two facing runs, the outline layer, per-mode
   accents and flush edges. Bugs found in review: the pressed-key indicator (it
   also has `.status-bar-item`) was treated as a native item and stole the
   rightmost accent (visually it appeared at the far right and flickered while
   typing), and the forced `display` un-hid hidden status items.
3. **Third attempt** excluded the pressed-key element from the right run
   everywhere, stopped forcing `display`, filtered hidden/empty items, fixed the
   left-run order (final: mode → chord → pressed-key, pressed-key in ordinary
   colour) and cancelled the bar padding so the runs are flush with the window
   borders.
4. **File comment cleanup**: the long design/environment explanations moved into
   this note; the CSS now carries only brief section comments. The CSS *rules*
   are unchanged by that cleanup (verified token-for-token with comments
   stripped).

---

## Agent skill

A reusable agent skill records the working knowledge for future agent sessions on
this snippet — do-not-regress contract, Obsidian/Minimal facts, headless-Chrome
preview recipe, PowerShell/Chrome gotchas, pitfalls and the verification
checklist:

```
C:\Users\26328\.agents\skills\obsidian-powerline-statusbar\vim-mode-powerline.SKILL.md
```

(also mirrored to `.codex\skills\` and `.cc-switch\skills\` to match the other
installed skills). Skill loaders require the exact filename `SKILL.md`, so a
`SKILL.md` hardlink in that directory points at the renamed file — both names are
the same content. It ships `scripts/css-diff-ignore-comments.py`, which proves a
CSS edit only changed comments and checks brace/paren balance:

```
python css-diff-ignore-comments.py OLD.css NEW.css   # exit 0 = rules unchanged
python css-diff-ignore-comments.py --balance FILE.css
```
