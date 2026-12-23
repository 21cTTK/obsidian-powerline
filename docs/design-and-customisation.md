# Powerline design and customisation

The original `vim-mode-powerline.css` is now a [desktop plugin](../README.md). Its stylesheet is [styles.css](../styles.css).

## Customise the look

Use **Settings → Powerline** to set the bar height and arrow depth and choose whether to keep the empty chord visible. For colour or typography changes, create a separate Appearance snippet, for example `.obsidian/snippets/my-powerline-colours.css`. This keeps overrides separate from plugin updates. Enable your file in **Settings → Appearance → CSS snippets**.

This example changes the normal-mode blue, the two dim caps and the light bar. Each background drives the corresponding hover and outline colours.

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

The following properties live on the status bar. Prefix each name with `--powerline-` unless it starts with `--`.

| Property | Default and use |
| --- | --- |
| `--status-bar-background` | Light `#c19fd5`, dark `#1e1e1e`. Sets the space between the runs and the outer seam. |
| `fg` | Ordinary text is white in light mode and `#9a9a9a` in dark mode. |
| `normal-bg`, `insert-bg`, `visual-bg`, `replace-bg` | Blue `#3c6ebe`, green `#29bc3a`, orange `#d75f00`, red `#ff1a1a`. Each has a matching `-fg` property, white by default. |
| `accent`, `accent-fg` | The current mode's background and text colours. |
| `accent-dim` | 60% of the accent mixed with black. Increase the accent share to lighten both dim caps. |
| `inner-bg`, `inner-bg-hl` | The bar colour mixed with theme text, using 88% of the bar colour at rest and 64% on hover. |
| `height`, `depth` | 27 px and 10 px. Non-default settings override these properties on the bar. |
| `arrow`, `item-arrow` | Left and right arrow depths. Both use `depth` unless independently overridden. |
| `outline`, `seam` | A 1 px chevron stroke and a 1 px patch over theme hairlines. Set either to `0px` to remove it. |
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

- The plugin marks the active bar with `.powerline-bar`. Returning the fixed pill to normal document flow gives it the full window width. Zero padding and gap let both ends reach the window edges. A flexible `::before` spacer keeps the two runs apart. On very narrow windows the bar scrolls horizontally.
- The mode label (flex order −2) has a flat outside edge. The dimmed chord (flex order −1) follows it and stays visible when empty by default.
- Each segment has one polygon. Its background forms the stroke. Its `::before` inherits that polygon on a box inset only at the point. Each segment overlaps the previous one by exactly its arrow depth. This keeps the outline narrow and the fill continuous without special fonts or triangle glyphs.
- The right run stays in native DOM order. A mutation observer scoped to the bar tracks membership and attributes. A resize observer catches display changes such as an item becoming empty. Powerline scans from the right for two visible items and marks them with `data-powerline-part="end"` and `"dim"`. It leaves the native items' DOM, click handlers and labels in place.
- The accent follows the visible mode provider's `data-vim-mode`. Powerline uses Vimrc Support's mode and chord elements whenever available, even if Vimrc Support loads later.
- The standalone Vim adapter reads the editor's internal `cm.cm.state.vim` and listens for Vim events. If an Obsidian update removes that adapter, the built-in label falls back to **EDIT**. Vimrc Support can still supply its own mode and chord.
- Minimal overrides the bar background and several hover styles. Keep the bar background variable in sync with the actual background, and ensure hover changes the fill without hiding the outline.
- Disabling Powerline disconnects the observers, detaches editor events and removes the plugin's markers. Obsidian removes the plugin-owned status items and stylesheet.

## Verification

Open [the preview](../tests/preview.html) at 1,100 px or wider. Add `?dark&mode=replace` to show a dark red replacement-mode bar after the checks. The `core` and `theme` query parameters accept local `file:///` URLs for Obsidian's extracted `app.css` and Minimal's `theme.css`. The page reports the outcome in `body.dataset.result`.

For a live check in a test vault, try the following.

1. Enable Powerline alone. Check **EDIT** in a Markdown editor and **READ** in reading view.
2. Turn on Vim key bindings. Try `g`, `Escape`, `i`, `Escape`, `v`, `Escape`, `R`, `Escape`. Both ends should change colour together. Pending commands should clear when finished.
3. Turn off **Keep empty chord visible**. Check that the chord appears when you start a command with `g` and disappears when you cancel it with `Escape`.
4. Enable Vimrc Support with its mode and chord displays. Check that only one label and one cap appear. Toggle a native item and verify the accents follow the last two visible items.
5. Reload and disable Powerline. Check that native actions still work and the original status bar returns.
