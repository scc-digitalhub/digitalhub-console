// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import {
    useDataProvider,
    useNotify,
    useRedirect,
    useResourceDefinitions,
} from 'react-admin';
import { useMutation } from '@tanstack/react-query';
import { useRootSelector } from '@dslab/ra-root-selector';
import { ExternalItem } from '../external';
import { importHubItem } from './hubImport';
import { useHubResources } from './useHubResources';

/**
 * Import of hub items into the current project, as a mutation: notifies the
 * outcome and shows the list of the imported resource (a project stays on
 * the hub, its items are of several resources).
 */
export const useHubImport = () => {
    const resources = useHubResources();
    const definitions = useResourceDefinitions();
    const dataProvider = useDataProvider();
    const { root } = useRootSelector();
    const notify = useNotify();
    const redirect = useRedirect();

    return useMutation({
        mutationFn: (item: ExternalItem) =>
            importHubItem(item, { resources, root: root || '', dataProvider }),
        onSuccess: (_, item) => {
            notify('pages.hub.add_direct_success', { type: 'info' });
            const resource = item.resourceName;
            if (
                resource &&
                resource !== 'projects' &&
                resource in definitions
            ) {
                redirect('list', resource);
            }
        },
        onError: (error: Error) =>
            notify('pages.hub.add_direct_error', {
                type: 'error',
                messageArgs: { error: error?.message || 'Error' },
            }),
    });
};
