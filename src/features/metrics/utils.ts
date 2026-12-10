// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { Identifier, RaRecord } from 'react-admin';
import {
    ChartsColorPaletteCallback,
    mangoFusionPaletteLight,
    mangoFusionPaletteDark,
} from '@mui/x-charts';
import { round } from 'lodash';

export const chartPalette: ChartsColorPaletteCallback = mode => {
    if (mode == 'light') {
        return mangoFusionPaletteLight;
    } else {
        return mangoFusionPaletteDark;
    }
};

export const valueFormatter = v => {
    return v ? round(v, 3) : v;
};

/**
 * A single point of a metric series, normalized from any of the API forms
 * (number, number[], point, point[]). Bare numbers carry their position as step.
 */
export type MetricPoint = {
    step?: number;
    time?: number;
    y: number;
};

/**
 * The x-axis used to draw a metric:
 * - step: every point has a step
 * - time: some steps are missing, every point has a time
 * - index: position in the series (bare and point series mixed, steps missing)
 */
export type MetricAxis = 'step' | 'time' | 'index';

/**
 * A set of values related to a specific metric, ex: {label:'v1',data:[{step:0,y:1}]}.
 * Data is null when the record has no value for the metric.
 */
export type Series = {
    data: MetricPoint[] | null;
    label: string;
};

/**
 * All sets of values related to a specific metric, ex: {name:'accuracy',series:[{label:'v1',data:1},{label:'v2',data:[1,2,3]}]}
 */
export type Metric = {
    name: string;
    series: Series[];
};

/**
 * Format the labels of the given series according to the resource type.
 * Run labels are formatted as: "<run.name> [run.metadata.created]".
 *
 * @param series
 * @param records
 * @param resource
 * @returns
 */
export const formatLabels = (
    series: Series[],
    records: RaRecord<Identifier>[],
    resource: string
): Series[] => {
    return series.map(s => {
        const record = records.find(r => r.id === s.label);
        return {
            ...s,
            label: record ? formatLabel(record, resource) : s.label,
        };
    });
};

export const formatLabel = (
    record: RaRecord<Identifier>,
    resource: string
): string => {
    if (resource === 'runs') {
        return `${record.name} [${new Date(
            record.metadata.created
        ).toLocaleString()}]`;
    }

    if (resource === 'models') {
        return `${record.name} [${new Date(
            record.metadata.created
        ).toLocaleString()}]`;
    }

    return '' + record.id;
};

const isPoint = (v: any): boolean =>
    v !== null && typeof v === 'object' && !Array.isArray(v) && 'value' in v;

const fromPoint = (p: any): MetricPoint => ({
    step: typeof p.step === 'number' ? p.step : undefined,
    time: typeof p._time === 'number' ? p._time : undefined,
    y: p.value,
});

/**
 * Normalize a metric value as returned by the API or stored in status
 * (number | number[] | point | point[]) into a list of points.
 *
 * @param v the metric value
 * @returns the points, or null when the value has an unknown shape
 */
export const toPoints = (v: any): MetricPoint[] | null => {
    if (v === null || v === undefined) {
        return null;
    }
    if (typeof v === 'number') {
        return [{ step: 0, y: v }];
    }
    if (isPoint(v)) {
        return [fromPoint(v)];
    }
    if (Array.isArray(v)) {
        if (!v.every(e => typeof e === 'number' || isPoint(e))) {
            return null;
        }
        return v.map((e, i) =>
            isPoint(e) ? fromPoint(e) : { step: i, y: e as number }
        );
    }
    return null;
};

/**
 * Choose the x-axis for a metric, considering all the series together.
 *
 * @param series
 * @returns
 */
export const getAxis = (series: Series[]): MetricAxis => {
    const points = series.flatMap(s => s.data ?? []);
    if (points.every(p => p.step !== undefined)) {
        return 'step';
    }
    if (points.every(p => p.time !== undefined)) {
        return 'time';
    }
    return 'index';
};

/**
 * The value shown for a series displayed as a single value: its last point.
 *
 * @param series
 * @returns
 */
export const getSingleValue = (series?: Series): number | undefined => {
    const data = series?.data;
    return data && data.length > 0 ? data[data.length - 1].y : undefined;
};

/**
 * Revert input to get an object with metrics and corresponding series.
 *
 * Values are normalized into points (see toPoints).
 *
 * @param input An object structured as {'recordId': {'metric1': number | number[] | point | point[], ...}}
 * @returns
 */
export const mergeData = (input: any) => {
    let merged: { [s: string]: Series[] } = {};
    let ids: string[] = [];
    Object.entries(input).forEach(([id, metricsSet]: [string, any]) => {
        ids.push(id);
        Object.entries(metricsSet).forEach(([metricName, val]) => {
            const data = toPoints(val);
            if (metricName in merged) {
                merged[metricName].push({
                    label: id,
                    data,
                });
            } else {
                merged[metricName] = [{ label: id, data }];
            }
        });
    });
    //add missing values as null to always display every series
    Object.values(merged).forEach((series: any[]) => {
        ids.forEach(id => {
            if (!series.some(s => s.label == id)) {
                series.push({ label: id, data: null });
            }
        });
    });

    return merged;
};
