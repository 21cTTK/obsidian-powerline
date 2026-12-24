# Powerline terminology

> [!IMPORTANT]
> Italicize every word or phrase used as a defined term in Powerline documentation and issues. This includes headings, tables and plural forms.
>
> For example, *Mode* names an *item*. In “Insert mode”, mode has its ordinary meaning.

Use **bold** for exact control labels and ***bold italics*** when a label is also a defined term. Leave code, verbatim examples, source quotations and issue template headings unchanged. Use British English in prose. Preserve spellings such as `color` in *preset* files.

## *Items* and identity

| Term | Meaning | Example |
| --- | --- | --- |
| *Status bar* | The whole strip at the bottom of Obsidian. Use *bar* for short. | Hiding one *item* leaves the *status bar* in place. |
| *Item* | One configurable entry on the *status bar*. Use *status item* if the context is unclear. | *Branch* is an *item* even when Git is unavailable. |
| *Chevron* | The shape an *item* occupies on the *bar*. | Hiding *Branch* removes its *chevron*. Its settings remain. |
| *Catalogue* | The searchable list under **Settings → Powerline → *Items***. Each row represents an *item*. | Filtering the *catalogue* changes which rows you see. |
| *Registry* | The collection of `StatusItem` objects used by the plugin. | The *catalogue* reads the *registry* in layout *order*. |
| *Reserved role* | One of three permanent *items*. Capitalise each *role* name. | *Mode* shows the editor mode, *Chord* shows a pending Vim command and *Branch* shows a Git branch name. |
| *General item* | Any *item* outside the three *reserved roles*. | Word count and a *custom item* named `Branch` are both *general items*. |
| *Native item* | A *general item* backed by an existing *status bar* element from Obsidian or another plugin. | Backlinks keeps its original click action. |
| *Custom item* | An *item* defined by the user with its own *persistent ID*. | Two copies have distinct `custom:<uuid>` IDs. |
| *Provider* | Obsidian, Powerline or a plugin that supplies an *item* or its content. | Vimrc Support can supply *Mode* and *Chord*. |
| *Provider slot* | A name for one function supplied by a *provider*. | In `plugin:obsidian-git:diff`, the *provider slot* is `diff`. Moving the *item* leaves it unchanged. |
| *Item ID* | The key used to look up preferences. | The *item ID* is `powerline:branch` even when the displayed branch changes from `main` to `dev`. |
| *Persistent item* | An *item* with a *persistent ID*. Powerline can restore its preferences across reloads. | Backlinks keeps `core:backlinks` when its count changes. |
| *Session-only item* | An *item* whose preferences apply only to the current element. | ***This session only*** means Powerline will not save the changes. ***ID conflict*** means several *items* claimed the same *persistent ID*. |

## Visibility

***Show*** records a preference. ***State*** describes the current result. For example, a checked *Branch* can still say ***Provider unavailable***.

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
| *Side* | ***Left*** or ***Right*** of the *centre gap*. Choose a *side* in the *catalogue*. |
| *Centre gap* | The space between the two *sides* of the *status bar*, created by a CSS spacer. |
| *Divider* | The proposed line between the *Left* and *Right* groups in the *catalogue*. It appears only in Settings. |
| *Order* | Sequence from left to right on each *side*, including hidden and unavailable *items*. **Earlier** and **Later** change this sequence. |
| *Position* | The combination of *side* and *order* for one *item*. Internally, `settings.position.order` starts at zero on each *side*. In a *preset*, `position` specifies the *side* and list *order* supplies the sequence. |
| *Palette slot* | A number counted from each window edge towards the centre, starting at 1. A hidden *item* takes no *palette slot*. *Chord* takes one whenever it reserves space. |
| *Palette* | The sequence of colours used on a *side*. |
| *Mode accent* | The current editor mode's colour, used at the outer edge by default. |
| *Dim accent* | A darker version of the *mode accent*, used for the second *chevron*. |
| *Ordinary fill* | The default background for *chevrons* further in. |
| *Swatch* | A named colour choice such as `normal`. A *colour rule* determines when an *item* uses its own *swatch*. |

For example, suppose the right *side* contains Word count, Sync and *Branch*, in that *order*. Hiding Sync changes the *palette slot* of Word count while preserving the *order* of all three *items*.

| *Item* on the right | *Order* | *Palette slot* | *Palette slot* after hiding Sync |
| --- | --- | --- | --- |
| Word count | 0 | 3 | 2 |
| Sync | 1 | 2 | — |
| *Branch* | 2 | 1 | 1 |

### *Colour rules*

The **Colour** control currently offers ***By position*** and individual *swatches*. Selecting a *swatch* sets `fixed`. The labels ***Always use item colour*** and ***Keep edge accents*** are proposed for the *palette* editor. The *preset* format is also a proposal. Keep `colour` in the internal settings and `color` in the *preset*.

| *Colour rule* | Effect | `settings.colour.rule` | *Preset* field |
| --- | --- | --- | --- |
| ***By position*** | Use the *palette slot*. | `positional` | `color: by-position` |
| ***Always use item colour*** | Use the selected *swatch* in every *palette slot*. | `fixed` | `color: fixed` |
| ***Keep edge accents*** | Follow the *palette* for the two outermost *chevrons* and use the selected *swatch* elsewhere. | `preserve-accents` | `color: preserve-accents` |

## Terms used in proposals

| Term | Meaning |
| --- | --- |
| *Items page* | The proposed nested page for the *catalogue*. Today ***Items*** is a section of Powerline settings. |
| *Command button* | A *custom item* that runs an Obsidian command. Its *item ID* identifies the button. The *command ID* identifies the action. |
| *Live value* | A *custom item* that displays changing data. A *field* supplies a value and a *template* controls its presentation. |
| *Preset* | A saved configuration in a Markdown or YAML file. Each *persistent item* has its own entry. The active settings for the vault remain in `data.json`. |

See the [settings guide](../README.md#settings) for current controls and [design and customisation](design-and-customisation.md) for CSS details.
