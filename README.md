# Powerline

> [!IMPORTANT]
> Still under development. This is README is AI-generated and not reviewed.

An outlined Powerline status bar for Obsidian desktop. The left side shows the current mode and any pending Vim command. The right side keeps Obsidian's status items and their click actions. Both ends change colour with the mode.

![Normal mode with a pending g command on a light theme, then insert mode on a dark theme](tests/powerline.png)

## Install

1. Create `.obsidian/plugins/powerline/` in your vault. Copy [manifest.json](manifest.json), [main.js](main.js) and [styles.css](styles.css) there. There is no build step.
2. If you used the original snippet, disable **vim-mode-powerline** under **Settings → Appearance → CSS snippets**.
3. In **Settings → Community plugins**, refresh the list and enable **Powerline**. Look under **Settings → Powerline** for the controls.

Powerline works with the default theme and Minimal. It requires Obsidian desktop 1.14.4 or later. Testing used 1.15.1.

## Modes and Vim chords

- With **Vimrc Support**, Powerline uses the existing mode label and chord when available, including custom labels and emoji.
- With **Vim key bindings** alone, Powerline reads the active editor's mode and pending command. It never changes key bindings.
- Without a Vim mode label, **EDIT**, **READ** and **VAULT** identify plain editing, reading and other views.

## Settings

| Control | Default | Effect |
| --- | --- | --- |
| Keep empty chord visible | On | Keep the dim cap visible between commands. |
| Bar height | 27 px | Set the minimum height to 22–40 px. |
| Arrow depth | 10 px | Set both runs to 4–18 px. |

Changes apply immediately and are saved per vault in `data.json`. **Reset** restores the defaults. You can also [customise the palette and geometry with CSS](docs/design-and-customisation.md).

## Development

Edit the three plugin files directly. Reload the plugin after changes. For example, with the Obsidian CLI enabled in a test vault, run `obsidian vault="Obsidian Sandbox" plugin:reload id=powerline`. The ID is `powerline` even if the development checkout is named `obsidian-powerline`.

Open [tests/preview.html](tests/preview.html) in a Chromium browser at desktop width to run the regression checks. The page uses a small mock Obsidian host. The [design notes](docs/design-and-customisation.md) include the live-vault checks and preview options.
