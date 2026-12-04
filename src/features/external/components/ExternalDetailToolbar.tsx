// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ComponentType, useState } from 'react';
import {
    Confirm,
    Button,
    TopToolbar,
    useDataProvider,
    useNotify,
    useTranslate,
} from 'react-admin';
import { useRootSelector } from '@dslab/ra-root-selector';
import { useNavigate } from 'react-router';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import { useExternalSource } from '../ExternalSourceContext';
import { ExternalItem } from '../ExternalSourceProvider';
import { displayName } from '../utils';

/** Back to the list, import into the project, source specific actions. */
export const ExternalDetailToolbar = ({
    item,
    actions: DetailActions,
}: {
    item: ExternalItem;
    /** source specific actions */
    actions?: ComponentType<{ item: ExternalItem }>;
}) => {
    const translate = useTranslate();
    const dataProvider = useDataProvider();
    const notify = useNotify();
    const navigate = useNavigate();
    const { root } = useRootSelector();
    const { provider, setSelected } = useExternalSource();
    const prefix = `pages.${provider.id}`;

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    // without a resource there is nothing to create the item as
    const canImport = !!provider.import && !!item.resourceName;

    const handleImport = async () => {
        if (!canImport) return;
        setConfirmOpen(false);
        setLoading(true);
        try {
            const redirect = await provider.import!(item, {
                root: root || '',
                dataProvider,
            });
            notify(`${prefix}.add_direct_success`, { type: 'info' });
            if (redirect) navigate(redirect);
        } catch (err: any) {
            notify(`${prefix}.add_direct_error`, {
                type: 'error',
                messageArgs: { error: err?.message || 'Error' },
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <TopToolbar>
                <Button
                    size="small"
                    color="primary"
                    label="ra.action.back"
                    onClick={() => setSelected(null)}
                >
                    <ArrowBackIcon fontSize="small" />
                </Button>
                {canImport && (
                    <Button
                        size="small"
                        variant="text"
                        color="primary"
                        label="actions.import"
                        onClick={() => setConfirmOpen(true)}
                        sx={{ marginLeft: 'auto' }}
                        disabled={loading}
                    >
                        <FlashOnIcon fontSize="small" />
                    </Button>
                )}
                {DetailActions && <DetailActions item={item} />}
            </TopToolbar>

            <Confirm
                isOpen={confirmOpen}
                title={translate(`${prefix}.add_direct_confirm_title`)}
                content={translate(`${prefix}.add_direct_confirm_content`, {
                    name: displayName(item),
                })}
                onConfirm={handleImport}
                onClose={() => setConfirmOpen(false)}
            />
        </>
    );
};
