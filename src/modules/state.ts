/** The chart's shared mutable state. Modules read and write it as `state.<field>`. */
import { FULL_END, FULL_START } from './constants';
import { THEMES } from './palettes';
import type { Hit, Item, Lane, Palette, ThemeName } from './types';

interface ChartState {
    /** Visible time window in UTC ms. Kept inside the full range by `clampWindow`. */
    viewStart: number;
    viewEnd: number;

    /** Lane keys the user has hidden with the legend chips. */
    hiddenLanes: Record<string, boolean>;
    /** Search text, lowercase. */
    searchQuery: string;
    /** Selected US state code and country, or '' for all. */
    stateFilter: string;
    countryFilter: string;
    /** Item under the cursor, and the item pinned by a click. */
    hoveredItem: Item | null;
    pinnedItem: Item | null;

    /** Active theme and its canvas palette. index.html sets `data-theme` before the bundle runs. */
    theme: ThemeName;
    palette: Palette;
    /** Striped fill for hatched lineup bars. Rebuilt on resize and theme change. */
    hatchPattern: CanvasPattern | null;

    /** Set by `layoutChart`: canvas size in CSS pixels, device pixel ratio, left margin (room for
     *  lane labels, narrower on small screens) and plot width. */
    width: number;
    height: number;
    pixelRatio: number;
    leftMargin: number;
    rightMargin: number;
    plotWidth: number;
    /** True below `COMPACT_WIDTH`: lane labels go above lanes instead of in the left margin. */
    compact: boolean;
    /** Rows needed for event labels below the lanes, measured at the fully zoomed-out view. */
    eventRows: number;
    /** Lane positions, and each lane's height (measured at the fully zoomed-out view). */
    lanes: Lane[];
    laneHeights: Record<string, number>;
    /** Clickable regions, rebuilt on every `renderChart`. */
    hits: Hit[];
}

const initialTheme: ThemeName =
    document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

export const state: ChartState = {
    viewStart: FULL_START,
    viewEnd: FULL_END,
    hiddenLanes: {},
    searchQuery: '',
    stateFilter: '',
    countryFilter: '',
    hoveredItem: null,
    pinnedItem: null,
    theme: initialTheme,
    palette: THEMES[initialTheme],
    hatchPattern: null,
    width: 0,
    height: 0,
    pixelRatio: 1,
    leftMargin: 150,
    rightMargin: 28,
    plotWidth: 0,
    compact: false,
    eventRows: 1,
    lanes: [],
    laneHeights: {},
    hits: [],
};
