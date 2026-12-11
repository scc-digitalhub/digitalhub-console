// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { useExternalItems } from '../external';
import { useTemplateSource } from './useTemplateSource';

/**
 * Templates of the resource, to know whether there is any to pick. Shares
 * the cache with `TemplateSelector`.
 */
export const useGetTemplates = (resource: string | undefined) =>
    useExternalItems(useTemplateSource(resource));
