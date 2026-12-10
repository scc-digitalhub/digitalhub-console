// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ComponentType } from 'react';
import { useExternalSource } from '../ExternalSourceContext';
import { ExternalItem } from '../ExternalSourceProvider';
import { ExternalListView, ExternalListViewProps } from './ExternalListView';
import { ExternalDetailView } from './ExternalDetailView';
import { ExternalDetailToolbar } from './ExternalDetailToolbar';

export interface ExternalDetailParts {
    /** body of the detail, below the common header */
    detailContent?: ComponentType<{ item: ExternalItem }>;
    /** extra actions in the detail toolbar */
    detailActions?: ComponentType<{ item: ExternalItem }>;
}

export interface ExternalExplorerProps
    extends ExternalListViewProps,
        ExternalDetailParts {}

/** Back, import and source actions of the selected item, if any. */
export const ExternalExplorerToolbar = ({
    detailActions,
}: Pick<ExternalDetailParts, 'detailActions'>) => {
    const { selected } = useExternalSource();

    return selected ? (
        <ExternalDetailToolbar item={selected} actions={detailActions} />
    ) : null;
};

/** The selected item, or the list when none is selected. */
export const ExternalExplorerBody = ({
    detailContent,
    ...list
}: Omit<ExternalExplorerProps, 'detailActions'>) => {
    const { selected } = useExternalSource();

    return selected ? (
        <ExternalDetailView item={selected} content={detailContent} />
    ) : (
        <ExternalListView {...list} />
    );
};

/**
 * List and detail of the items of the source, without any page frame: to
 * place inside a page of its own (ex. a tab). `ExternalSourcePage` places
 * the toolbar and the body itself.
 */
export const ExternalExplorer = ({
    detailActions,
    ...body
}: ExternalExplorerProps) => (
    <>
        <ExternalExplorerToolbar detailActions={detailActions} />
        <ExternalExplorerBody {...body} />
    </>
);
