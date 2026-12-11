// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { createContext, useContext } from 'react';
import { ExternalItem, ExternalSourceProvider } from './ExternalSourceProvider';

export interface ExternalSourceContextValue {
    provider: ExternalSourceProvider<any>;
    /** resource the items are restricted to, if any */
    resource?: string;
    /** item shown in the detail view, null for the list */
    selected: ExternalItem | null;
    setSelected: (item: ExternalItem | null) => void;
    /** label categories with their values, as filter choices */
    availableFilters: Record<string, string[]>;
}

export const ExternalSourceContext = createContext<
    ExternalSourceContextValue | undefined
>(undefined);

export const useExternalSource = () => {
    const value = useContext(ExternalSourceContext);
    if (value === undefined) {
        throw new Error(
            'useExternalSource must be used inside an ExternalSourceBase'
        );
    }
    return value;
};
