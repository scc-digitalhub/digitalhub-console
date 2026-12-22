// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ReactElement, useMemo } from 'react';
import { SelectArrayInput, useListContext } from 'react-admin';
import { useExternalSource } from './ExternalSourceContext';

/**
 * Filters of an external source are plain react-admin inputs in a
 * `FilterForm`, chosen by who shows the source: `q` searches name and
 * description, `resourceName` filters by type, any other source filters by
 * the labels of that category. These hooks give what depends on the items.
 */

const toChoices = (values: string[]) => values.map(v => ({ id: v, name: v }));

/**
 * Props of the multiple choice filters, spread on each `SelectArrayInput`
 * (as `FILTER_INPUT_PROPS` for `SelectInput`): always shown, label centred
 * in the empty input.
 */
export const SELECT_ARRAY_FILTER_PROPS = {
    alwaysOn: true,
    helperText: false as const,
    sx: {
        minWidth: 160,
        '& .MuiInputLabel-root:not(.MuiInputLabel-shrink)': {
            transform: 'none',
            bottom: 0,
            left: 10,
            display: 'flex',
            alignItems: 'center',
        },
    },
};

/** types among the listed items, as choices of the `resourceName` filter */
export const useExternalTypeChoices = () => {
    const { data } = useListContext();

    return useMemo(
        () =>
            toChoices(
                Array.from(
                    new Set(
                        (data ?? [])
                            .map(item => item.resourceName)
                            .filter(Boolean)
                    )
                )
            ),
        [data]
    );
};

/**
 * One `SelectArrayInput` per label category of the items (`category:value`
 * labels), to add to the filters.
 */
export const useExternalLabelFilters = (): ReactElement[] => {
    const { availableFilters } = useExternalSource();

    return useMemo(
        () =>
            Object.entries(availableFilters).map(([category, values]) => (
                <SelectArrayInput
                    key={category}
                    source={category}
                    label={category}
                    choices={toChoices(values)}
                    {...SELECT_ARRAY_FILTER_PROPS}
                />
            )),
        [availableFilters]
    );
};
