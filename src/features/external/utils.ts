// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ExternalItem } from './ExternalSourceProvider';

/** reserved filter keys, the others are label categories */
export const SEARCH_FILTER = 'q';
export const TYPE_FILTER = 'resourceName';

export const itemId = (item: ExternalItem) =>
    item.id ??
    [item.resourceName, item.name, item.metadata?.version]
        .filter(Boolean)
        .join(':');

export const displayName = (item: ExternalItem) =>
    item.metadata?.name || item.name;

/** label categories with their values, from `category:value` labels */
export const extractLabelFilters = (
    items: ExternalItem[]
): Record<string, string[]> => {
    const filters: Record<string, Set<string>> = {};
    items.forEach(item => {
        (item.metadata?.labels || []).forEach(label => {
            const [key, value] = label.split(':');
            if (key && value) {
                if (!filters[key]) filters[key] = new Set();
                filters[key].add(value);
            }
        });
    });
    return Object.fromEntries(
        Object.entries(filters).map(([k, v]) => [k, Array.from(v)])
    );
};

/**
 * Search on name and description, type filter, then every active label
 * category must match at least one of its selected values.
 */
export const filterItems = <T extends ExternalItem>(
    items: T[],
    filterValues: Record<string, any>
): T[] => {
    const search = (filterValues[SEARCH_FILTER] || '').toLowerCase();
    const types: string[] = filterValues[TYPE_FILTER] || [];
    const categories = Object.keys(filterValues).filter(
        c =>
            c !== SEARCH_FILTER &&
            c !== TYPE_FILTER &&
            filterValues[c]?.length > 0
    );

    return items.filter(item => {
        if (
            search &&
            ![item.metadata?.name, item.metadata?.description, item.name].some(
                field => (field || '').toLowerCase().includes(search)
            )
        )
            return false;
        if (types.length > 0 && !types.includes(item.resourceName ?? ''))
            return false;

        const labels = item.metadata?.labels || [];
        return categories.every(cat =>
            filterValues[cat].some((val: string) =>
                labels.includes(`${cat}:${val}`)
            )
        );
    });
};
