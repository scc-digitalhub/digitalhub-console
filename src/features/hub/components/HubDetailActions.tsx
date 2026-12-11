// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useCallback } from 'react';
import { Button } from 'react-admin';
import { Code as CodeIcon } from '@mui/icons-material';
import { NotebookPreviewButton } from '../../../common/components/buttons/NotebookPreviewButton';
import { ExternalItem } from '../../external';
import { toRepositoryAssetUrl } from '../utils';

/** Notebook preview/download and link to the item repository. */
export const HubDetailActions = ({ item }: { item: ExternalItem }) => {
    const repository = item.metadata?.repository;
    const notebookUrl = toRepositoryAssetUrl(repository, 'notebook.ipynb');

    const handleNotebookDownload = useCallback(async () => {
        if (!notebookUrl) return;
        try {
            const res = await fetch(notebookUrl);
            if (!res.ok) throw new Error();
            const blobUrl = window.URL.createObjectURL(await res.blob());
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = `${item.name || 'notebook'}.ipynb`;
            a.click();
            window.URL.revokeObjectURL(blobUrl);
        } catch {
            window.open(notebookUrl, '_blank', 'noopener,noreferrer');
        }
    }, [notebookUrl, item.name]);

    if (!repository) return null;

    return (
        <>
            {notebookUrl && (
                <NotebookPreviewButton
                    onDownload={handleNotebookDownload}
                    url={notebookUrl}
                    title={item.metadata?.name || item.name}
                />
            )}
            <Button
                size="small"
                variant="text"
                color="primary"
                label="Repository"
                onClick={() =>
                    window.open(repository, '_blank', 'noopener,noreferrer')
                }
            >
                <CodeIcon fontSize="small" />
            </Button>
        </>
    );
};
