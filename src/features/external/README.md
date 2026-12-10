# External sources

Explorer of resources living outside the project (hub, templates, data
packages), to list, inspect and import or pick them.

## Layers

| Layer | What | Where |
| --- | --- | --- |
| Data | contract `ExternalSourceProvider` (`list`, `search?`, `get?`, `import?`) | `ExternalSourceProvider.ts` |
| Data | the one implementation, for any source exposing the external api | `externalApiProvider.ts` |
| Controller | loading, search, filters, selection, no look | `ExternalSourceBase` |
| Parts | filter bar, card grid, card parts, detail, toolbar | `components/` |
| Recipes | list (`ExternalListView`), list and detail without frame (`ExternalExplorer`), full page (`ExternalSourcePage`) | `components/` |

A source configures the provider (`useExternalApiProvider`) in its own feature
folder and uses a recipe, passing its specific parts via slots. Nothing
source specific lives here. A source with a page of its own (ex. tabs) puts
`ExternalExplorer` inside `ExternalSourceBase`.

## Slots

| Slot | Type | Contract |
| --- | --- | --- |
| `filters` | `{ search?, types?, labels? }` | what the filter bar shows (only labels by default) |
| `leading` | element | card shown before the items (with it the grid shows also without items) |
| `cell` | element | wrapper of each card (one per row by default) |
| `card` | element | card of each item, any look: item and click from `useExternalCard` |
| `detailContent`, `detailActions` | component `({ item })` | body and extra actions of the detail |

Elements for what is fixed or reads the record context; components receiving
`item` for what depends on the selected item.

## Behavior

`onSelect` of `ExternalSourceBase` decides what a click does: without it the
detail opens (hub), with it the caller gets the item (templates fill the
create form).

## Cards

Cards are not merged into one configurable card. Share behavior and small
parts, keep the look in each card:

- `useExternalCard()` → `{ item, isSelected, select }`, no look;
- `ExternalCardFrame`: the flat bordered frame (selection, click), content
  free, no options;
- `ExternalDescription`, `ExternalLabels`, `ExternalTypeChips`: optional parts;
- `ExternalCard` is the default; another source writes its own card and passes
  it as `card`, without changing this folder.

Avoid adding props to shared parts for a single source: compose instead.
