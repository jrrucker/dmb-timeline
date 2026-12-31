/** The text outputs: summary line, tooltip and pinned detail panel. */
import { ACT_LABEL, ALMANAC, DAY, FULL_END, LABEL, SERIES } from './constants';
import { live, studio } from './data';
import { detail, summary, tooltip } from './dom';
import { formatStateLabel, matchesFilters, matchesLocation } from './filters';
import { escapeHtml, formatDate } from './format';
import { state } from './state';
import type { Item } from './types';

/** Rewrite the 'In view: ...' line: counts per series inside the window, studio count, active filters and search matches. */
export function updateSummaryText() {
    const c: Record<string, number> = {};
    let n = 0;
    SERIES.forEach(function (s) {
        c[s] = 0;
    });
    live.forEach(function (i) {
        if (
            !state.hiddenLanes[i.series] &&
            i.ms >= state.viewStart &&
            i.ms <= state.viewEnd &&
            matchesLocation(i)
        ) {
            c[i.series]++;
            n++;
        }
    });
    const sc = studio.filter(function (s) {
        return s.ms >= state.viewStart && s.ms <= state.viewEnd;
    }).length;
    const parts = SERIES.filter(function (s) {
        return !state.hiddenLanes[s];
    }).map(function (s) {
        return LABEL[s] + ' ' + c[s];
    });
    const mqs = state.searchQuery
        ? ' · ' +
          live.filter(function (i) {
              return !state.hiddenLanes[i.series] && matchesFilters(i);
          }).length +
          ' live matches for "' +
          escapeHtml(state.searchQuery) +
          '"'
        : '';
    const fl = [];
    if (state.stateFilter) fl.push(formatStateLabel(state.stateFilter));
    if (state.countryFilter) fl.push(state.countryFilter);
    const ft = fl.length ? ' · filtered to <b>' + escapeHtml(fl.join(' + ')) + '</b>' : '';
    summary.innerHTML =
        'In view: <b>' +
        formatDate(state.viewStart) +
        '</b> to <b>' +
        formatDate(Math.min(state.viewEnd, FULL_END - DAY)) +
        '</b> · ' +
        n +
        (n === 1 ? ' live release (' : ' live releases (') +
        parts.join(', ') +
        ') · ' +
        sc +
        ' studio albums' +
        ft +
        mqs;
}

/** DMBAlmanac links for an item: its release page (if it has a release id) and, for live items, that year's shows. */
function getAlmanacLinks(it: Item) {
    const l: { text: string; href: string }[] = [];
    if ((it.kind === 'live' || it.kind === 'studio') && it.rel)
        l.push({
            text: 'Release page on DMBAlmanac',
            href: ALMANAC + 'ReleaseView.aspx?release=' + Number(it.rel),
        });
    if (it.kind === 'live')
        l.push({
            text: 'All ' + it.date.slice(0, 4) + ' shows on DMBAlmanac',
            href: ALMANAC + 'TourShow.aspx?where=' + Number(it.date.slice(0, 4)),
        });
    return l;
}

/** Heading and detail lines for an item, shared by the tooltip and the pinned detail panel. */
function describeItem(it: Item): { head: string; lines: string[] } {
    if (it.kind === 'live') {
        const title =
            it.series === 'DMBLive'
                ? 'DMBLive: ' + it.title.replace('Vol.', 'Volume')
                : it.series === 'Live Trax'
                  ? 'Live Trax ' + it.title
                  : it.series === 'Warehouse'
                    ? 'The Warehouse'
                    : it.title;
        return {
            head: title,
            lines: [formatDate(it.ms) + ' (show date)', it.venue, LABEL[it.series]].concat(
                it.act === 'band' ? [] : [ACT_LABEL[it.act]],
            ),
        };
    }
    if (it.kind === 'studio')
        return {
            head: it.title,
            lines: [
                formatDate(it.ms) + ' (release date)',
                it.type === 'EP' ? 'EP' : 'Studio album',
            ].concat(it.act === 'band' ? [] : [ACT_LABEL[it.act]]),
        };
    if (it.kind === 'member') return { head: it.name, lines: [it.note] };
    return { head: it.name, lines: [formatDate(it.ms)].concat(it.note ? [it.note] : []) };
}

/** Show the tooltip near the cursor, flipping to the other side when it would leave the window. */
export function showTooltip(it: Item, cx: number, cy: number) {
    const d = describeItem(it);
    tooltip.innerHTML =
        '<b>' +
        escapeHtml(d.head) +
        '</b>' +
        d.lines
            .map(function (x) {
                return '<div class="m">' + escapeHtml(x) + '</div>';
            })
            .join('') +
        (getAlmanacLinks(it).length
            ? '<div class="m" style="margin-top:3px">Click to pin and open DMBAlmanac links</div>'
            : '');
    tooltip.style.opacity = '1';
    const w = tooltip.offsetWidth;
    const h = tooltip.offsetHeight;
    let x = cx + 16;
    let y = cy + 16;
    if (x + w > window.innerWidth - 8) x = cx - w - 16;
    if (y + h > window.innerHeight - 8) y = cy - h - 16;
    tooltip.style.left = Math.max(8, x) + 'px';
    tooltip.style.top = Math.max(8, y) + 'px';
}

/** Fill the detail panel for the pinned item, or the hint text when nothing is pinned. */
export function showDetail(it: Item | null) {
    if (!it) {
        detail.innerHTML =
            '<span class="hint">Click a dot, album, bar or line to pin its details here.</span>';
        return;
    }
    const d = describeItem(it);
    const ls = getAlmanacLinks(it);
    detail.innerHTML =
        '<b>' +
        escapeHtml(d.head) +
        '</b><br>' +
        d.lines.map(escapeHtml).join('<br>') +
        (ls.length
            ? '<div class="links">' +
              ls
                  .map(function (x) {
                      return (
                          '<a href="' +
                          x.href +
                          '" target="_blank" rel="noopener noreferrer">' +
                          escapeHtml(x.text) +
                          ' ↗</a>'
                      );
                  })
                  .join('') +
              '</div>'
            : '');
}
