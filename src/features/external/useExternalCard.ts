// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useRecordContext } from 'react-admin';
import { useExternalSource } from './ExternalSourceContext';
import { ExternalItem } from './ExternalSourceProvider';

/**
 * Behavior of a card, without any look: the item of the record context,
 * whether it is the selected one and the click handler (`onSelect` of the
 * source, or the detail). Every card passed to the grid uses it, whatever
 * its look.
 */
export const useExternalCard = () => {
    const item = useRecordContext<ExternalItem>();
    const { selected, setSelected } = useExternalSource();

    return {
        item,
        isSelected: !!item && selected?.id === item.id,
        select: () => {
            if (item) setSelected(item);
        },
    };
};
