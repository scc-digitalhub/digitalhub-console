// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { ExternalSourcePage } from '../../external';
import { useHubSource } from '../useHubSource';
import { HubReadme } from './HubReadme';
import { HubDetailActions } from './HubDetailActions';

interface HubPageProps {
    /** show only the items of a resource type */
    resource?: string;
}

/** The hub of the project in the explorer. */
export const HubPage = ({ resource }: HubPageProps) => {
    const provider = useHubSource();

    return (
        <ExternalSourcePage
            provider={provider}
            resource={resource}
            detailContent={HubReadme}
            detailActions={HubDetailActions}
            filters={{ search: true, types: true }}
        />
    );
};
