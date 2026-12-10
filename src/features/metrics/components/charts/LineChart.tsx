// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import {
    LineChart as MuiLineChart,
    LineChartProps as MuiLineChartProps,
} from '@mui/x-charts';
import {
    chartPalette,
    getAxis,
    MetricPoint,
    Series,
    valueFormatter,
} from '../../utils';
import { useTheme } from '@mui/material';
import { useTranslate } from 'react-admin';

export const LineChart = (props: LineChartProps) => {
    const {
        series,
        reverseSeries = false,
        margin = {
            left: 16,
            right: 8,
            top: 8,
            bottom: 16,
        },
        ...rest
    } = props;
    const theme = useTheme();
    const translate = useTranslate();

    //do not display series with no data
    const visible = series.filter(s => s.data !== null && s.data.length > 0);

    //x values: step, time or position, shared by all the series
    const axis = getAxis(visible);
    const xOf = (p: MetricPoint, i: number): number =>
        (axis === 'step' ? p.step : axis === 'time' ? p.time : i) as number;
    const xs = visible
        .flatMap(s => (s.data as MetricPoint[]).map(xOf))
        .sort((a, b) => a - b)
        .filter((x, i, all) => i === 0 || x !== all[i - 1]);

    //align each series on the shared x values, null where it has no point
    const arraySeries = visible.map((s, i) => {
        const byX = new Map<number, number>();
        (s.data as MetricPoint[]).forEach((p, j) => byX.set(xOf(p, j), p.y));
        return {
            label: s.label,
            data: xs.map(x => (byX.has(x) ? (byX.get(x) as number) : null)),
            connectNulls: true,
            valueFormatter,
            color: chartPalette(theme.palette.mode)[i],
        };
    });

    const xLabel =
        axis === 'time'
            ? translate('fields.metrics.time')
            : translate('fields.metrics.step');

    const xAxis = [
        axis === 'time'
            ? {
                  data: xs.map(x => new Date(x)),
                  scaleType: 'time' as const,
                  valueFormatter: (v: Date, context) =>
                      context.location === 'tooltip'
                          ? `${xLabel} ${v.toLocaleString()}`
                          : v.toLocaleTimeString(),
              }
            : {
                  data: xs,
                  scaleType:
                      axis === 'step'
                          ? ('linear' as const)
                          : ('point' as const),
                  valueFormatter: (v: number, context) =>
                      context.location === 'tooltip' && axis === 'step'
                          ? `${xLabel} ${v}`
                          : `${v}`,
              },
    ];

    return (
        <MuiLineChart
            series={reverseSeries ? arraySeries.reverse() : arraySeries}
            xAxis={xAxis}
            hideLegend
            margin={margin}
            {...rest}
        />
    );
};

export type LineChartProps = Omit<MuiLineChartProps, 'series'> & {
    series: Series[];
    reverseSeries: boolean;
};
