// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useRecordContext } from 'react-admin';
import { Box, CardActionArea, CardContent, Typography } from '@mui/material';
import { StyledTemplate } from '../../../common/theme/StyledTemplate';
import { useExternalSource } from '../ExternalSourceContext';
import { ExternalItem } from '../ExternalSourceProvider';
import { displayName } from '../utils';
import { ExternalLabels, ExternalTypeChips } from './ExternalLabels';

const textSx = {
    display: 'block',
    fontSize: '0.875rem',
    overflowWrap: 'anywhere',
};

/** Card of the item in the record context: click to open the detail. */
export const ExternalCard = () => {
    const item = useRecordContext<ExternalItem>();
    const { resource, selected, setSelected } = useExternalSource();

    if (!item) return null;

    const isSelected = selected?.id === item.id;
    const labels = item.metadata?.labels || [];

    return (
        <StyledTemplate
            className={isSelected ? 'selected' : ''}
            elevation={0}
            sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 1,
                border: '1px solid',
                borderColor: isSelected ? 'primary.main' : 'divider',
                transition: 'border-color 0.2s',
            }}
        >
            <CardActionArea
                onClick={() => setSelected(item)}
                sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    justifyContent: 'flex-start',
                }}
            >
                <CardContent sx={{ p: 2, width: '100%', minWidth: 0 }}>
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
                    {labels.length > 0 && <ExternalLabels labels={labels} />}
                    {item.metadata?.description && (
                        <Typography
                            component="span"
                            sx={{ ...textSx, lineHeight: 1.4 }}
                        >
                            {item.metadata.description}
                        </Typography>
                    )}
                </CardContent>
            </CardActionArea>
        </StyledTemplate>
    );
};
