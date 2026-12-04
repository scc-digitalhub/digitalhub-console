// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useMemo } from 'react';
import { useAuthProvider, useResourceDefinitions } from 'react-admin';
import {
    ExternalImportContext,
    ExternalItem,
    ExternalSourceProvider,
} from './ExternalSourceProvider';

/** GET of a json document */
export type FetchJson = (url: string) => Promise<any>;

const API_URL: string =
    (globalThis as any).REACT_APP_API_URL ||
    (process.env.REACT_APP_API_URL as string);

// sources are expected to be small: the first page holds them all
const PAGE = { page: '0', size: '100', sort: 'id,asc' };

export interface ExternalApiProviderOptions {
    /** source id and i18n prefix (`pages.<id>.*`) */
    id: string;
    /** endpoint of the items (ex. `<core>/functions/templates`) */
    url: string;
    fetchJson: FetchJson;
    /** resources registered in the console, to map the item types to */
    resources: string[];
    /**
     * resource of the items whose type is missing or unknown (ex. the
     * resource of a templates endpoint); without it they are listed with no
     * resource, so they can not be imported
     */
    fallbackResource?: string;
    /**
     * whether the endpoint supports `q`: without it the explorer searches the
     * listed items (default true)
     */
    remoteSearch?: boolean;
    /** import of an item, for sources whose items are imported */
    import?: (
        item: ExternalItem,
        context: ExternalImportContext
    ) => Promise<string | void>;
}

/**
 * Resource of an item type: the type itself or its plural (ex. `function` →
 * `functions`), when registered.
 */
export const resourceOfType = (
    type: string | undefined,
    resources: string[]
): string | undefined =>
    type ? resources.find(r => r === type || r === `${type}s`) : undefined;

/**
 * Provider of any source exposing the external (hub) api, modeled on the
 * core templates api:
 * - `GET <url>?page&size&sort` → page of items (`{ content: [...] }`)
 * - `GET <url>?q=<text>` → page of the items matching the text
 * - `GET <url>/<id>` → one item
 *
 * Items have `id`, `name`, `kind`, `type`, `metadata` and `spec`: the
 * resource of each item comes from its `type`.
 * Used by templates, hub and data packages, each with its own url.
 */
export const createExternalApiProvider = ({
    id,
    url,
    fetchJson,
    resources,
    fallbackResource,
    remoteSearch = true,
    import: importItem,
}: ExternalApiProviderOptions): ExternalSourceProvider => {
    const base = url.replace(/\/$/, '');
    const withResource = (item: ExternalItem): ExternalItem => {
        const resourceName =
            resourceOfType(item.type, resources) ?? fallbackResource;
        return resourceName ? { ...item, resourceName } : item;
    };
    const page = async (query: Record<string, string>) => {
        const json = await fetchJson(
            `${base}?${new URLSearchParams({ ...PAGE, ...query })}`
        );
        return ((json?.content ?? []) as ExternalItem[]).map(withResource);
    };

    return {
        id,
        // sources with different urls must not share the cache
        key: `${id}:${base}`,
        list: () => page({}),
        search: remoteSearch ? q => page({ q }) : undefined,
        get: async item =>
            item.id
                ? withResource(
                      await fetchJson(`${base}/${encodeURIComponent(item.id)}`)
                  )
                : item,
        import: importItem,
    };
};

/**
 * `FetchJson` of the console: requests to core carry the user credentials,
 * requests to other hosts do not, so that tokens never leave the platform.
 */
export const useExternalApiFetch = (): FetchJson => {
    const authProvider = useAuthProvider();

    return useMemo(
        () => async (url: string) => {
            const headers = new Headers({ Accept: 'application/json' });
            if (API_URL && url.startsWith(API_URL)) {
                const auth = await (authProvider as any)?.getAuthorization?.();
                if (typeof auth === 'string')
                    headers.set('Authorization', auth);
            }
            const res = await fetch(url, { headers });
            if (!res.ok) {
                throw new Error(`${res.status} ${res.statusText}`);
            }
            return res.json();
        },
        [authProvider]
    );
};

export type UseExternalApiProviderOptions = Omit<
    ExternalApiProviderOptions,
    'fetchJson' | 'resources'
> & {
    /**
     * fetch replacing the console one, ex. to adapt the responses of a source
     * not yet exposing the external api
     */
    fetchJson?: FetchJson;
};

/**
 * `createExternalApiProvider` with the console fetch and resources. Pass
 * a stable `import` and `fetchJson` (ex. memoized) to keep the provider
 * stable.
 */
export const useExternalApiProvider = ({
    id,
    url,
    fallbackResource,
    remoteSearch,
    import: importItem,
    fetchJson: customFetch,
}: UseExternalApiProviderOptions): ExternalSourceProvider => {
    const consoleFetch = useExternalApiFetch();
    const fetchJson = customFetch ?? consoleFetch;
    const definitions = useResourceDefinitions();
    const resources = useMemo(() => Object.keys(definitions), [definitions]);

    return useMemo(
        () =>
            createExternalApiProvider({
                id,
                url,
                fetchJson,
                resources,
                fallbackResource,
                remoteSearch,
                import: importItem,
            }),
        [
            id,
            url,
            fetchJson,
            resources,
            fallbackResource,
            remoteSearch,
            importItem,
        ]
    );
};
