// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useResourceDefinitions } from 'react-admin';
import { ExternalSourceProvider, useExternalApiProvider } from '../external';

// TODO: the templates url will be configurable, core by default
const TEMPLATES_URL: string =
    (globalThis as any).REACT_APP_API_URL ||
    (process.env.REACT_APP_API_URL as string);

const NO_TEMPLATES: ExternalSourceProvider = {
    id: 'templates',
    list: () => Promise.resolve([]),
};

/**
 * Templates of a resource (`<url>/<resource>/templates`), through the
 * external api: listed and picked to fill the create form, never imported.
 * Resources not registered have none.
 */
export const useTemplateSource = (
    resource: string | undefined
): ExternalSourceProvider => {
    const definitions = useResourceDefinitions();
    const known = !!resource && resource in definitions;

    const provider = useExternalApiProvider({
        id: 'templates',
        url: `${TEMPLATES_URL}/${resource}/templates`,
        // the endpoint serves one resource: templates without a type are its
        fallbackResource: resource,
        // TODO: core accepts `q` but does not filter by it yet
        remoteSearch: false,
    });

    return known ? provider : NO_TEMPLATES;
};
