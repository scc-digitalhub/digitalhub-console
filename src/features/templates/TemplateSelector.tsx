// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { FilterForm, useTranslate } from 'react-admin';
import {
    Avatar,
    Box,
    CardActionArea,
    CardContent,
    CardHeader,
    Grid,
    Stack,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { StyledTemplate } from '../../common/theme/StyledTemplate';
import { LabelsField } from '../../common/components/fields/LabelsField';
import { GridList } from '../../common/components/layout/GridList';
import { shorten } from '../../common/utils/helpers';
import {
    ExternalItem,
    ExternalSourceBase,
    useExternalCard,
    useExternalLabelFilters,
} from '../external';
import { useTemplateSource } from './useTemplateSource';

const CARD_HEIGHT = '250px';

export interface TemplateSelectorProps {
    resource: string | undefined;
    /** the picked template, null to start from scratch */
    onSelected: (template: ExternalItem | null) => void;
}

/**
 * Templates of the resource as cards, preceded by "start from scratch":
 * picking one fills the create form.
 */
export const TemplateSelector = ({
    resource,
    onSelected,
}: TemplateSelectorProps) => {
    const provider = useTemplateSource(resource);

    return (
        <Box sx={{ py: 2 }}>
            <ExternalSourceBase
                provider={provider}
                // a copy: the form must not alter the cached template
                onSelect={template => onSelected(structuredClone(template))}
            >
                <TemplateFilters />
                <GridList
                    spacing={2}
                    linkType={false}
                    component={<Grid size={{ xs: 12, md: 4 }} />}
                    create={<ScratchCard onClick={() => onSelected(null)} />}
                    createPos="start"
                >
                    <TemplateCard />
                </GridList>
            </ExternalSourceBase>
        </Box>
    );
};

/** filters by label, when the templates have any */
const TemplateFilters = () => {
    const labels = useExternalLabelFilters();

    return labels.length > 0 ? (
        <Box sx={{ mb: 2 }}>
            <FilterForm filters={labels} />
        </Box>
    ) : null;
};

/** "start from scratch", highlighted as the current choice */
const ScratchCard = ({ onClick }: { onClick: () => void }) => {
    const translate = useTranslate();

    return (
        <StyledTemplate className="selected">
            <CardActionArea onClick={onClick} sx={{ height: CARD_HEIGHT }}>
                <CardContent>
                    <Stack
                        justifyContent="center"
                        alignItems="center"
                        spacing={2}
                    >
                        <Avatar
                            sx={theme => ({
                                backgroundColor: theme.palette?.primary?.main,
                            })}
                        >
                            <AddIcon fontSize="small" />
                        </Avatar>
                        <Typography variant="h6">
                            {translate('messages.templates.start_from_scratch')}
                        </Typography>
                    </Stack>
                </CardContent>
            </CardActionArea>
        </StyledTemplate>
    );
};

/** template: name, kind, labels and short description */
const TemplateCard = () => {
    const { item: template, select } = useExternalCard();

    if (!template) return null;

    return (
        <StyledTemplate>
            <CardActionArea onClick={select} sx={{ height: CARD_HEIGHT }}>
                <CardHeader title={template.name} subheader={template.kind} />
                {template.metadata?.labels && (
                    <Box py={0} px={1}>
                        <LabelsField
                            label="fields.labels.title"
                            source="metadata.labels"
                            sortable={false}
                        />
                    </Box>
                )}
                <CardContent>
                    {template.metadata?.description && (
                        <Typography
                            variant="body2"
                            sx={{ height: '120px', overflowY: 'auto' }}
                        >
                            {shorten(template.metadata.description, 230)}
                        </Typography>
                    )}
                </CardContent>
            </CardActionArea>
        </StyledTemplate>
    );
};
