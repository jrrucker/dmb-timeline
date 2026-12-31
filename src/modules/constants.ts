/** Fixed values: time units, the full timeline range, layout sizes, series names and external URLs. */
import type { Act, Series } from './types';

/** One day and one average year, in milliseconds. */
export const DAY = 864e5;

export const YEAR = 365.25 * DAY;

/** Display name for each series (legend chips, tooltips, summary). */
export const LABEL: Record<Series, string> = {
    DMBLive: 'DMBLive',
    'Live Trax': 'Live Trax',
    Other: 'Live Releases',
    Warehouse: 'The Warehouse',
};

/** Performer shown in tooltips and the key for releases that aren't the full band. */
export const ACT_LABEL: Record<Act, string> = {
    band: 'Dave Matthews Band',
    'dave-tim': 'Dave Matthews & Tim Reynolds',
    dave: 'Dave Matthews (solo)',
};

/** Series in display order. */
export const SERIES: Series[] = ['DMBLive', 'Live Trax', 'Other', 'Warehouse'];

/** Full timeline bounds (1991-01-01 to 2027-01-01) and the tightest allowed zoom (30 days). */
export const FULL_START = Date.UTC(1991, 0, 1);

export const FULL_END = Date.UTC(2027, 0, 1);

export const MIN_SPAN = 30 * DAY;

/** Right margin on wide screens. */
export const RIGHT_MARGIN = 28;
/**
 * Below this chart width the layout is compact: lane labels sit in a strip above each lane
 * instead of in a left margin, so the plot gets nearly the full width of a phone screen.
 */
export const COMPACT_WIDTH = 600;
/** Left and right margin in the compact layout. */
export const COMPACT_MARGIN = 16;
/** Height of the label strip above each lane in the compact layout. */
export const LABEL_STRIP = 22;
/** Font for lane labels. Also used to measure them when sizing the left margin. */
export const LANE_LABEL_FONT = '700 14px Helvetica, Arial, sans-serif';

export const AXIS_HEIGHT = 34;

export const LANE_GAP = 8;

export const DOT_RADIUS = 6;

/** Base URL for outbound links. */
export const ALMANAC = 'https://dmbalmanac.com/';
