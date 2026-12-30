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
 * among events the one with the nearest line wins.
 */
function findItemAt(px: number, py: number): Item | null {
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
            ok = dx * dx + dy * dy <= h.r * h.r;
        } else {
            ok = px >= h.x1 && px <= h.x2 && py >= h.y1 && py <= h.y2;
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

/**
 * Drag state. `moved` is the largest horizontal distance travelled, so
 * `pointerup` can tell a click (under 4 px) from a drag.
 */
let drag: { x: number; viewStart: number; viewEnd: number } | null = null;

let moved = 0;

/** Attach the pointer, wheel and double-click handlers to the canvas. */
export function initPointerEvents() {
    // Press starts a drag and hides the tooltip.
    canvas.addEventListener('pointerdown', function (e) {
        canvas.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, viewStart: state.viewStart, viewEnd: state.viewEnd };
        moved = 0;
        canvas.classList.add('dragging');
        tooltip.style.opacity = '0';
    });

    // While dragging, pan. Otherwise update hover, tooltip and cursor.
    canvas.addEventListener('pointermove', function (e) {
        const r = canvas.getBoundingClientRect();
        const px = e.clientX - r.left;
        const py = e.clientY - r.top;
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
        const it = findItemAt(px, py);
        if (it !== state.hoveredItem) {
            state.hoveredItem = it;
            renderChart();
        }
        if (it) showTooltip(it, e.clientX, e.clientY);
        else tooltip.style.opacity = '0';
        canvas.style.cursor = it ? 'pointer' : 'grab';
    });

    // A click pins (or unpins) the item under the cursor. A drag just saves the view to the URL.
    canvas.addEventListener('pointerup', function (e) {
        const wasClick = drag && moved < 4;
        drag = null;
        canvas.classList.remove('dragging');
        if (wasClick) {
            const r = canvas.getBoundingClientRect();
            const it = findItemAt(e.clientX - r.left, e.clientY - r.top);
            state.pinnedItem = it && it !== state.pinnedItem ? it : null;
            showDetail(state.pinnedItem);
            renderChart();
        } else saveViewToHash();
    });

    // Clear hover when the cursor leaves, unless a drag is in progress.
    canvas.addEventListener('pointerleave', function () {
        if (!drag) {
            state.hoveredItem = null;
            tooltip.style.opacity = '0';
            renderChart();
        }
    });

    // Wheel zooms around the cursor. Pinch gestures arrive with ctrlKey set and need a larger step.
    canvas.addEventListener(
        'wheel',
        function (e) {
            e.preventDefault();
            const r = canvas.getBoundingClientRect();
            const f = Math.exp(e.ctrlKey ? e.deltaY * 0.01 : e.deltaY * 0.0016);
            zoomAround(e.clientX - r.left, f);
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
