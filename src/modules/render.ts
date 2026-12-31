/** Canvas drawing for the axis, event lines and each lane, and recording of hit targets. */
import { AXIS_HEIGHT, DOT_RADIUS, FULL_END, LANE_LABEL_FONT } from './constants';
import { live, members, studio } from './data';
import { updateSummaryText } from './details';
import { ctx } from './dom';
import { hasLocationFilter, matchesFilters } from './filters';
import { formatDate, formatMonthYear } from './format';
import {
    assignDotRows,
    buildTicks,
    layoutEventLabels,
    layoutStudioLabels,
    timeToX,
} from './layout';
import { state } from './state';
import type { Act, EventItem, Lane } from './types';

/** Colour for an event line and label, chosen by its tone. */
function eventColor(e: EventItem) {
    return e.tone === 'good'
        ? state.palette.good
        : e.tone === 'info'
          ? state.palette.info
          : state.palette.loss;
}

/**
 * Repaint everything, back to front: background, lane labels, grid and axis,
 * event lines and labels, then each lane's contents clipped to its lane.
 * Also rebuilds `hits` and refreshes the summary line.
 */
export function renderChart() {
    ctx.setTransform(state.pixelRatio, 0, 0, state.pixelRatio, 0, 0);
    ctx.clearRect(0, 0, state.width, state.height);
    ctx.fillStyle = state.palette.bg;
    ctx.fillRect(0, 0, state.width, state.height);
    state.hits = [];
    const tk = buildTicks();
    const bottom = state.lanes.length
        ? state.lanes[state.lanes.length - 1].y + state.lanes[state.lanes.length - 1].h
        : AXIS_HEIGHT;
    // lane backgrounds + labels
    ctx.textBaseline = 'alphabetic';
    state.lanes.forEach(function (l) {
        ctx.fillStyle = state.palette.lane;
        ctx.fillRect(state.leftMargin - 8, l.y, state.plotWidth + 16, l.h);
        ctx.fillStyle = state.palette.laneLabel;
        ctx.font = LANE_LABEL_FONT;
        if (!state.compact) {
            ctx.textAlign = 'right';
            ctx.fillText(l.label, state.leftMargin - 14, l.y + 20);
            if (l.sub) {
                ctx.fillStyle = state.palette.laneSub;
                ctx.font = '12px Helvetica, Arial, sans-serif';
                ctx.fillText(l.sub, state.leftMargin - 14, l.y + 36);
            }
        }
    });
    // grid lines (clipped), then axis labels (not clipped so edge years stay whole)
    ctx.save();
    ctx.beginPath();
    ctx.rect(state.leftMargin - 8, 0, state.plotWidth + 16, state.height);
    ctx.clip();
    tk.forEach(function (t) {
        const x = timeToX(t.ms);
        ctx.strokeStyle = t.major ? state.palette.gridMajor : state.palette.gridMinor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, AXIS_HEIGHT - 6);
        ctx.lineTo(x + 0.5, bottom);
        ctx.stroke();
    });
    ctx.restore();
    ctx.fillStyle = state.palette.axis;
    ctx.font = '12px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    tk.forEach(function (t) {
        const x = timeToX(t.ms);
        if (t.label && x >= state.leftMargin - 2 && x <= state.leftMargin + state.plotWidth + 2) {
            ctx.fillText(t.label, x, AXIS_HEIGHT - 12);
            ctx.fillText(t.label, x, bottom + 16);
        }
    });
    // events (behind content)
    ctx.save();
    ctx.beginPath();
    ctx.rect(state.leftMargin - 8, 0, state.plotWidth + 16, state.height);
    ctx.clip();
    const evs = layoutEventLabels(timeToX, state.eventRows).map(function (v) {
        return { e: v.e, x: v.x, cx: v.cx, w: v.w, ly: bottom + 38 + v.row * 34 };
    });
    evs.forEach(function (v) {
        const e = v.e;
        const x = v.x;
        state.hits.push({
            t: 'event',
            x1: x - 4,
            x2: x + 4,
            cx: x,
            y1: AXIS_HEIGHT,
            y2: bottom,
            it: e,
            pri: 1,
        });
    });
    evs.forEach(function (v) {
        const hot = state.hoveredItem === v.e || state.pinnedItem === v.e;
        ctx.strokeStyle = eventColor(v.e);
        ctx.lineWidth = hot ? 3 : 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(v.x, AXIS_HEIGHT - 4);
        ctx.lineTo(v.x, v.ly - 14);
        ctx.stroke();
        ctx.setLineDash([]);
    });
    ctx.restore();
    evs.forEach(function (v) {
        ctx.fillStyle = state.palette.evBack;
        ctx.fillRect(v.cx - v.w / 2, v.ly - 14, v.w, 34);
        ctx.fillStyle = eventColor(v.e);
        ctx.textAlign = 'center';
        ctx.font = '700 13px Helvetica, Arial, sans-serif';
        ctx.fillText(v.e.name, v.cx, v.ly);
        ctx.font = '12px Helvetica, Arial, sans-serif';
        ctx.fillText(formatDate(v.e.ms), v.cx, v.ly + 16);
    });
    // Compact layout: lane labels go in the strip above each lane, drawn over the grid and
    // event lines on a background patch so they stay readable.
    if (state.compact) {
        ctx.textAlign = 'left';
        state.lanes.forEach(function (l) {
            const lx = state.leftMargin - 8;
            ctx.font = LANE_LABEL_FONT;
            const w = ctx.measureText(l.label).width;
            ctx.fillStyle = state.palette.bg;
            ctx.fillRect(lx - 2, l.y - 21, w + 6, 19);
            ctx.fillStyle = state.palette.laneLabel;
            ctx.fillText(l.label, lx, l.y - 7);
            if (l.sub) {
                ctx.fillStyle = state.palette.laneSub;
                ctx.font = '12px Helvetica, Arial, sans-serif';
                ctx.fillText(l.sub, lx + w + 8, l.y - 7);
            }
        });
    }
    state.lanes.forEach(function (l) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(state.leftMargin - 8, l.y, state.plotWidth + 16, l.h);
        ctx.clip();
        if (l.key === 'Lineup') drawLineupLane(l);
        else if (l.key === 'Studio') drawStudioLane(l);
        else drawLiveLane(l);
        ctx.restore();
    });
    updateSummaryText();
}

/** Lineup lane: one bar per member. The name goes inside the bar if it fits, otherwise to its right. Dimmed when a search doesn't match. */
function drawLineupLane(l: Lane) {
    members.forEach(function (m, i) {
        const y = l.y + 14 + i * 22;
        const e = m.e === null ? FULL_END : m.e;
        const x1 = timeToX(m.s);
        const x2 = timeToX(e);
        if (x2 < state.leftMargin - 8 || x1 > state.leftMargin + state.plotWidth + 8) return;
        const dim = state.searchQuery && !matchesFilters(m);
        const hot = state.hoveredItem === m || state.pinnedItem === m;
        ctx.globalAlpha = dim ? 0.2 : 1;
        ctx.fillStyle = m.hatch ? state.hatchPattern || state.palette.bar : state.palette.bar;
        ctx.strokeStyle = m.hatch ? state.palette.hatchLine : state.palette.bar;
        ctx.lineWidth = hot ? 2.5 : 1;
        roundedRectPath(x1, y, Math.max(2, x2 - x1), 15, 3);
        ctx.fill();
        ctx.stroke();
        ctx.font = '600 12px Helvetica, Arial, sans-serif';
        ctx.textAlign = 'left';
        const tw = ctx.measureText(m.name).width;
        const vx1 = Math.max(x1, state.leftMargin);
        const vx2 = Math.min(x2, state.leftMargin + state.plotWidth);
        if (!m.hatch && vx2 - vx1 > tw + 14) {
            ctx.fillStyle = state.palette.barIn;
            ctx.fillText(m.name, vx1 + 7, y + 11.5);
        } else {
            ctx.fillStyle = state.palette.barOut;
            ctx.font = '12px Helvetica, Arial, sans-serif';
            ctx.fillText(m.name, Math.max(x2, state.leftMargin) + 7, y + 11.5);
        }
        ctx.globalAlpha = 1;
        state.hits.push({
            t: 'bar',
            x1: Math.max(x1, state.leftMargin),
            x2: Math.min(x2, state.leftMargin + state.plotWidth),
            y1: y,
            y2: y + 15,
            it: m,
            pri: 2,
        });
    });
}

/** Path a rounded rectangle (does not fill or stroke). */
function roundedRectPath(x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

/** Studio lane: a diamond on the baseline, a thin stem up to the label, and the title with its month and year. */
function drawStudioLane(l: Lane) {
    const info = layoutStudioLabels(timeToX);
    const base = l.y + l.h - 18;
    studio.forEach(function (s, i) {
        const x = timeToX(s.ms);
        if (x < state.leftMargin - 2 || x > state.leftMargin + state.plotWidth + 2) return;
        const li = info.items[i];
        const ly = l.y + 24 + li.level * 22;
        const dim = state.searchQuery && !matchesFilters(s);
        const hot = state.hoveredItem === s || state.pinnedItem === s;
        ctx.globalAlpha = dim ? 0.2 : 1;
        ctx.strokeStyle = state.palette.studio;
        ctx.globalAlpha *= 0.45;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, ly + 4);
        ctx.lineTo(x + 0.5, base - 8);
        ctx.stroke();
        ctx.globalAlpha = dim ? 0.2 : 1;
        // Band albums are diamonds; Dave solo albums are triangles, matching the live markers.
        const sz = hot ? 11 : 9;
        ctx.fillStyle = state.palette.studio;
        ctx.beginPath();
        if (s.act === 'dave') {
            ctx.moveTo(x, base - sz);
            ctx.lineTo(x + sz, base + sz * 0.75);
            ctx.lineTo(x - sz, base + sz * 0.75);
        } else {
            ctx.moveTo(x, base - sz);
            ctx.lineTo(x + sz, base);
            ctx.lineTo(x, base + sz);
            ctx.lineTo(x - sz, base);
        }
        ctx.closePath();
        ctx.fill();
        // Title then date, starting at the label's left edge from layoutStudioLabels.
        const dtxt = '· ' + formatMonthYear(s.ms);
        const lx = li.a + 2;
        ctx.textAlign = 'left';
        ctx.font = '600 13px Helvetica, Arial, sans-serif';
        const tw = ctx.measureText(s.title).width;
        ctx.fillStyle = state.palette.studioTitle;
        ctx.fillText(s.title, lx, ly + 3);
        ctx.fillStyle = state.palette.studioDate;
        ctx.font = '13px Helvetica, Arial, sans-serif';
        ctx.fillText(dtxt, lx + tw + 6, ly + 3);
        ctx.globalAlpha = 1;
        state.hits.push({ t: 'dia', x: x, y: base, r: sz + 3, it: s, pri: 3 });
    });
}

/**
 * The marker for one live release, in the series colour. Full band: a filled dot.
 * Dave & Tim: a hollow ring. Dave solo: a filled triangle. All fit in the same
 * `DOT_RADIUS` circle, so packing and hit testing don't change.
 */
export function drawReleaseMarker(
    x: number,
    y: number,
    act: Act,
    color: string,
    c: CanvasRenderingContext2D = ctx,
) {
    const r = DOT_RADIUS;
    const alpha = c.globalAlpha;
    c.beginPath();
    if (act === 'dave-tim') {
        // Ring: background fill so grid lines don't show through, then a thick outline.
        c.arc(x, y, r - 1.25, 0, Math.PI * 2);
        c.globalAlpha = 1;
        c.fillStyle = state.palette.lane;
        c.fill();
        c.globalAlpha = alpha;
        c.strokeStyle = color;
        c.lineWidth = 2.5;
        c.stroke();
        return;
    }
    if (act === 'dave') {
        // Triangle pointing up, centred on the dot's position.
        c.moveTo(x, y - r - 0.5);
        c.lineTo(x + r + 0.5, y + r - 1);
        c.lineTo(x - r - 0.5, y + r - 1);
        c.closePath();
    } else {
        c.arc(x, y, r, 0, Math.PI * 2);
    }
    c.fillStyle = color;
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = state.palette.dotRing;
    c.lineWidth = 1;
    c.stroke();
    c.globalAlpha = alpha;
}

/** One live series: a dot per release, packed into rows. Filtered-out dots fade, search matches get a ring. */
function drawLiveLane(l: Lane) {
    const items = live.filter(function (i) {
        return i.series === l.key;
    });
    const pk = assignDotRows(items, timeToX);
    const maxRows = Math.max(1, Math.floor((l.h - 26) / (2 * DOT_RADIUS + 3)));
    items.forEach(function (it, i) {
        const x = timeToX(it.ms);
        if (
            x < state.leftMargin - DOT_RADIUS - 2 ||
            x > state.leftMargin + state.plotWidth + DOT_RADIUS + 2
        )
            return;
        const r = Math.min(pk.assign[i], maxRows - 1);
        const y = l.y + 18 + r * (2 * DOT_RADIUS + 3) + DOT_RADIUS;
        const dim = (state.searchQuery || hasLocationFilter()) && !matchesFilters(it);
        const hot = state.hoveredItem === it || state.pinnedItem === it;
        ctx.globalAlpha = dim ? 0.15 : 0.9;
        drawReleaseMarker(x, y, it.act, state.palette.col[it.series]);
        ctx.globalAlpha = 1;
        if (hot || (state.searchQuery && !dim)) {
            ctx.strokeStyle = hot ? state.palette.hover : state.palette.col[it.series];
            ctx.lineWidth = hot ? 2.5 : 2;
            ctx.beginPath();
            ctx.arc(x, y, DOT_RADIUS + 3, 0, 6.2832);
            ctx.stroke();
        }
        state.hits.push({ t: 'dot', x: x, y: y, r: DOT_RADIUS + 3, it: it, pri: 4 });
    });
}
