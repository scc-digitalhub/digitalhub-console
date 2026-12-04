// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { Typography, TypographyProps } from '@mui/material';
import { shorten } from '../../../common/utils/helpers';

/** Description of an item, cut with "..." beyond `maxLength`. */
export const ExternalDescription = ({
    text,
    maxLength = 230,
    ...props
}: TypographyProps & { text?: string; maxLength?: number }) =>
    text ? (
        <Typography variant="body2" {...props}>
            {shorten(text, maxLength)}
        </Typography>
    ) : null;
