// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useMemo } from 'react';
import { useCreatePath } from 'react-admin';
import {
    ExternalSourceProvider,
    FetchJson,
    useExternalApiFetch,
    useExternalApiProvider,
} from '../external';
import { createHubImport } from './hubImport';
import { HubResourceDefinition, useHubResources } from './useHubResources';
import { useHubUrl } from './useHubUrl';

/**
 * Adapter of the static catalog (`{ catalog: { <catalogKey>: [...] } }`,
 * ex. data.json of the hub repository) to the external api
 * (`{ content: [...] }`, each item with its `type`). Other responses pass
 * unchanged.
 * TODO: drop once the hubs expose the external api
 */
const adaptStaticCatalog =
    (fetchJson: FetchJson, resources: HubResourceDefinition[]): FetchJson =>
    async url => {
        const json = await fetchJson(url);
        if (!json?.catalog || json.content) return json;

        const resourceOf = Object.fromEntries(
            resources.map(r => [r.catalogKey, r.name])
        );
        const content = Object.entries(json.catalog).flatMap(
            ([catalogKey, items]) =>
                ((items as any[]) ?? []).map(item => ({
                    ...item,
                    type: item.type ?? resourceOf[catalogKey] ?? catalogKey,
                }))
        );
        return { content };
    };

/**
 * The hub of the current project, through the external api: items of every
 * resource (from their `type`), imported into the project. Items of an
 * unknown type are listed but can not be imported. Static catalogs are
 * supported as well (see `adaptStaticCatalog`).
 */
export const useHubSource = (): ExternalSourceProvider => {
    const url = useHubUrl();
    const resources = useHubResources();
    const createPath = useCreatePath();
    const consoleFetch = useExternalApiFetch();

    const fetchJson = useMemo(
        () => adaptStaticCatalog(consoleFetch, resources),
        [consoleFetch, resources]
    );
    const importItem = useMemo(
        () =>
            createHubImport(resources, name =>
                createPath({ resource: name, type: 'list' })
            ),
        [resources, createPath]
    );

    return useExternalApiProvider({
        id: 'hub',
        url,
        fetchJson,
        import: importItem,
    });
};
