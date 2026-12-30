/**
 * DMB timeline: an interactive canvas chart of studio albums, live releases,
 * lineup changes and band events, 1991 to 2026. This is the entry point.
 *
 * Modules (all in src/modules/):
 *   types, constants, palettes  static definitions
 *   data, format                load data/timeline.json into typed items; date and HTML helpers
 *   state                       the shared mutable state object
 *   dom                         page element lookups
 *   layout                      time to pixel conversion, row packing, lane sizes, axis ticks
 *   render, hatch               canvas drawing
 *   filters                     search and location filtering
 *   details                     summary line, tooltip, pinned detail panel
 *   view                        the visible time window, zoom, URL hash
 *   interaction                 pointer and wheel input
 *   controls, theme             page controls and theme switching
 *
 * Flow: input handlers or controls change `state` and call `renderChart()`.
 * `layoutChart()` runs first on resize, theme change and lane toggles. Time is
 * held as UTC milliseconds; the visible window is [state.viewStart, state.viewEnd].
 */
import { initControls } from './modules/controls';
import { getElement } from './modules/dom';
import { initPointerEvents } from './modules/interaction';
import { layoutChart } from './modules/layout';
import { renderChart } from './modules/render';
import { initTheme } from './modules/theme';
import { loadViewFromHash } from './modules/view';

/** Show uncaught errors in the page's #err box, since the minified bundle is hard to debug from the console. */
window.onerror = function (m, _s, l) {
    const e = getElement('err');
    e.style.display = 'block';
    e.textContent = 'Error: ' + m + ' (line ' + l + ')';
};

/** Start-up order matters: controls and handlers first, then read the URL, then size and draw. */
initPointerEvents();
initControls();
initTheme();
loadViewFromHash();
layoutChart();
renderChart();
