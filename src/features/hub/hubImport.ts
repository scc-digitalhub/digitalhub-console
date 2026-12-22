// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { DataProvider } from 'react-admin';
import { ExternalItem } from '../external';
import { HubResourceDefinition } from './useHubResources';
import { createItemWithChildren, loadProjectItems } from './utils';

/**
 * Import of a hub item into the project: the item is created from its
 * definition, a project imports the items listed in its repository.
 */
export const importHubItem = async (
    item: ExternalItem,
    {
        resources,
        root,
        dataProvider,
    }: {
        resources: HubResourceDefinition[];
        root: string;
        dataProvider: DataProvider;
    }
): Promise<void> => {
    const { resourceName } = item;
    if (!resourceName) {
        throw new Error(`Unknown resource of ${item.name}`);
    }

    if (resourceName === 'projects') {
        const catalogKeyToResource = Object.fromEntries(
            resources.map(r => [r.catalogKey, r.name])
        );
        const items = item.metadata?.repository
            ? await loadProjectItems(
                  item.metadata.repository,
                  catalogKeyToResource
              )
            : [];
        await Promise.all(
            items.map(({ item: child, resourceName: childResource }) =>
                createItemWithChildren(child, childResource, root, dataProvider)
            )
        );
        return;
    }

    await createItemWithChildren(item, resourceName, root, dataProvider);
};
