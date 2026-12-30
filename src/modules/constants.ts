/** Fixed values: time units, the full timeline range, layout sizes, series names and external URLs. */
import type { Series } from './types';

/** One day and one average year, in milliseconds. */
export const DAY = 864e5;

export const YEAR = 365.25 * DAY;

/** Display name for each series (legend chips, tooltips, summary). */
export const LABEL: Record<Series, string> = {
    DMBLive: 'DMBLive',
    'Live Trax': 'Live Trax',
    Other: 'Other live releases',
    Warehouse: 'The Warehouse (single night)',
};

/** Series in display order. */
export const SERIES: Series[] = ['DMBLive', 'Live Trax', 'Other', 'Warehouse'];

/** Full timeline bounds (1991-01-01 to 2027-01-01) and the tightest allowed zoom (30 days). */
export const FULL_START = Date.UTC(1991, 0, 1);

export const FULL_END = Date.UTC(2027, 0, 1);

export const MIN_SPAN = 30 * DAY;

export const RIGHT_MARGIN = 28;

export const AXIS_HEIGHT = 34;

export const LANE_GAP = 8;

export const DOT_RADIUS = 6;

/** Base URL for outbound links. */
export const ALMANAC = 'https://dmbalmanac.com/';
