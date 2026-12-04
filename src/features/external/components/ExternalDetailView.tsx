// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ComponentType } from 'react';
import { Box, Divider, Typography } from '@mui/material';
import {
    FunctionField,
    RaRecord,
    SimpleShowLayout,
    TextField,
} from 'react-admin';
import { ExternalItem } from '../ExternalSourceProvider';
import { displayName } from '../utils';
import { ExternalLabels, ExternalTypeChips } from './ExternalLabels';

/** Common header of the item, then the source specific content. */
export const ExternalDetailView = ({
    item,
    content: DetailContent,
}: {
    item: ExternalItem;
    /** source specific body */
    content?: ComponentType<{ item: ExternalItem }>;
}) => {
    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
                width: '100%',
                minWidth: 0,
                overflowX: 'hidden',
            }}
        >
            <ExternalTypeChips item={item} />
            <ExternalDetailHeader item={item} />
            {DetailContent && (
                <>
                    <Divider />
                    <DetailContent item={item} />
                </>
            )}
        </Box>
    );
};

const ExternalDetailHeader = ({ item }: { item: ExternalItem }) => {
    const name = displayName(item);
    const labels = item.metadata?.labels || [];

    return (
        <Box sx={{ width: '100%', minWidth: 0 }}>
            <Typography
                variant="h4"
                sx={{
                    mb: 3,
                    color: 'primary.main',
                    fontWeight: 'bold',
                    overflowWrap: 'anywhere',
                    fontSize: '1.5rem',
                }}
            >
                {name}
            </Typography>
            <Box
                sx={{
                    bgcolor: 'action.hover',
                    borderRadius: 2,
                    p: 1,
                    width: '100%',
                }}
            >
                <SimpleShowLayout
                    record={item as RaRecord}
                    sx={{
                        p: 0,
                        '& .RaLabeled-label': {
                            color: 'text.primary',
                            fontWeight: 'bold',
                            fontSize: '1.25rem',
                            mb: 0.5,
                        },
                        '& .RaLabeled-value': {
                            color: 'text.secondary',
                            overflowWrap: 'anywhere',
                        },
                        '& .RaSimpleShowLayout-row': { mb: 2, mt: 0 },
                    }}
                >
                    <FunctionField label="Name" render={() => name} />
                    <TextField
                        source="metadata.description"
                        label="Description"
                        emptyText="-"
                    />
                    <TextField
                        source="metadata.version"
                        label="Version"
                        emptyText="-"
                    />
                    {labels.length > 0 && (
                        <FunctionField
                            label="Labels"
                            render={() => (
                                <ExternalLabels labels={labels} mb={2} />
                            )}
                        />
                    )}
                </SimpleShowLayout>
            </Box>
        </Box>
    );
};
