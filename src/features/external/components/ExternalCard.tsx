// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { Box, Typography } from '@mui/material';
import { useExternalSource } from '../ExternalSourceContext';
import { useExternalCard } from '../useExternalCard';
import { displayName } from '../utils';
import { ExternalLabels, ExternalTypeChips } from './ExternalLabels';
import { ExternalDescription } from './ExternalDescription';
import { ExternalCardFrame } from './ExternalCardFrame';

const textSx = {
    display: 'block',
    fontSize: '0.875rem',
    overflowWrap: 'anywhere',
};

/**
 * Default card of the item in the record context: click to select it. Cards
 * with other content use `ExternalCardFrame`, cards with another look
 * `useExternalCard`, with the parts they need.
 */
export const ExternalCard = () => {
    const { item } = useExternalCard();
    const { resource } = useExternalSource();

    if (!item) return null;

    const labels = item.metadata?.labels || [];

    return (
        <ExternalCardFrame>
            {!resource && <ExternalTypeChips item={item} />}
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 1,
                    mb: 0.5,
                }}
            >
                <Typography
                    sx={{
                        color: 'primary.main',
                        fontWeight: 'bold',
                        lineHeight: 1.2,
                        overflowWrap: 'anywhere',
                    }}
                >
                    {displayName(item)}
                </Typography>
                {item.metadata?.version && (
                    <Typography variant="caption" color="text.secondary">
                        v{item.metadata.version}
                    </Typography>
                )}
            </Box>
            <Typography
                component="span"
                sx={{ ...textSx, color: 'text.secondary', mb: 1 }}
            >
                {item.name}
            </Typography>
            {labels.length > 0 && <ExternalLabels labels={labels} />}
            <ExternalDescription
                text={item.metadata?.description}
                component="span"
                sx={{ ...textSx, lineHeight: 1.4 }}
            />
        </ExternalCardFrame>
    );
};
