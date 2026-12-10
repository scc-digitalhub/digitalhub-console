// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ReactElement } from 'react';
import { useTranslate } from 'react-admin';
import { Container } from '@mui/material';
import { DataObject } from '@mui/icons-material';
import { PageTitle } from '../../../common/components/layout/PageTitle';
import { FlatCard } from '../../../common/components/layout/FlatCard';
import { useExternalSource } from '../ExternalSourceContext';
import {
    ExternalSourceBase,
    ExternalSourceBaseProps,
} from './ExternalSourceBase';
import { ExternalListViewProps } from './ExternalListView';
import {
    ExternalDetailParts,
    ExternalExplorerBody,
    ExternalExplorerToolbar,
} from './ExternalExplorer';

export interface ExternalSourcePageProps
    extends Omit<ExternalSourceBaseProps, 'children'>,
        ExternalDetailParts,
        ExternalListViewProps {
    icon?: ReactElement;
}

/**
 * Full page of an external source: list with search and filters, detail of the selected
 * item, import into the current project. The data comes from the provider,
 * the source specific parts of the list (filters, cards) and of the detail
 * from the props.
 */
export const ExternalSourcePage = ({
    icon = <DataObject fontSize="large" />,
    detailContent,
    detailActions,
    filters,
    leading,
    cell,
    card,
    ...props
}: ExternalSourcePageProps) => (
    <ExternalSourceBase {...props}>
        <ExternalSourceLayout
            icon={icon}
            detailContent={detailContent}
            detailActions={detailActions}
            list={{ filters, leading, cell, card }}
        />
    </ExternalSourceBase>
);

const ExternalSourceLayout = ({
    icon,
    detailContent,
    detailActions,
    list,
}: ExternalDetailParts & {
    icon: ReactElement;
    list: ExternalListViewProps;
}) => {
    const translate = useTranslate();
    const { provider, resource } = useExternalSource();

    // pages.<source>.title_<resource>, falling back to pages.<source>.title
    const prefix = `pages.${provider.id}`;
    const title = translate(`${prefix}.title_${resource}`, {
        _: translate(`${prefix}.title`),
    });
    const subtitle = translate(`${prefix}.subtitle_${resource}`, {
        _: translate(`${prefix}.subtitle`),
    });

    return (
        <Container maxWidth={false} sx={{ pb: 2, overflowX: 'hidden' }}>
            <PageTitle text={title} secondaryText={subtitle} icon={icon} />
            <ExternalExplorerToolbar detailActions={detailActions} />
            <FlatCard
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                    p: 2,
                    width: '100%',
                    overflowX: 'hidden',
                    boxSizing: 'border-box',
                }}
            >
                <ExternalExplorerBody detailContent={detailContent} {...list} />
            </FlatCard>
        </Container>
    );
};
