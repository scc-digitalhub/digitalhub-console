// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ChipField } from 'react-admin';
import {
    Box,
    CardActionArea,
    CardContent,
    Stack,
    Typography,
} from '@mui/material';
import { StyledTemplate } from '../../../common/theme/StyledTemplate';
import { LabelsField } from '../../../common/components/fields/LabelsField';
import { shorten } from '../../../common/utils/helpers';
import {
    displayName,
    useExternalCard,
    useExternalSource,
} from '../../external';

const textSx = {
    display: 'block',
    fontSize: '0.875rem',
    overflowWrap: 'anywhere',
};

/** Hub item: type, name, labels and description; click to see it. */
export const HubCard = () => {
    const { item, isSelected, select } = useExternalCard();
    const { resource } = useExternalSource();

    if (!item) return null;

    return (
        <StyledTemplate
            className={isSelected ? 'selected' : ''}
            elevation={0}
            sx={{
                height: '100%',
                borderRadius: 1,
                border: '1px solid',
                borderColor: isSelected ? 'primary.main' : 'divider',
            }}
        >
            <CardActionArea onClick={select} sx={{ height: '100%' }}>
                <CardContent sx={{ p: 2, minWidth: 0 }}>
                    {/* the type only when the items are of several resources */}
                    {!resource && (
                        <Stack direction="row" spacing={1} mb={1}>
                            <ChipField
                                source="resourceName"
                                size="small"
                                color="primary"
                                variant="outlined"
                            />
                            <ChipField
                                source="kind"
                                size="small"
                                color="secondary"
                                variant="outlined"
                            />
                        </Stack>
                    )}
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
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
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
                    {!!item.metadata?.labels?.length && (
                        <Box sx={{ mb: 1 }}>
                            <LabelsField
                                source="metadata.labels"
                                size="small"
                            />
                        </Box>
                    )}
                    {item.metadata?.description && (
                        <Typography
                            component="span"
                            variant="body2"
                            sx={{ ...textSx, lineHeight: 1.4 }}
                        >
                            {shorten(item.metadata.description, 230)}
                        </Typography>
                    )}
                </CardContent>
            </CardActionArea>
        </StyledTemplate>
    );
};
