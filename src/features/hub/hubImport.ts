// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ExternalImportContext, ExternalItem } from '../external';
import { HubResourceDefinition } from './useHubResources';
import { createItemWithChildren, loadProjectItems } from './utils';

/**
 * Import of a hub item into the project: the item is created from its
 * definition, a project imports the items listed in its repository.
 * Returns the path to show afterwards.
 */
export const createHubImport =
    (
        resources: HubResourceDefinition[],
        listPath: (resource: string) => string
    ) =>
    async (
        item: ExternalItem,
        { root, dataProvider }: ExternalImportContext
    ): Promise<string | void> => {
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
                    createItemWithChildren(
                        child,
                        childResource,
                        root,
                        dataProvider
                    )
                )
            );
            return;
        }

        await createItemWithChildren(item, resourceName, root, dataProvider);
        return listPath(resourceName);
    };
