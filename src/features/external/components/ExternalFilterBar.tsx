// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useMemo } from 'react';
import {
    useListContext,
    useTranslate,
    FilterForm,
    SelectArrayInput,
    TextInput,
} from 'react-admin';
import { Box, Divider } from '@mui/material';
import { useExternalSource } from '../ExternalSourceContext';
import { SEARCH_FILTER, TYPE_FILTER } from '../utils';

const selectSx = {
    '& .MuiInputLabel-root:not(.MuiInputLabel-shrink)': {
        transform: 'none',
        bottom: 0,
        left: 10,
        display: 'flex',
        alignItems: 'center',
    },
};

const toChoices = (values: string[]) => values.map(v => ({ id: v, name: v }));

export interface ExternalFilterBarProps {
    /** text search on the items (default false) */
    search?: boolean;
    /**
     * filter by resource type, when the items are of several resources
     * (default false)
     */
    types?: boolean;
    /** filters by label category, when the items have any (default true) */
    labels?: boolean;
}

/** Optional search on name and description, type and label filters. */
export const ExternalFilterBar = ({
    search = false,
    types = false,
    labels = true,
}: ExternalFilterBarProps) => {
    const translate = useTranslate();
    const { data } = useListContext();
    const { provider, resource, availableFilters } = useExternalSource();
    // only items of several resources can be filtered by type
    const showType = types && !resource;
    const prefix = `pages.${provider.id}`;

    const searchFilter = useMemo(
        () => [
            <TextInput
                key={SEARCH_FILTER}
                source={SEARCH_FILTER}
                label={translate(`${prefix}.search.title`)}
                alwaysOn
                resettable
                fullWidth
                helperText={false}
            />,
        ],
        [translate, prefix]
    );

    const selectFilters = useMemo(() => {
        // types among the visible items
        const typeChoices = Array.from(
            new Set((data ?? []).map(item => item.resourceName).filter(Boolean))
        );
        const typeFilter =
            showType && typeChoices.length > 0
                ? [
                      <SelectArrayInput
                          key={TYPE_FILTER}
                          source={TYPE_FILTER}
                          label={translate(`${prefix}.resource_type`)}
                          choices={toChoices(typeChoices)}
                          sx={selectSx}
                          alwaysOn
                          helperText={false}
                      />,
                  ]
                : [];

        return [
            ...typeFilter,
            ...Object.entries(labels ? availableFilters : {}).map(
                ([category, values]) => (
                    <SelectArrayInput
                        key={category}
                        source={category}
                        label={category}
                        choices={toChoices(values)}
                        sx={selectSx}
                        alwaysOn
                        helperText={false}
                    />
                )
            ),
        ];
    }, [data, showType, labels, availableFilters, translate, prefix]);

    if (!search && selectFilters.length === 0) return null;

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
                width: '100%',
                mb: 2,
            }}
        >
            {search && (
                <Box
                    sx={{
                        width: '100%',
                        '& .RaFilterForm-filterFormInput': { width: '100%' },
                    }}
                >
                    <FilterForm filters={searchFilter} />
                </Box>
            )}

            {selectFilters.length > 0 && (
                <>
                    {search && <Divider />}
                    <Box
                        sx={{
                            flexWrap: 'wrap',
                            gap: 1,
                            '& .RaFilterForm-filterFormInput': {
                                minWidth: 160,
                                paddingTop: 0,
                            },
                        }}
                    >
                        <FilterForm filters={selectFilters} />
                    </Box>
                </>
            )}
        </Box>
    );
};
