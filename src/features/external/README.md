# External sources

Resources living outside the project (hub, templates, data packages), listed,
searched and read like any react-admin list. What is done with an item
(import, fill a form) belongs to who shows the source, not to this folder.

## Layers

| Layer      | What                                                                     | Where                       |
| ---------- | ------------------------------------------------------------------------ | --------------------------- |
| Data       | contract `ExternalSourceProvider` (`list`, `search?`, `get?`): read only | `ExternalSourceProvider.ts` |
| Data       | the one implementation, for any source exposing the external api         | `externalApiProvider.ts`    |
| Controller | loading, search, filters, selection, no look (like `ListBase`)           | `ExternalSourceBase`        |
| Hooks      | selection, card behavior, filter choices and props                       | `use*.ts(x)`                |

`ExternalSourceBase` exposes a react-admin `ListContext` (filtered items,
`filterValues`, `setFilters`) and an `ExternalSourceContext` (provider,
`selected`, `setSelected`). Everything else is plain react-admin and console
components, composed by the source page: no recipes, no option bags.

## Showing a source

```tsx
<ExternalSourceBase provider={useMySource()}>
    {selected ? (
        <>
            <TopToolbar>
                <Button
                    label="ra.action.back"
                    onClick={() => setSelected(null)}
                />
                <MyImportButton item={selected} />
            </TopToolbar>
            <SimpleShowLayout record={selected}>…</SimpleShowLayout>
        </>
    ) : (
        <>
            <FilterForm
                filters={[
                    <TextInput source="q" alwaysOn />,
                    ...useExternalLabelFilters(),
                ]}
            />
            <GridList linkType={false} component={<Grid size={{ md: 6 }} />}>
                <MyCard />
            </GridList>
        </>
    )}
</ExternalSourceBase>
```

-   **Filters** are inputs passed to `FilterForm`: `q` searches name and
    description, `resourceName` the type (`useExternalTypeChoices`), any other
    source a label category (`useExternalLabelFilters` gives one input each).
    Multiple choice inputs spread `SELECT_ARRAY_FILTER_PROPS`, as list
    filters spread `FILTER_INPUT_PROPS`.
-   **Selection**: `onSelect` of `ExternalSourceBase` decides what a click
    does: without it the item is selected (detail), with it the caller gets
    the item (templates fill the create form).
-   **Import** is an action of the page, like a create: a hook with the
    mutation and its `onSuccess` / `onError` (ex. `useHubImport`,
    `useDatapackageImport`) and a button using it.

## Cards

Each source writes its own card (`HubCard`, `TemplateCard`, `DatasetCard`)
with MUI and react-admin parts (`StyledTemplate`, `CardActionArea`,
`ChipField`, `LabelsField`); `useExternalCard()` gives `{ item, isSelected,
select }` to link it to the selection.

Add here only what more sources share and has logic of its own: a component
that only sets options of a react-admin or console one is not added.
