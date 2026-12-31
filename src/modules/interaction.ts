/** Mouse and touch input on the canvas: hit testing, drag to pan, click to pin, wheel to zoom. */
import { showDetail, showTooltip } from './details';
import { canvas, tooltip } from './dom';
import { xToTime } from './layout';
import { renderChart } from './render';
import { state } from './state';
import type { Hit, Item } from './types';
import { clampWindow, saveViewToHash, setViewWindow, zoomAround } from './view';

/**
 * Find the item under (px, py), in canvas CSS pixels. Higher `pri` wins;
 * among events the one with the nearest line wins. `slop` widens every target,
 * for fingers.
 */
function findItemAt(px: number, py: number, slop = 0): Item | null {
    let best: Hit | null = null;
    let bp = -1;
    let bd = 1e9;
    for (let i = 0; i < state.hits.length; i++) {
        const h = state.hits[i];
        let ok = false;
        let d = 0;
        if (h.t === 'dot' || h.t === 'dia') {
            const dx = px - h.x;
            const dy = py - h.y;
            const r = h.r + slop;
            ok = dx * dx + dy * dy <= r * r;
        } else {
            ok = px >= h.x1 - slop && px <= h.x2 + slop && py >= h.y1 - slop && py <= h.y2 + slop;
            if (h.t === 'event') d = Math.abs(px - h.cx);
        }
        if (ok && (h.pri > bp || (h.pri === bp && d < bd))) {
            best = h;
            bp = h.pri;
            bd = d;
        }
    }
    return best ? best.it : null;
}

/** Extra hit radius for touch input, in CSS pixels. */
const TOUCH_SLOP = 10;

/**
 * Drag state. `moved` is the largest horizontal distance travelled, so
 * `pointerup` can tell a click (under 4 px) from a drag.
 */
let drag: { x: number; viewStart: number; viewEnd: number } | null = null;
let moved = 0;

/** Active pointers by id, in client coordinates. Two at once means a pinch. */
const pointers = new Map<number, { x: number; y: number }>();

/**
 * Pinch state: the finger distance and view at the start, and the time under the
 * midpoint, which stays under the midpoint as the fingers move.
 */
let pinch: { dist: number; span: number; anchor: number } | null = null;

/** Pointer position relative to the canvas. */
function canvasPoint(e: { clientX: number; clientY: number }) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
}

/** Distance and canvas-relative midpoint of the first two active pointers. */
function pinchGeometry() {
    const p = Array.from(pointers.values());
    const r = canvas.getBoundingClientRect();
    return {
        dist: Math.max(1, Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y)),
        mid: (p[0].x + p[1].x) / 2 - r.left,
    };
}

/** End any drag or pinch, for example when the browser takes the gesture over to scroll. */
function endGesture() {
    drag = null;
    pinch = null;
    canvas.classList.remove('dragging');
}

/** Attach the pointer, wheel and double-click handlers to the canvas. */
export function initPointerEvents() {
    // Press starts a drag and hides the tooltip. A second finger turns it into a pinch.
    canvas.addEventListener('pointerdown', function (e) {
        // Capture keeps drags working outside the canvas. It can throw for pointers the browser
        // no longer tracks; the gesture still works without it.
        try {
            canvas.setPointerCapture(e.pointerId);
        } catch {
            /* ignore */
        }
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        tooltip.style.opacity = '0';
        if (pointers.size === 2) {
            const g = pinchGeometry();
            pinch = { dist: g.dist, span: state.viewEnd - state.viewStart, anchor: xToTime(g.mid) };
            drag = null;
            moved = Infinity; // a pinch is never a tap
            return;
        }
        if (pointers.size > 2) return;
        drag = { x: e.clientX, viewStart: state.viewStart, viewEnd: state.viewEnd };
        moved = 0;
        canvas.classList.add('dragging');
    });

    // While pinching, zoom around the fingers. While dragging, pan. Otherwise update hover,
    // tooltip and cursor (mouse and pen only; touch has no hover).
    canvas.addEventListener('pointermove', function (e) {
        if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && pointers.size >= 2) {
            const g = pinchGeometry();
            const span = (pinch.span * pinch.dist) / g.dist;
            const start = pinch.anchor - ((g.mid - state.leftMargin) / state.plotWidth) * span;
            const c = clampWindow(start, start + span);
            state.viewStart = c[0];
            state.viewEnd = c[1];
            renderChart();
            return;
        }
        if (drag) {
            const dx = e.clientX - drag.x;
            moved = Math.max(moved, Math.abs(dx));
            const s = drag.viewEnd - drag.viewStart;
            const d = (-dx / state.plotWidth) * s;
            const c = clampWindow(drag.viewStart + d, drag.viewEnd + d);
            state.viewStart = c[0];
            state.viewEnd = c[1];
            renderChart();
            return;
        }
        if (e.pointerType === 'touch') return;
        const p = canvasPoint(e);
        const it = findItemAt(p.x, p.y);
        if (it !== state.hoveredItem) {
            state.hoveredItem = it;
            renderChart();
        }
        if (it) showTooltip(it, e.clientX, e.clientY);
        else tooltip.style.opacity = '0';
        canvas.style.cursor = it ? 'pointer' : 'grab';
    });

    // A tap or click pins (or unpins) the item under the pointer. On touch, the tooltip is
    // also shown at the tap, since the detail panel may be off screen. A drag or pinch just
    // saves the view to the URL.
    canvas.addEventListener('pointerup', function (e) {
        pointers.delete(e.pointerId);
        if (pinch) {
            // Wait for every finger to lift so the remaining one doesn't start a pan.
            if (pointers.size === 0) {
                endGesture();
                saveViewToHash();
            }
            return;
        }
        const wasClick = drag && moved < 4;
        endGesture();
        if (wasClick) {
            const touch = e.pointerType === 'touch';
            const p = canvasPoint(e);
            const it = findItemAt(p.x, p.y, touch ? TOUCH_SLOP : 0);
            state.pinnedItem = it && it !== state.pinnedItem ? it : null;
            showDetail(state.pinnedItem);
            renderChart();
            if (touch && state.pinnedItem) showTooltip(state.pinnedItem, e.clientX, e.clientY);
        } else saveViewToHash();
    });

    // The browser cancels the pointer when it takes over the gesture, for example a vertical
    // swipe that scrolls the page (see `touch-action: pan-y` on the canvas).
    canvas.addEventListener('pointercancel', function (e) {
        pointers.delete(e.pointerId);
        endGesture();
    });

    // Clear hover when the cursor leaves, unless a drag is in progress. Touch pointers "leave"
    // after every tap, which would hide the tap tooltip, so they are ignored.
    canvas.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        if (!drag) {
            state.hoveredItem = null;
            tooltip.style.opacity = '0';
            renderChart();
        }
    });

    // Cmd/Ctrl + wheel zooms around the cursor. A plain wheel is left alone so the page scrolls.
    // Trackpad pinches also arrive as wheel events with ctrlKey set, so pinch-to-zoom still works.
    canvas.addEventListener(
        'wheel',
        function (e) {
            if (!e.ctrlKey && !e.metaKey) return;
            // Stop the browser's own page zoom on Ctrl + wheel.
            e.preventDefault();
            // Normalise line and page scrolling (Firefox) to pixels.
            const dy =
                e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
            // Pinches send small deltas and need a larger step than mouse-wheel notches (about 100 px).
            const step = Math.abs(dy) < 50 ? 0.01 : 0.0016;
            const r = canvas.getBoundingClientRect();
            zoomAround(e.clientX - r.left, Math.exp(dy * step));
        },
        { passive: false },
    );

    // Double-click zooms in 2.5x around the cursor.
    canvas.addEventListener('dblclick', function (e) {
        const r = canvas.getBoundingClientRect();
        const m = xToTime(e.clientX - r.left);
        const s = (state.viewEnd - state.viewStart) / 2.5;
        setViewWindow(m - s / 2, m + s / 2, true);
    });
}
