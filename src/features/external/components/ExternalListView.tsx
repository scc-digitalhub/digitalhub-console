// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ReactElement } from 'react';
import { ListView, useListContext } from 'react-admin';
import { Box } from '@mui/material';
import { GridList } from '../../../common/components/layout/GridList';
import { Empty } from '../../../common/components/layout/Empty';
import { useExternalSource } from '../ExternalSourceContext';
import { ExternalFilterBar, ExternalFilterBarProps } from './ExternalFilterBar';
import { ExternalCard } from './ExternalCard';

export interface ExternalListViewProps extends ExternalCardGridProps {
    /** search and filters shown above the cards */
    filters?: ExternalFilterBarProps;
}

/**
 * Filters plus the grid of cards, customized via the grid slots. Without
 * items the empty message is shown, unless a `leading` card is there.
 */
export const ExternalListView = ({
    filters,
    ...grid
}: ExternalListViewProps) => {
    const { total, isPending } = useListContext();
    const { provider } = useExternalSource();
    const empty = !isPending && total === 0 && !grid.leading;

    return (
        <>
            <ExternalFilterBar {...filters} />
            {empty ? (
                <Empty resource={provider.id} hasCreate={false} />
            ) : (
                <ExternalCardGrid {...grid} />
            )}
        </>
    );
};

export interface ExternalCardGridProps {
    /** card shown before the items (ex. "start from scratch") */
    leading?: ReactElement;
    /** cell of each card: one card per row by default */
    cell?: ReactElement;
    /**
     * card of each item, reading it from the record context and calling
     * `setSelected` of the source on click: `ExternalCard` by default
     */
    card?: ReactElement;
}

/** Grid of cards of the items in the list context. */
export const ExternalCardGrid = ({
    leading,
    cell = <Box sx={{ width: '100%' }} />,
    card = <ExternalCard />,
}: ExternalCardGridProps) => (
    <ListView actions={false} pagination={false} component={Box} empty={false}>
        <GridList
            spacing={2}
            component={cell}
            linkType={false}
            create={leading ?? false}
            createPos="start"
        >
            {card}
        </GridList>
    </ListView>
);
