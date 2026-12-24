# Powerline

> [!IMPORTANT]
> Still under development. This README is AI-generated and has not been reviewed.

Powerline gives each *item* on Obsidian's desktop *status bar* an outlined *chevron*. By default, *Mode* and *Chord* appear on the left. Other *items* appear on the right and keep their original click actions. Both edges use the *mode accent* by default.

![Normal mode with a pending g command on a light theme, then Insert mode on a dark theme](tests/powerline.png)

## Install

1. Create `.obsidian/plugins/powerline/` in your vault. Copy [manifest.json](manifest.json), [main.js](main.js) and [styles.css](styles.css) there. There is no build step.
2. If you used the original snippet, disable **vim-mode-powerline** under **Settings → Appearance → CSS snippets**.
3. In **Settings → Community plugins**, refresh the list and enable **Powerline**. Look under **Settings → Powerline** for the controls.

Powerline works with the default theme and Minimal. It requires Obsidian desktop 1.14.4 or later. Testing used 1.15.1.

## *Mode*, *Chord* and *Branch*

These three *items* always have a row in ***Items***, even when their *provider* is unavailable.

- ***Mode*** shows the current editor mode. Outside Vim, **EDIT**, **READ** and **VAULT** identify plain editing, reading and other views.
- ***Chord*** shows a pending Vim command, such as `g`. Powerline uses *Mode* and *Chord* from **Vimrc Support** when available, including custom *labels* and emoji. With **Vim key bindings** alone it reads the active editor without changing key bindings.
- ***Branch*** uses the branch name supplied by Obsidian Git. Git status and diff are separate *items*.

## Settings

| Control | Default | Effect |
| --- | --- | --- |
| Keep empty chord visible | On | Keep an empty *chevron* between commands when *Chord* is available and ***Show*** is checked. |
| *Bar* height (px) | 27 px | Set the minimum height to 22–40 px. |
| Arrow depth (px) | 10 px | Set the arrow depth on both *sides* to 4–18 px. |

**Reset** restores only these three settings. Changes apply immediately. Powerline saves persistent settings per vault in `data.json`.

### *Items*

Search the *catalogue* under **Settings → Powerline → *Items***. Check ***Show*** to allow an *item* to appear. ***State*** explains why a checked *item* might still be missing from the *bar*.

Expand an *item* to change ***Side***, move it ***Earlier*** or ***Later***, or choose a ***Colour***. ***By position*** follows the *palette*. Selecting a *swatch* keeps that colour when the *item* moves. Powerline does not save changes marked ***This session only***.

See [Powerline terminology](docs/terminology.md) for the meaning of each ***State*** and the *colour rules*, or [customise the *palette* and geometry with CSS](docs/design-and-customisation.md).

## Development

Edit the three plugin files directly. Reload the plugin after changes. For example, with the Obsidian CLI enabled in a test vault, run `obsidian vault="Obsidian Sandbox" plugin:reload id=powerline`. The ID is `powerline` even if the development checkout is named `obsidian-powerline`.

Open [tests/preview.html](tests/preview.html) in a Chromium browser at desktop width to run the regression checks. The page uses a small mock Obsidian host. The [design notes](docs/design-and-customisation.md) include the live-vault checks and preview options.
