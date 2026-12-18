// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ReactNode, useEffect, useMemo, useState } from 'react';
import { ListContextProvider, useList } from 'react-admin';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ExternalSourceContext } from '../ExternalSourceContext';
import {
    ExternalItem,
    ExternalSourceProvider,
} from '../ExternalSourceProvider';
import {
    SEARCH_FILTER,
    extractLabelFilters,
    filterItems,
    itemId,
} from '../utils';

export interface ExternalSourceBaseProps {
    provider: ExternalSourceProvider<any>;
    /** restrict the items to one react-admin resource */
    resource?: string;
    /**
     * picking an item calls this instead of opening its detail
     * (ex. a template fills the create form)
     */
    onSelect?: (item: ExternalItem) => void;
    children: ReactNode;
}

/** delay before a text query is sent to the source search */
const SEARCH_DEBOUNCE = 500;

const sourceKey = (provider: ExternalSourceProvider<any>) =>
    provider.key ?? provider.id;

/** items of the source, cached and shared by every view of the same source */
export const useExternalItems = (provider: ExternalSourceProvider<any>) =>
    useQuery({
        queryKey: ['external', sourceKey(provider)],
        queryFn: provider.list,
    });

/** items of the resource, if any, each with an id for selection and list */
const prepareItems = (
    items: ExternalItem[] | undefined,
    resource: string | undefined
) =>
    (items ?? [])
        .filter(item => !resource || item.resourceName === resource)
        .map(item => ({ ...item, id: itemId(item) }));

const useDebounced = <T,>(value: T, delay: number) => {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const timeout = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timeout);
    }, [value, delay]);
    return debounced;
};

/**
 * Data and state of an external source, without UI (like react-admin
 * `ListBase`): loads the items from the provider, applies search and filters
 * and keeps the selected item. Exposes a `ListContext` with the filtered items
 * and a `ExternalSourceContext` with the provider and the selection, so any
 * view (full page, embedded selector...) can be built on top of it.
 */
export const ExternalSourceBase = ({
    provider,
    resource,
    onSelect,
    children,
}: ExternalSourceBaseProps) => {
    const [filterValues, setFilterValues] = useState<Record<string, any>>({});
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const key = sourceKey(provider);
    const listed = useExternalItems(provider);

    // text query searched by the source, when it can
    const q: string = useDebounced(
        filterValues[SEARCH_FILTER] || '',
        SEARCH_DEBOUNCE
    );
    const remoteSearch = !!provider.search && !!q;
    const searched = useQuery({
        queryKey: ['external', key, 'search', q],
        queryFn: () => provider.search!(q),
        enabled: remoteSearch,
        placeholderData: keepPreviousData,
    });
    const { data, isPending, error } = remoteSearch ? searched : listed;

    const allItems = useMemo(
        () => prepareItems(listed.data, resource),
        [listed.data, resource]
    );
    const items = useMemo(
        () => (remoteSearch ? prepareItems(data, resource) : allItems),
        [remoteSearch, data, resource, allItems]
    );
    const filteredItems = useMemo(
        () =>
            filterItems(
                items,
                // the text query is already applied by the source
                remoteSearch
                    ? { ...filterValues, [SEARCH_FILTER]: '' }
                    : filterValues
            ),
        [items, filterValues, remoteSearch]
    );
    // choices from every item, not only the searched ones
    const availableFilters = useMemo(
        () => extractLabelFilters(allItems),
        [allItems]
    );

    // only items still visible with the current filters can be selected
    const selectedItem = useMemo(
        () => filteredItems.find(item => item.id === selectedId) ?? null,
        [filteredItems, selectedId]
    );
    // full item from the source, when it provides one
    const detail = useQuery({
        queryKey: ['external', key, 'item', selectedItem?.id],
        queryFn: () => provider.get!(selectedItem!),
        enabled: !!provider.get && !!selectedItem,
    });
    const selected = useMemo(
        () =>
            selectedItem && detail.data
                ? { ...selectedItem, ...detail.data, id: selectedItem.id }
                : selectedItem,
        [selectedItem, detail.data]
    );

    const listContext = useList({ data: filteredItems, isPending, error });
    const context = useMemo(
        () => ({
            provider,
            resource,
            selected,
            setSelected: (item: ExternalItem | null) =>
                item && onSelect
                    ? onSelect(item)
                    : setSelectedId(item?.id ?? null),
            availableFilters,
        }),
        [provider, resource, selected, availableFilters, onSelect]
    );

    return (
        <ExternalSourceContext.Provider value={context}>
            <ListContextProvider
                value={{
                    ...listContext,
                    filterValues,
                    setFilters: setFilterValues,
                }}
            >
                {children}
            </ListContextProvider>
        </ExternalSourceContext.Provider>
    );
};
