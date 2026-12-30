/** The visible time window: clamping, animated changes, zooming and the URL hash. */
import { DAY, FULL_END, FULL_START, MIN_SPAN } from './constants';
import { parseUtcDate } from './format';
import { xToTime } from './layout';
import { renderChart } from './render';
import { state } from './state';

/**
 * Keep a window inside the full bounds and at least `MINSPAN` wide.
 * Panning past an edge slides the window back instead of shrinking it.
 */
export function clampWindow(a: number, b: number): [number, number] {
    let s = b - a;
    if (s < MIN_SPAN) {
        const m = (a + b) / 2;
        a = m - MIN_SPAN / 2;
        b = m + MIN_SPAN / 2;
        s = MIN_SPAN;
    }
    if (s > FULL_END - FULL_START) {
        a = FULL_START;
        b = FULL_END;
    }
    if (a < FULL_START) {
        a = FULL_START;
        b = a + s;
    }
    if (b > FULL_END) {
        b = FULL_END;
        a = b - s;
    }
    return [a, b];
}

/** Pending animation frame id, or null. */
let anim: number | null = null;

/** Set the window to [a, b] (after clamping), either at once or with a 260 ms ease-out. Updates the URL hash when finished. */
export function setViewWindow(a: number, b: number, animate: boolean) {
    const c = clampWindow(a, b);
    a = c[0];
    b = c[1];
    if (anim) cancelAnimationFrame(anim);
    if (!animate) {
        state.viewStart = a;
        state.viewEnd = b;
        renderChart();
        saveViewToHash();
        return;
    }
    const s0 = state.viewStart;
    const s1 = state.viewEnd;
    const t0 = performance.now();
    const dur = 260;
    (function step(now: number) {
        let k = Math.min(1, (now - t0) / dur);
        k = 1 - Math.pow(1 - k, 3);
        state.viewStart = s0 + (a - s0) * k;
        state.viewEnd = s1 + (b - s1) * k;
        renderChart();
        if (k < 1) anim = requestAnimationFrame(step);
        else {
            anim = null;
            saveViewToHash();
        }
    })(t0);
}

/** Zoom by factor `f` (below 1 zooms in) keeping the time under canvas x fixed. */
export function zoomAround(x: number, f: number) {
    const m = xToTime(x);
    const a = m - (m - state.viewStart) * f;
    const b = m + (state.viewEnd - m) * f;
    setViewWindow(a, b, false);
}

/** Store the window in the URL as `#from=YYYY-MM-DD&to=YYYY-MM-DD`, or clear it for the full range, so views can be shared. */
export function saveViewToHash() {
    try {
        const full =
            Math.abs(state.viewStart - FULL_START) < DAY &&
            Math.abs(state.viewEnd - FULL_END) < DAY;
        history.replaceState(
            null,
            '',
            full
                ? location.pathname + location.search
                : '#from=' +
                      new Date(state.viewStart).toISOString().slice(0, 10) +
                      '&to=' +
                      new Date(state.viewEnd).toISOString().slice(0, 10),
        );
    } catch {}
}

/** Load the window from the URL hash, if present and valid. */
export function loadViewFromHash() {
    const m = /from=(\d{4}-\d\d-\d\d)&to=(\d{4}-\d\d-\d\d)/.exec(location.hash);
    if (m) {
        const a = parseUtcDate(m[1]);
        const b = parseUtcDate(m[2]);
        if (b > a) {
            const c = clampWindow(a, b);
            state.viewStart = c[0];
            state.viewEnd = c[1];
        }
    }
}
