// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

/**
 * Contract of every external source: a supplier of resources outside the
 * project (hub catalog, templates, data packages...) that can be listed,
 * searched and read. Like a data provider it only supplies data: what is
 * done with an item (import, fill a form...) is up to who uses the source.
 *
 * Sources exposing the external api share one implementation,
 * `createExternalApiProvider`, each with its own url (ex. `useHubSource` in
 * features/hub, `useTemplateSource` in features/templates).
 * `ExternalSourceBase` turns a provider into list and selection contexts.
 */
export interface ExternalSourceProvider<T extends ExternalItem = ExternalItem> {
    /** source id, also the i18n prefix: `pages.<id>.*` */
    id: string;
    /**
     * cache key of the items, when several instances of the same source list
     * different items (ex. catalogs at different urls, templates of each
     * resource); defaults to id
     */
    key?: string;
    /** all the items, also used for the filter choices */
    list: () => Promise<T[]>;
    /**
     * items matching the text query, searched by the source; without it the
     * explorer searches the listed items. Type and label filters are always
     * applied by the explorer.
     */
    search?: (q: string) => Promise<T[]>;
    /**
     * full item for the detail and the import (ex. extra metadata); without
     * it the listed item is used
     */
    get?: (item: T) => Promise<T>;
}

/** A resource of a source, in the common format shown by the explorer. */
export interface ExternalItem {
    /** unique within the source, assigned by the explorer when missing */
    id?: string;
    name: string;
    kind?: string;
    /** react-admin resource the item becomes once imported */
    resourceName?: string;
    metadata?: {
        name?: string;
        description?: string;
        version?: string;
        /** `category:value` labels, used as filters */
        labels?: string[];
        [key: string]: any;
    };
    [key: string]: any;
}
