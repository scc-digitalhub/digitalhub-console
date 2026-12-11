// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useState } from 'react';
import { Button, ButtonProps, Confirm, useTranslate } from 'react-admin';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import { ExternalItem, displayName } from '../../external';
import { useHubImport } from '../useHubImport';

/** Imports the hub item into the project, after a confirmation. */
export const HubImportButton = ({
    item,
    ...props
}: ButtonProps & { item: ExternalItem }) => {
    const translate = useTranslate();
    const [open, setOpen] = useState(false);
    const { mutate, isPending } = useHubImport();

    return (
        <>
            <Button
                size="small"
                label="actions.import"
                onClick={() => setOpen(true)}
                // without a resource there is nothing to create the item as
                disabled={!item.resourceName || isPending}
                {...props}
            >
                <FlashOnIcon fontSize="small" />
            </Button>
            <Confirm
                isOpen={open}
                title={translate('pages.hub.add_direct_confirm_title')}
                content={translate('pages.hub.add_direct_confirm_content', {
                    name: displayName(item),
                })}
                onConfirm={() => {
                    setOpen(false);
                    mutate(item);
                }}
                onClose={() => setOpen(false)}
            />
        </>
    );
};
