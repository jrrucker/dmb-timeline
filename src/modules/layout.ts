/** Geometry: time to pixel conversion, row packing, lane sizing and axis ticks. */
import {
    AXIS_HEIGHT,
    DAY,
    DOT_RADIUS,
    FULL_END,
    FULL_START,
    LANE_GAP,
    RIGHT_MARGIN,
    SERIES,
    YEAR,
} from './constants';
import { events, live, members, studio } from './data';
import { canvas, ctx, getElement } from './dom';
import { formatMonthYear } from './format';
import { createHatchPattern } from './hatch';
import { state } from './state';
import type { StudioLevels, Tick } from './types';

/** Time (ms) to canvas x pixel for the current window. */
export function timeToX(ms: number) {
    return (
        state.leftMargin +
        ((ms - state.viewStart) / (state.viewEnd - state.viewStart)) * state.plotWidth
    );
}

/** Canvas x pixel back to time (ms). */
export function xToTime(x: number) {
    return (
        state.viewStart +
        ((x - state.leftMargin) / state.plotWidth) * (state.viewEnd - state.viewStart)
    );
}

/**
 * Stack live-release dots so they don't overlap. Each item goes in the first row
 * whose last dot is far enough left. Returns the row count and each item's row.
 * Items must be sorted by `ms`.
 */
export function assignDotRows(items: { ms: number }[], xf: (ms: number) => number) {
    const rows: number[] = [];
    const out: number[] = [];
    for (let i = 0; i < items.length; i++) {
        const x = xf(items[i].ms);
        let r = 0;
        for (; ; r++) {
            if (r >= rows.length) rows.push(-1e9);
            if (x - rows[r] > 2 * DOT_RADIUS + 2) {
                rows[r] = x;
                break;
            }
        }
        out.push(r);
    }
    return { rows: rows.length, assign: out };
}

/**
 * Place each studio album's text label on a row that doesn't collide with others.
 * The label goes right of the diamond, or left if it would run past the right edge.
 * Uses canvas text measurement, so the font must match `drawStudioLane`.
 */
export function layoutStudioLabels(xf: (ms: number) => number): StudioLevels {
    ctx.font = '600 13px Helvetica, Arial, sans-serif';
    const ends: number[][][] = [];
    const lv: StudioLevels['items'] = [];
    for (let i = 0; i < studio.length; i++) {
        const s = studio[i];
        const x = xf(s.ms);
        const w = ctx.measureText(s.title + '  · ' + formatMonthYear(s.ms)).width + 14;
        let a = x + 6;
        let b = x + 6 + w;
        if (b > state.leftMargin + state.plotWidth + RIGHT_MARGIN) {
            a = x - 6 - w;
            b = x - 6;
        }
        let l = 0;
        for (; ; l++) {
            if (l >= ends.length) ends.push([]);
            let ok = true;
            for (let j = 0; j < ends[l].length; j++) {
                if (a < ends[l][j][1] + 4 && b > ends[l][j][0] - 4) {
                    ok = false;
                    break;
                }
            }
            if (ok) {
                ends[l].push([a, b]);
                break;
            }
        }
        lv.push({ level: l, a: a, b: b, left: b <= x });
    }
    return { levels: ends.length, items: lv };
}

/**
 * Recompute sizes and lane positions. Call on resize, theme change and when a
 * lane is shown or hidden. Lane heights are measured against the fully
 * zoomed-out window so they stay fixed while the user zooms and pans.
 */
export function layoutChart() {
    const cssW = getElement('wrap').clientWidth;
    state.width = Math.max(640, cssW);
    state.pixelRatio = window.devicePixelRatio || 1;
    state.leftMargin = state.width < 900 ? 96 : 150;
    state.plotWidth = state.width - state.leftMargin - RIGHT_MARGIN;
    // fixed lane heights from the fully zoomed-out view
    const sv0 = state.viewStart;
    const sv1 = state.viewEnd;
    state.viewStart = FULL_START;
    state.viewEnd = FULL_END;
    state.laneHeights = {};
    SERIES.forEach(function (s) {
        const items = live.filter(function (i) {
            return i.series === s;
        });
        state.laneHeights[s] = Math.max(
            54,
            assignDotRows(items, timeToX).rows * (2 * DOT_RADIUS + 3) + 26,
        );
    });
    state.laneHeights.Lineup = members.length * 22 + 24;
    state.laneHeights.Studio = layoutStudioLabels(timeToX).levels * 22 + 62;
    state.viewStart = sv0;
    state.viewEnd = sv1;
    state.lanes = [];
    let y = AXIS_HEIGHT + 4;
    const laneDefs: [string, string, string | null][] = [
        ['Lineup', 'Lineup', null],
        ['Studio', 'Studio albums', null],
    ];
    SERIES.forEach(function (s) {
        laneDefs.push([
            s,
            s === 'Other' ? 'Other live' : s === 'Warehouse' ? 'The Warehouse' : s,
            s === 'Warehouse' ? 'single night' : null,
        ]);
    });
    laneDefs.forEach(function (d) {
        if (state.hiddenLanes[d[0]]) return;
        state.lanes.push({ key: d[0], label: d[1], sub: d[2], y: y, h: state.laneHeights[d[0]] });
        y += state.laneHeights[d[0]] + LANE_GAP;
    });
    state.height = y + Math.max(74, 38 + 16 + 34 * (Math.min(events.length, 3) - 1) + 14);
    canvas.style.height = state.height + 'px';
    canvas.width = Math.round(state.width * state.pixelRatio);
    canvas.height = Math.round(state.height * state.pixelRatio);
    state.hatchPattern = createHatchPattern();
}

/**
 * Axis ticks for the current window. The granularity depends on `ppy`
 * (pixels per year): 5-, 2- or 1-year steps, then quarters, then months,
 * then days (every 5th plus the 1st).
 */
export function buildTicks() {
    const span = state.viewEnd - state.viewStart;
    const ppy = (state.plotWidth * YEAR) / span;
    const out: Tick[] = [];
    let y: number;
    let m: number;
    const a = new Date(state.viewStart);
    const b = state.viewEnd;
    if (ppy < 250) {
        const step = ppy < 30 ? 5 : ppy < 60 ? 2 : 1;
        for (y = a.getUTCFullYear(); Date.UTC(y, 0, 1) <= b; y++) {
            if (Date.UTC(y, 0, 1) < state.viewStart - DAY) continue;
            out.push({
                ms: Date.UTC(y, 0, 1),
                label: y % step === 0 ? String(y) : '',
                major: y % step === 0,
            });
        }
    } else if (ppy < 1100) {
        for (y = a.getUTCFullYear(); Date.UTC(y, 0, 1) <= b; y++)
            for (m = 0; m < 12; m += 3) {
                const t = Date.UTC(y, m, 1);
                if (t < state.viewStart - DAY || t > b) continue;
                out.push({
                    ms: t,
                    label:
                        m === 0
                            ? String(y)
                            : new Date(t).toLocaleDateString('en-US', {
                                  timeZone: 'UTC',
                                  month: 'short',
                              }),
                    major: m === 0,
                });
            }
    } else if (ppy < 5000) {
        for (y = a.getUTCFullYear(); Date.UTC(y, 0, 1) <= b; y++)
            for (m = 0; m < 12; m++) {
                const t2 = Date.UTC(y, m, 1);
                if (t2 < state.viewStart - DAY || t2 > b) continue;
                out.push({
                    ms: t2,
                    label:
                        m === 0
                            ? String(y)
                            : new Date(t2).toLocaleDateString('en-US', {
                                  timeZone: 'UTC',
                                  month: 'short',
                              }),
                    major: m === 0,
                });
            }
    } else {
        let t3 = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 1);
        for (; t3 <= b; t3 += DAY) {
            const dd = new Date(t3).getUTCDate();
            if (t3 < state.viewStart - DAY) continue;
            if (dd === 1 || dd % 5 === 0)
                out.push({
                    ms: t3,
                    label: dd === 1 ? formatMonthYear(t3) : String(dd),
                    major: dd === 1,
                });
        }
    }
    return out;
}
