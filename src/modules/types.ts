/** Shared type definitions: the timeline data shape, parsed items, hit targets and layout records. */

/** The four live-release series, in the order they are drawn. */
export type Series = 'DMBLive' | 'Live Trax' | 'Other' | 'Warehouse';

/** Name of a colour palette in `THEMES`. Mirrors the `data-theme` attribute on <html>. */
export type ThemeName = 'light' | 'dark';

/** Canvas colours for one theme. CSS colours live in styles.scss; the canvas can't read them. */
export interface Palette {
    bg: string;
    lane: string;
    laneLabel: string;
    laneSub: string;
    gridMajor: string;
    gridMinor: string;
    axis: string;
    bar: string;
    barIn: string;
    barOut: string;
    hatchBg: string;
    hatchLine: string;
    studio: string;
    studioTitle: string;
    studioDate: string;
    dotRing: string;
    hover: string;
    evBack: string;
    loss: string;
    good: string;
    info: string;
    col: Record<Series, string>;
}

/**
 * Who performed a live release. Omitted in the JSON for the full band. Tagged from the
 * performer named in each release's DMBAlmanac title.
 */
export type Act = 'band' | 'dave-tim' | 'dave';

/** Event colour category: `good` (purple), `info` (teal), `loss` (red). */
export type Tone = 'good' | 'loss' | 'info';

/** Shape of data/timeline.json. scripts/validate-data.mjs enforces it at build time. */
export interface TimelineData {
    states: Record<string, string>;
    live: {
        series: Series;
        date: string;
        title: string;
        venue: string;
        st: string | null;
        co: string | null;
        rel?: number;
        act?: 'dave-tim' | 'dave';
        note?: string;
    }[];
    studio: {
        title: string;
        date: string;
        type: 'LP' | 'EP';
        rel?: number;
        act?: 'dave-tim' | 'dave';
    }[];
    members: { name: string; start: string; end: string | null; hatch?: boolean; note: string }[];
    events: { name: string; date: string; tone: Tone; note?: string }[];
}

// Items are the JSON rows after parsing: dates become UTC ms (`ms`, or `s`/`e`
// for a member's span) and `search` holds the lowercase text the search box matches.
/** A live release (DMBLive, Live Trax, Other, Warehouse). `st`/`co` are state and country, '' if unknown. */
export interface LiveItem {
    kind: 'live';
    series: Series;
    ms: number;
    date: string;
    title: string;
    venue: string;
    note: string;
    rel: number | null;
    st: string;
    co: string;
    act: Act;
    search: string;
}

/** A studio album or EP. `type` is 'LP' or 'EP'. */
export interface StudioItem {
    kind: 'studio';
    ms: number;
    date: string;
    title: string;
    type: string;
    rel: number | null;
    act: Act;
    search: string;
}

/** A band member's tenure. `e` is null while the member is still in the band. `hatch` draws a striped bar for a sporadic or approximate span. */
export interface MemberItem {
    kind: 'member';
    name: string;
    s: number;
    e: number | null;
    note: string;
    hatch: boolean;
    search: string;
}

/** A dated lineup or band event drawn as a dashed vertical line with a label below the lanes. */
export interface EventItem {
    kind: 'event';
    name: string;
    ms: number;
    date: string;
    tone: Tone;
    note: string;
    search: string;
}

/** Anything the user can hover or pin. Narrow on `kind`. */
export type Item = LiveItem | StudioItem | MemberItem | EventItem;

/**
 * A clickable region recorded during `renderChart()`. `t` is the shape: 'dot' and
 * 'dia' (diamond) are circles of radius `r` at (x, y); 'bar' and 'event' are
 * rectangles. `pri` breaks ties where shapes overlap (higher wins). Events
 * also carry `cx` so the nearest line wins among overlapping events.
 */
export type Hit =
    | {
          t: 'event';
          x1: number;
          x2: number;
          cx: number;
          y1: number;
          y2: number;
          it: EventItem;
          pri: number;
      }
    | { t: 'bar'; x1: number; x2: number; y1: number; y2: number; it: MemberItem; pri: number }
    | { t: 'dia'; x: number; y: number; r: number; it: StudioItem; pri: number }
    | { t: 'dot'; x: number; y: number; r: number; it: LiveItem; pri: number };

/** One horizontal band of the chart. `key` is 'Lineup', 'Studio' or a `Series`; `y` and `h` are in CSS pixels. */
export interface Lane {
    key: string;
    label: string;
    sub: string | null;
    y: number;
    h: number;
}

/** An x-axis tick. `major` ticks get a darker grid line; an empty `label` draws no text. */
export interface Tick {
    ms: number;
    label: string;
    major: boolean;
}

/** An event label placed by `layoutEventLabels`: line at `x`, label centred at `cx`, on `row`. */
export interface EventLabel {
    e: EventItem;
    x: number;
    cx: number;
    w: number;
    row: number;
}

/**
 * Result of `layoutStudioLabels`: how many text rows the studio lane needs and, for
 * each album, which row (`level`) and the x span its label covers (`a`..`b`).
 */

export interface StudioLevels {
    levels: number;
    items: { level: number; a: number; b: number }[];
}
