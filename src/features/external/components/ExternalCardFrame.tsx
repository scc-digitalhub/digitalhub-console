// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ReactNode } from 'react';
import { CardActionArea, CardContent } from '@mui/material';
import { StyledTemplate } from '../../../common/theme/StyledTemplate';
import { useExternalCard } from '../useExternalCard';

/**
 * Flat bordered frame of a card of the item in the record context: the
 * border marks the selected item, a click selects it. The content is the
 * caller's. No options by design: a card with another frame (ex. the raised
 * template cards) uses `useExternalCard` directly.
 */
export const ExternalCardFrame = ({ children }: { children: ReactNode }) => {
    const { item, isSelected, select } = useExternalCard();

    if (!item) return null;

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
                onClick={select}
                sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    justifyContent: 'flex-start',
                }}
            >
                <CardContent sx={{ p: 2, width: '100%', minWidth: 0 }}>
                    {children}
                </CardContent>
            </CardActionArea>
        </StyledTemplate>
    );
};
