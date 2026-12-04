// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { Box, Chip, Stack } from '@mui/material';
import { LabelsField } from '../../../common/components/fields/LabelsField';
import { ExternalItem } from '../ExternalSourceProvider';

/**
 * Labels with the icon of the known ones (ex. huggingface, mlflow), as
 * `LabelsField`, with flat small chips.
 */
export const ExternalLabels = ({
    labels,
    mb = 1,
}: {
    labels: string[];
    mb?: number;
}) => (
    <Box sx={{ mb }}>
        <LabelsField
            record={{ labels }}
            source="labels"
            size="small"
            sx={{
                bgcolor: 'action.selected',
                color: 'text.primary',
                border: 'none',
                height: 24,
                fontSize: '0.75rem',
            }}
        />
    </Box>
);

/** target resource and kind, when the kind adds information */
export const ExternalTypeChips = ({ item }: { item: ExternalItem }) => {
    const { resourceName, kind } = item;
    const showKind =
        kind && kind !== resourceName && kind + 's' !== resourceName;
    if (!resourceName && !showKind) return null;

    return (
        <Stack direction="row" spacing={1} mb={1}>
            {resourceName && (
                <Chip
                    label={resourceName}
                    size="small"
                    color="primary"
                    variant="outlined"
                    sx={{ fontSize: '0.7rem' }}
                />
            )}
            {showKind && (
                <Chip
                    label={kind}
                    size="small"
                    color="secondary"
                    variant="outlined"
                    sx={{ fontSize: '0.7rem' }}
                />
            )}
        </Stack>
    );
};
