// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import {
    Box,
    Card,
    CardContent,
    CardHeader,
    DialogContent,
    DialogTitle,
    IconButton,
} from '@mui/material';
import { useTranslate } from 'react-admin';
import { SingleValue } from './charts/SingleValue';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import CloseIcon from '@mui/icons-material/Close';
import { ComparisonTable } from './charts/ComparisonTable';
import React, { useCallback, useState } from 'react';
import { LineChart } from './charts/LineChart';
import { Metric } from '../utils';
import {
    StyledDialog,
    StyledDialogClasses,
} from '../../../common/theme/StyledDialog';

const getChartByMetric = (metric: string, props: any) => {
    // const lowerCaseMetric = metric.toLowerCase();
    // if (chartMap[lowerCaseMetric])
    //     return React.createElement(chartMap[lowerCaseMetric], props);
    // return <MetricNotSupported />;
    return <LineChart {...props} />;
};

export const MetricCard = (props: { metric: Metric; comparison: boolean }) => {
    const { metric, comparison } = props;
    const useChart = metric.series.some(s => s.data && s.data.length > 1);

    const chart = useChart ? (
        getChartByMetric(metric.name, {
            series: metric.series,
            reverseSeries: true,
        })
    ) : comparison ? (
        <ComparisonTable values={metric.series} />
    ) : (
        <SingleValue values={metric.series[0]} />
    );

    return (
        <Card>
            <CardHeader
                title={metric.name}
                action={
                    <FullScreenButton title={metric.name}>
                        {chart}
                    </FullScreenButton>
                }
            />
            <CardContent sx={{ paddingTop: 0 }}>
                <Box sx={{ height: '180px', overflowY: 'auto' }}>{chart}</Box>
            </CardContent>
        </Card>
    );
};

const FullScreenButton = (props: {
    title: string;
    children: React.ReactNode;
}) => {
    const { title: label, children } = props;
    const [open, setOpen] = useState(false);
    const translate = useTranslate();

    const handleDialogOpen = e => {
        setOpen(true);
        e.stopPropagation();
    };

    const handleDialogClose = e => {
        setOpen(false);
        e.stopPropagation();
    };

    const handleClick = useCallback(e => {
        e.stopPropagation();
    }, []);

    return (
        <>
            <IconButton aria-label="fullscreen" onClick={handleDialogOpen}>
                <OpenInFullIcon />
            </IconButton>
            <StyledDialog
                open={open}
                fullScreen
                onClose={handleDialogClose}
                onClick={handleClick}
                aria-labelledby="inspect-dialog-title"
            >
                <div className={StyledDialogClasses.header}>
                    <DialogTitle
                        id="inspect-dialog-title"
                        className={StyledDialogClasses.title}
                    >
                        {translate(label)}
                    </DialogTitle>
                    <IconButton
                        aria-label={translate('ra.action.close')}
                        title={translate('ra.action.close')}
                        onClick={handleDialogClose}
                        size="small"
                        className={StyledDialogClasses.closeButton}
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </div>

                <DialogContent>{children}</DialogContent>
            </StyledDialog>
        </>
    );
};
