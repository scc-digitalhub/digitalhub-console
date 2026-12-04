// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ComponentType, ReactElement } from 'react';
import { useTranslate } from 'react-admin';
import { Container } from '@mui/material';
import { DataObject } from '@mui/icons-material';
import { PageTitle } from '../../../common/components/layout/PageTitle';
import { FlatCard } from '../../../common/components/layout/FlatCard';
import { useExternalSource } from '../ExternalSourceContext';
import { ExternalItem } from '../ExternalSourceProvider';
import {
    ExternalSourceBase,
    ExternalSourceBaseProps,
} from './ExternalSourceBase';
import { ExternalListView } from './ExternalListView';
import { ExternalFilterBarProps } from './ExternalFilterBar';
import { ExternalDetailView } from './ExternalDetailView';
import { ExternalDetailToolbar } from './ExternalDetailToolbar';

export interface ExternalDetailParts {
    /** body of the detail, below the common header */
    detailContent?: ComponentType<{ item: ExternalItem }>;
    /** extra actions in the detail toolbar */
    detailActions?: ComponentType<{ item: ExternalItem }>;
}

export interface ExternalSourcePageProps
    extends Omit<ExternalSourceBaseProps, 'children'>,
        ExternalDetailParts {
    icon?: ReactElement;
    /** search and filters of the list, see `ExternalFilterBar` */
    filters?: ExternalFilterBarProps;
}

/**
 * Full page of an external source: list with search and filters, detail of the selected
 * item, import into the current project. The data comes from the provider,
 * the source specific parts of the detail from the props.
 */
export const ExternalSourcePage = ({
    icon = <DataObject fontSize="large" />,
    detailContent,
    detailActions,
    filters,
    ...props
}: ExternalSourcePageProps) => (
    <ExternalSourceBase {...props}>
        <ExternalSourceLayout
            icon={icon}
            detailContent={detailContent}
            detailActions={detailActions}
            filters={filters}
        />
    </ExternalSourceBase>
);

const ExternalSourceLayout = ({
    icon,
    detailContent,
    detailActions,
    filters,
}: ExternalDetailParts & {
    icon: ReactElement;
    filters?: ExternalFilterBarProps;
}) => {
    const translate = useTranslate();
    const { provider, resource, selected } = useExternalSource();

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
            {selected && (
                <ExternalDetailToolbar
                    item={selected}
                    actions={detailActions}
                />
            )}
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
                {selected ? (
                    <ExternalDetailView
                        item={selected}
                        content={detailContent}
                    />
                ) : (
                    <ExternalListView filters={filters} />
                )}
            </FlatCard>
        </Container>
    );
};
