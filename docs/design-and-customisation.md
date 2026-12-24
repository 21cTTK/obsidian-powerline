# Powerline design and customisation

The original `vim-mode-powerline.css` is now a [desktop plugin](../README.md). Its stylesheet is [styles.css](../styles.css). See [Powerline terminology](terminology.md) for the distinction between an *item*'s *position* and its *palette slot*.

## Customise the look

Under **Settings → Powerline**, adjust ***Bar* height (px)**, **Arrow depth (px)** and **Keep empty chord visible**. For colour or typography changes, create a separate Appearance snippet, for example `.obsidian/snippets/my-powerline-colours.css`. This keeps overrides separate from plugin updates. Enable your file in **Settings → Appearance → CSS snippets**.

This example changes the blue used in Normal mode, the *dim accent* on both *sides* and the *status bar* background in the light theme.

```css
body .status-bar.powerline-bar {
  --powerline-normal-bg: #365b9c;
  --powerline-normal-fg: #fff;
  --powerline-accent-dim: color-mix(in srgb, var(--powerline-accent) 75%, #000);
  --powerline-mode-font-size: 14px;
}

body.theme-light .status-bar.powerline-bar {
  --status-bar-background: #c8b3df;
  --powerline-fg: #22152d;
}
```

The following properties live on the *status bar*. Prefix each name with `--powerline-` unless it starts with `--`.

| Property | Default and use |
| --- | --- |
| `--status-bar-background` | Light `#c19fd5`, dark `#1e1e1e`. Colours the *centre gap* and the outer seam. |
| `fg` | Ordinary text is white in light mode and `#9a9a9a` in dark mode. |
| `normal-bg`, `insert-bg`, `visual-bg`, `replace-bg` | Blue `#3c6ebe`, green `#29bc3a`, orange `#d75f00`, red `#ff1a1a`. Each has a matching `-fg` property, white by default. |
| `accent`, `accent-fg` | Background and text colours for the *mode accent*. |
| `accent-dim` | 60% of the *mode accent* mixed with black. Increase the share to lighten the *dim accent* on both *sides*. |
| `inner-bg`, `inner-bg-hl` | *Ordinary fill* uses 88% *bar* colour at rest and 64% on hover, mixed with the theme text colour. |
| `height`, `depth` | 27 px and 10 px. Non-default settings override these properties on the *bar*. |
| `arrow`, `item-arrow` | Left and right arrow depths. Both use `depth` unless independently overridden. |
| `outline`, `seam` | A 1 px *chevron* stroke and a 1 px patch over theme hairlines. Set either to `0px` to remove it. |
| `mode-font-size`, `chord-font-size` | The theme's `--font-ui-smaller`. |

For a deeper left arrow and a heavier outline, use the same scoped selector.

```css
body .status-bar.powerline-bar {
  --powerline-arrow: 18px;
  --powerline-item-arrow: 10px;
  --powerline-outline: 1.5px;
}
```

## Layout and integration

- The active *status bar* has the class `.powerline-bar`. It spans the window in normal document flow and scrolls horizontally at narrow widths. A flexible `::before` spacer creates the *centre gap*.
- Powerline assigns each *item* a *side* and an *order*. `data-powerline-side` sets the *chevron* direction and `--pl-order` places it before or after the spacer. Native elements keep their original DOM order, *labels* and click handlers.
- Each *chevron* uses a polygon for its outline. Its `::before` inherits the polygon and draws the fill inset at the point. Neighbouring *chevrons* overlap by the arrow depth.
- When an *item* appears, changes size or disappears, Powerline recalculates *palette slots* from each window edge. The outermost *chevron* gets `data-powerline-accent="end"` and a flat outside edge. The next gets `data-powerline-accent="dim"`. A fixed *swatch* changes the fill without changing the *palette slot*.
- *Mode* supplies the *mode accent* through `data-vim-mode` on the element marked `data-powerline-part="mode"`. Hiding *Mode* leaves the *mode accent* active. Powerline can use Vimrc Support's *Mode* and *Chord* elements even when that *provider* loads later.
- The standalone Vim adapter reads the editor's internal `cm.cm.state.vim` and listens for Vim events. If an Obsidian update removes that adapter, the built-in *label* falls back to **EDIT**. Vimrc Support can still supply *Mode* and *Chord*.
- Minimal overrides the *bar* background and several hover styles. Keep the *bar* background variable in sync with the actual background, and ensure hover changes the fill without hiding the outline.
- Disabling Powerline disconnects the observers, detaches editor events and removes the plugin's markers. Obsidian removes the plugin-owned *status items* and stylesheet.

## Verification

Open [the preview](../tests/preview.html) at 1,100 px or wider. Add `?dark&mode=replace` to show the dark theme in Replace mode after the checks. The `core` and `theme` query parameters accept local `file:///` URLs for Obsidian's extracted `app.css` and Minimal's `theme.css`. The page reports the outcome in `body.dataset.result`.

For a live check in a test vault, try the following.

1. Enable Powerline alone. Check **EDIT** in a Markdown editor and **READ** in reading view.
2. Turn on Vim key bindings. Try `g`, `Escape`, `i`, `Escape`, `v`, `Escape`, `R`, `Escape`. With ***By position*** selected, the *mode accent* should change at both edges. *Chord* should clear after each command.
3. Turn off **Keep empty chord visible**. Check that *Chord* appears when you start a command with `g` and disappears when you cancel it with `Escape`.
4. Enable both the mode *label* and the pending Vim command display in Vimrc Support. Check that *Mode* and *Chord* each appear once. Hide the outermost *item* on the right. The next two *chevrons* should take the *mode accent* and *dim accent* respectively.
5. Reload and disable Powerline. Check that native actions still work and the original *status bar* returns.
