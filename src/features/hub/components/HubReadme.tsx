// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useEffect, useMemo, useState } from 'react';
import { Error as RaError } from 'react-admin';
import { Box, useTheme } from '@mui/material';
import { MarkdownBody } from '../../../common/components/MarkdownBody';
import { Spinner } from '../../../common/components/layout/Spinner';
import { ExternalItem } from '../../external';
import { toRepositoryAssetUrl } from '../utils';

/** README.md of the item repository, rendered as markdown. */
export const HubReadme = ({ item }: { item: ExternalItem }) => {
    const [readme, setReadme] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);
    const theme = useTheme();

    const readmeUrl = useMemo(
        () => toRepositoryAssetUrl(item?.metadata?.repository, 'README.md'),
        [item?.metadata?.repository]
    );

    useEffect(() => {
        if (!readmeUrl) {
            setReadme('');
            setLoading(false);
            setError(null);
            return;
        }

        const controller = new AbortController();
        setLoading(true);
        setError(null);

        fetch(readmeUrl, { signal: controller.signal })
            .then(res =>
                res.ok ? res.text() : Promise.reject(new Error('Not Found'))
            )
            .then(text => {
                if (!controller.signal.aborted) {
                    setReadme(text);
                    setLoading(false);
                }
            })
            .catch(err => {
                if (err.name !== 'AbortError' && !controller.signal.aborted) {
                    setReadme('');
                    setLoading(false);
                    setError(
                        err instanceof Error
                            ? err
                            : new Error('README fetch failed')
                    );
                }
            });

        return () => controller.abort();
    }, [readmeUrl]);

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <Spinner />
            </Box>
        );
    }

    if (error) {
        return (
            <RaError error={error} resetErrorBoundary={() => setError(null)} />
        );
    }

    return (
        <Box
            sx={{
                width: '100%',
                minWidth: 0,
                '& .markdown-body': {
                    maxWidth: '100%',
                    overflow: 'hidden',
                    '& p, & pre, & code': {
                        whiteSpace: 'pre-wrap !important',
                        overflowWrap: 'anywhere !important',
                        wordBreak: 'break-word !important',
                    },
                    '& pre': {
                        overflowX: 'auto',
                    },
                    '& .copied': {
                        visibility: 'visible !important',
                    },
                },
            }}
        >
            <MarkdownBody
                style={{
                    padding: 16,
                    borderRadius: 10,
                    backgroundColor:
                        theme.palette.mode === 'dark'
                            ? 'rgba(255, 255, 255, 0.08)'
                            : 'rgba(0, 0, 0, 0.04)',
                }}
            >
                {readme}
            </MarkdownBody>
        </Box>
    );
};
