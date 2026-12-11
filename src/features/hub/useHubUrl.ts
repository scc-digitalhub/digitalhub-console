// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useGetOne } from 'react-admin';
import { useRootSelector } from '@dslab/ra-root-selector';

// TODO: the hub url will be a project property (an external api endpoint), not
// yet in the project model: align the name once it exists, then drop the env
// fallback (REACT_APP_HUB_CATALOG_URL is going away; the current one is a
// static catalog, adapted by useHubSource)
const HUB_URL_PROPERTY = 'hub_url';

const CURRENT_HUB_URL: string =
    (globalThis as any).REACT_APP_HUB_CATALOG_URL ||
    (process.env.REACT_APP_HUB_CATALOG_URL as string);

/** Url of the hub of the current project. */
export const useHubUrl = (): string => {
    const { root } = useRootSelector();
    const { data: project } = useGetOne(
        'projects',
        { id: root },
        { enabled: !!root }
    );

    return project?.spec?.[HUB_URL_PROPERTY] || CURRENT_HUB_URL;
};
