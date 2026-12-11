// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import {
    Button,
    ChipField,
    FilterForm,
    RecordContextProvider,
    SelectArrayInput,
    SimpleShowLayout,
    TextField,
    TextInput,
    TopToolbar,
    useTranslate,
} from 'react-admin';
import { Box, Container, Divider, Stack, Typography } from '@mui/material';
import { ArrowBack, DataObject } from '@mui/icons-material';
import { PageTitle } from '../../../common/components/layout/PageTitle';
import { FlatCard } from '../../../common/components/layout/FlatCard';
import { GridList } from '../../../common/components/layout/GridList';
import { Empty } from '../../../common/components/layout/Empty';
import { LabelsField } from '../../../common/components/fields/LabelsField';
import {
    ExternalItem,
    SELECT_ARRAY_FILTER_PROPS,
    displayName,
    ExternalSourceBase,
    useExternalLabelFilters,
    useExternalSource,
    useExternalTypeChoices,
} from '../../external';
import { useHubSource } from '../useHubSource';
import { HubReadme } from './HubReadme';
import { HubDetailActions } from './HubDetailActions';
import { HubImportButton } from './HubImportButton';
import { HubCard } from './HubCard';

interface HubPageProps {
    /** show only the items of a resource type */
    resource?: string;
}

/** The hub of the project: browse the items, then import them. */
export const HubPage = ({ resource }: HubPageProps) => {
    const provider = useHubSource();

    return (
        <ExternalSourceBase provider={provider} resource={resource}>
            <HubLayout />
        </ExternalSourceBase>
    );
};

const HubLayout = () => {
    const translate = useTranslate();
    const { resource, selected, setSelected } = useExternalSource();

    // pages.hub.title_<resource>, falling back to pages.hub.title
    const title = translate(`pages.hub.title_${resource}`, {
        _: translate('pages.hub.title'),
    });
    const subtitle = translate(`pages.hub.subtitle_${resource}`, {
        _: translate('pages.hub.subtitle'),
    });

    return (
        <Container maxWidth={false} sx={{ pb: 2, overflowX: 'hidden' }}>
            <PageTitle
                text={title}
                secondaryText={subtitle}
                icon={<DataObject fontSize="large" />}
            />
            {selected && (
                <TopToolbar>
                    <Button
                        size="small"
                        label="ra.action.back"
                        onClick={() => setSelected(null)}
                    >
                        <ArrowBack fontSize="small" />
                    </Button>
                    <HubImportButton
                        item={selected}
                        sx={{ marginLeft: 'auto' }}
                    />
                    <HubDetailActions item={selected} />
                </TopToolbar>
            )}
            <FlatCard
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                    p: 2,
                    width: '100%',
                    overflowX: 'hidden',
                    boxSizing: 'border-box',
                }}
            >
                {selected ? <HubDetail item={selected} /> : <HubList />}
            </FlatCard>
        </Container>
    );
};

/** the item: type, name, description, version, labels, then its readme */
const HubDetail = ({ item }: { item: ExternalItem }) => (
    <RecordContextProvider value={item}>
        <Stack spacing={2} sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1}>
                <ChipField
                    source="resourceName"
                    size="small"
                    color="primary"
                    variant="outlined"
                />
                <ChipField
                    source="kind"
                    size="small"
                    color="secondary"
                    variant="outlined"
                />
            </Stack>
            <Typography
                variant="h5"
                sx={{
                    color: 'primary.main',
                    fontWeight: 'bold',
                    overflowWrap: 'anywhere',
                }}
            >
                {displayName(item)}
            </Typography>
            <SimpleShowLayout sx={{ p: 0 }}>
                <TextField
                    source="metadata.description"
                    label="fields.description.title"
                    emptyText="-"
                />
                <TextField
                    source="metadata.version"
                    label="fields.version.title"
                    emptyText="-"
                />
                <LabelsField
                    source="metadata.labels"
                    label="fields.labels.title"
                    size="small"
                />
            </SimpleShowLayout>
            <Divider />
            <HubReadme item={item} />
        </Stack>
    </RecordContextProvider>
);

const HubList = () => {
    const translate = useTranslate();
    const { resource } = useExternalSource();
    const types = useExternalTypeChoices();
    const labels = useExternalLabelFilters();

    const filters = [
        <TextInput
            key="q"
            source="q"
            label={translate('pages.hub.search.title')}
            alwaysOn
            resettable
            helperText={false}
        />,
        // the type only when the items are of several resources
        ...(!resource && types.length > 0
            ? [
                  <SelectArrayInput
                      key="resourceName"
                      source="resourceName"
                      label={translate('pages.hub.resource_type')}
                      choices={types}
                      {...SELECT_ARRAY_FILTER_PROPS}
                  />,
              ]
            : []),
        ...labels,
    ];

    return (
        <Box>
            <Box sx={{ mb: 2 }}>
                <FilterForm filters={filters} />
            </Box>
            <GridList
                spacing={2}
                linkType={false}
                component={<Box sx={{ width: '100%' }} />}
                empty={<Empty resource="hub" hasCreate={false} />}
            >
                <HubCard />
            </GridList>
        </Box>
    );
};
