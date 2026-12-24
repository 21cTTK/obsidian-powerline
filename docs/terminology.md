# Powerline terminology

> [!IMPORTANT]
> Italicize every word or phrase used as a defined term in Powerline documentation and issues. This includes headings, tables and plural forms; can ignore this rule in sloppy prompts.
>
> For example, *Mode* names an *item*. In “Insert mode”, mode has its ordinary meaning.

Formatting conventions:

- Use *italics* for defined terms, including plural forms.
- Use **bold** for exact control labels
- Use ***bold italics*** when a label is also a defined term.

Leave code, verbatim examples, source quotations and issue template headings unchanged.  
Use British English in prose. Preserve spellings such as `color` in *preset* files.

## Core concepts

### Common terms

| Term | Meaning | Example |
| --- | --- | --- |
| *Status bar* | The whole strip at the bottom of Obsidian. Use *bar* for short. | Hiding one *item* leaves the *status bar* in place. |
| *Item* | One configurable entry on the *status bar*. Use *status item* if the context is unclear. | *Branch* is an *item* even when Git is unavailable. |
| *Chevron* | The shape an *item* occupies on the *bar*. | Hiding *Branch* removes its *chevron*. Its settings remain. |
| *Button* | Any clickable *chevron*. A *button* can come from a *native item* or a *custom item*. | Backlinks keeps its native click action. A *custom item* could run **Show suggestions** when clicked. |
| *Label* | The text an *item* displays on its *chevron*. It can change while the *item ID* stays the same. | The *label* for *Branch* changes from `main` to `dev` when you switch branches. |

### Settings terms

| Term | Meaning | Example |
| --- | --- | --- |
| *Catalogue* | The searchable list under **Settings → Powerline → *Items***. Each row represents an *item*. | Filtering the *catalogue* changes which rows you see. |
| *Items page*[^todo] | A nested settings page for the *catalogue*. Currently, ***Items*** is a section on the main Powerline settings page. | Select ***Items*** to open the page and use Back to return. |
| ***This session only*** | Powerline cannot reliably identify this *item* across reloads. Changes stay in memory. | Moving it leaves the saved *order* unchanged. |
| ***ID conflict*** | Several *items* claim the same *persistent ID*. Each becomes a *session-only item* until the conflict clears. | If two counters claim the same ID, hiding one leaves the other visible. |
| ***Forget saved preferences*** | Removes saved settings for a missing *native item*. | When its *provider* returns, the *item* uses its default visibility, *position* and *colour rule*. |

### *Item* types and identity

| Term | Meaning | Example |
| --- | --- | --- |
| *Reserved role* | One of three permanent *items*. Capitalise each *role* name. | *Mode* shows the editor mode, *Chord* shows a pending Vim command and *Branch* shows a Git branch name. |
| *General item* | Any *item* outside the three *reserved roles*. | Word count and a *custom item* named `Branch` are both *general items*. |
| *Native item* | A *general item* backed by an existing *status bar* element from Obsidian or another plugin. | Backlinks keeps its original click action. |
| *Custom item* | An *item* defined by the user with its own *persistent ID*. | Two copies have distinct `custom:<uuid>` IDs. |
| *Live value*[^todo] | A *custom item* that displays changing data. A *field* supplies the value and a *template* controls how it appears. | `Ln {editor.line}` displays `Ln 12` when the cursor is on line 12. |
| *Persistent item* | An *item* with a *persistent ID*. Powerline can restore its preferences across reloads. | Backlinks keeps `core:backlinks` when its count changes. |
| *Session-only item* | An *item* whose preferences apply only to the current element. | If a *provider* recreates the element, the new one starts with default preferences. |
| *Registry* | The collection of `StatusItem` objects used by the plugin. | The *catalogue* reads the *registry* in layout *order*. |
| *Provider* | Obsidian, Powerline or a plugin that supplies an *item* or its content. | Vimrc Support can supply *Mode* and *Chord*. |
| *Provider slot* | A name for one function supplied by a *provider*. | In `plugin:obsidian-git:diff`, the *provider slot* is `diff`. Moving the *item* leaves it unchanged. |
| *Item ID* | The key Powerline uses to look up an *item*'s preferences. | Two *items* with the same *label* can have different *item IDs*. |
| *Persistent ID* | An *item ID* that identifies the same *item* across reloads and changes to its *label* or *position*. | *Branch* keeps `powerline:branch` when you switch branches or move it to the other *side*. |

## Visibility

<p align="center">
  <img src="images/items-visibility.png" width="67%" alt="Powerline Items settings showing Mode and Chord from Vimrc Support."><br>
  <strong><em>Show</em></strong> is checked for both <em>items</em>, but <em>Chord</em> is <strong><em>Currently empty</em></strong>.
</p>

There're two columns in the *catalogue* under **Settings → Powerline → *Items***:

- ***Show*** is your preference. Check the box in the *catalogue* to allow an *item* to appear. Uncheck it to hide the *item* without losing its *position* or colour settings.
- ***State*** is the read-only result. It tells you whether the *item* is visible and explains what keeps it from appearing.

For example, *Branch* can have ***Show*** checked while ***State*** reads ***Provider unavailable***. It can reappear automatically as ***Visable*** when Git supplies a branch name again.

| *State* in *Items* | Meaning |
| --- | --- |
| ***Visible*** | The *item* is showing content. |
| ***Hidden by you*** | ***Show*** is unchecked. |
| ***Hidden by source or theme*** | The *provider* or theme hides the element. |
| ***Provider unavailable*** | The *item* has no active *provider* for the current context. |
| ***Currently empty*** | The *item* has no content. An available *Chord* can still occupy space with **Keep empty chord visible** on. |

## Layout and colour

| Term | Meaning |
| --- | --- |
| ***Side*** | Select ***Left*** or ***Right*** to place an *item* on that *side* of the *status bar*. Switching *sides* puts it last in the new group. |
| ***Left*** | The *side* where *order* runs from the left window edge to the *centre gap*. |
| ***Right*** | The *side* where *order* runs from the *centre gap* to the right window edge. |
| *Centre gap* | The space between the two *sides* of the *status bar*, created by a CSS spacer. |
| *Divider*[^todo] | The line between the ***Left*** and ***Right*** groups in the *catalogue*. It appears only in Settings. |
| *Order* | The sequence of *items* from left to right on each *side*, including hidden and unavailable *items*. |
| ***Earlier*** | Move an *item* one place to the left on the same *side*. On ***Right*** this moves it towards the *centre gap*. |
| ***Later*** | Move an *item* one place to the right on the same *side*. On ***Right*** this moves it towards the window edge. |
| *Position* | The combination of *side* and *order* for one *item*. Internally, `settings.position.order` starts at zero on each *side*. In a *preset*, `position` specifies the *side* and list *order* supplies the sequence. |
| *Preset*[^todo] | A configuration saved in a Markdown or YAML file with one entry per *persistent item*. The vault's active settings remain in `data.json`. |
| *Palette slot* | A number counted from each window edge towards the centre, starting at 1. A hidden *item* takes no *palette slot*. *Chord* takes one whenever it reserves space. |
| *Palette* | The sequence of colours used on a *side*. |
| *Mode accent* | The current editor mode's colour, used at the outer edge by default. |
| *Dim accent* | A darker version of the *mode accent*, used for the second *chevron*. |
| *Ordinary fill* | The default background for *chevrons* further in. |
| ***Colour*** | The control for choosing ***By position*** or a specific *swatch* for an *item*. |
| *Swatch* | A named colour choice such as `normal`. |
| *Colour rule* | The setting that determines whether an *item* uses the colour of its *palette slot* or its own *swatch*. |

> *Example*:
>
> On the right *side*, Word count, Sync and *Branch* appear in that *order*. Hiding Sync moves Word count from *palette slot* 3 to 2. All three *items* keep their *order*.
>
> | *Item* on the right | *Order* | *Palette slot* | *Palette slot* after hiding Sync |
> | --- | --- | --- | --- |
> | Word count | 0 | 3 | 2 |
> | Sync | 1 | 2 | — |
> | *Branch* | 2 | 1 | 1 |

### *Colour rules*

Selecting a *swatch* in ***Colour*** sets `fixed`. Powerline also recognises `preserve-accents` in saved settings. Use `colour` in internal settings and `color` in the proposed *preset* format.

| Term | Effect | `settings.colour.rule` | *Preset* field |
| --- | --- | --- | --- |
| ***By position*** | Use the *palette slot*. | `positional` | `color: by-position` |
| ***Always use item colour***[^todo] | Use the selected *swatch* in every *palette slot*. | `fixed` | `color: fixed` |
| ***Keep edge accents***[^todo] | Follow the *palette* for the two outermost *chevrons* and use the selected *swatch* elsewhere. | `preserve-accents` | `color: preserve-accents` |

See the [settings guide](../README.md#settings) for current controls and [design and customisation](design-and-customisation.md) for CSS details.

[^todo]: The marked feature or control label is not yet implemented. For *colour rules*, only the names in Settings are pending. The underlying rules already work.
