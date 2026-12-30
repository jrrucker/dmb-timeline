/** Page controls: legend chips, date presets, zoom buttons, location filters and search. */
import { FULL_END, FULL_START, LABEL, SERIES } from './constants';
import { live, studio } from './data';
import { showDetail } from './details';
import { getElement, toggles } from './dom';
import { formatStateLabel } from './filters';
import { layoutChart } from './layout';
import { renderChart } from './render';
import { state } from './state';
import type { Series } from './types';
import { loadViewFromHash, setViewWindow } from './view';

/** Attach the legend chips, presets, zoom buttons, filters, search and window listeners. */
export function initControls() {
    (SERIES as string[]).concat(['Studio']).forEach(function (s) {
        const b = document.createElement('button');
        b.className = 'chip';
        b.setAttribute('aria-pressed', 'true');
        const n =
            s === 'Studio'
                ? studio.length
                : live.filter(function (i) {
                      return i.series === s;
                  }).length;
        b.innerHTML =
            '<i data-key="' +
            s +
            '" class="' +
            (s === 'Studio' ? 'dia' : '') +
            '" style="background:' +
            (s === 'Studio' ? state.palette.studio : state.palette.col[s as Series]) +
            '"></i>' +
            (s === 'Studio' ? 'Studio albums' : LABEL[s as Series]) +
            ' (' +
            n +
            ')';
        b.addEventListener('click', function () {
            state.hiddenLanes[s] = !state.hiddenLanes[s];
            b.setAttribute('aria-pressed', state.hiddenLanes[s] ? 'false' : 'true');
            if (
                state.pinnedItem &&
                ((state.pinnedItem.kind === 'live' && state.pinnedItem.series === s) ||
                    (s === 'Studio' && state.pinnedItem.kind === 'studio'))
            ) {
                state.pinnedItem = null;
                showDetail(null);
            }
            layoutChart();
            renderChart();
        });
        toggles.appendChild(b);
    });

    // The Lineup chip is separate because it has no series colour.
    const lb = document.createElement('button');

    lb.className = 'chip';

    lb.setAttribute('aria-pressed', 'true');

    lb.innerHTML =
        '<i data-key="Lineup" style="background:' +
        state.palette.bar +
        ';border-radius:2px"></i>Lineup';

    lb.addEventListener('click', function () {
        state.hiddenLanes.Lineup = !state.hiddenLanes.Lineup;
        lb.setAttribute('aria-pressed', state.hiddenLanes.Lineup ? 'false' : 'true');
        layoutChart();
        renderChart();
    });

    toggles.appendChild(lb);

    // Date-range presets.
    const ps = getElement('presets');

    (
        [
            ['All', FULL_START, FULL_END],
            ['1990s', Date.UTC(1991, 0, 1), Date.UTC(2000, 0, 1)],
            ['2000s', Date.UTC(2000, 0, 1), Date.UTC(2010, 0, 1)],
            ['2010s', Date.UTC(2010, 0, 1), Date.UTC(2020, 0, 1)],
            ['2020s', Date.UTC(2020, 0, 1), FULL_END],
        ] as [string, number, number][]
    ).forEach(function (p) {
        const b = document.createElement('button');
        b.className = 'btn';
        b.textContent = p[0];
        b.style.marginRight = '6px';
        b.addEventListener('click', function () {
            setViewWindow(p[1], p[2], true);
        });
        ps.appendChild(b);
    });

    // Zoom buttons keep the window centre fixed.
    getElement('zin').addEventListener('click', function () {
        const m = (state.viewStart + state.viewEnd) / 2;
        const s = ((state.viewEnd - state.viewStart) / 2) * 0.5;
        setViewWindow(m - s, m + s, true);
    });

    getElement('zout').addEventListener('click', function () {
        const m = (state.viewStart + state.viewEnd) / 2;
        const s = ((state.viewEnd - state.viewStart) / 2) * 2;
        setViewWindow(m - s, m + s, true);
    });

    // State and country dropdowns: options are built from the data, with release counts, and sorted
    // (states by full name, countries by count).
    (function () {
        const st: Record<string, number> = {};
        const co: Record<string, number> = {};
        live.forEach(function (i) {
            if (i.st) st[i.st] = (st[i.st] || 0) + 1;
            if (i.co) co[i.co] = (co[i.co] || 0) + 1;
        });
        const fs = getElement<HTMLSelectElement>('fstate');
        const fc = getElement<HTMLSelectElement>('fcountry');
        Object.keys(st)
            .sort(function (a, b) {
                return formatStateLabel(a).localeCompare(formatStateLabel(b));
            })
            .forEach(function (k) {
                const o = document.createElement('option');
                o.value = k;
                o.textContent = formatStateLabel(k) + ' · ' + st[k];
                fs.appendChild(o);
            });
        Object.keys(co)
            .sort(function (a, b) {
                return co[b] - co[a] || a.localeCompare(b);
            })
            .forEach(function (k) {
                const o = document.createElement('option');
                o.value = k;
                o.textContent = k + ' · ' + co[k];
                fc.appendChild(o);
            });
        function syncFilterHighlight() {
            fs.classList.toggle('on', !!state.stateFilter);
            fc.classList.toggle('on', !!state.countryFilter);
        }
        fs.addEventListener('change', function () {
            state.stateFilter = fs.value;
            syncFilterHighlight();
            renderChart();
        });
        fc.addEventListener('change', function () {
            state.countryFilter = fc.value;
            syncFilterHighlight();
            renderChart();
        });
    })();

    // Search box.
    getElement<HTMLInputElement>('q').addEventListener('input', function (e) {
        state.searchQuery = (e.target as HTMLInputElement).value.trim().toLowerCase();
        renderChart();
    });

    // Relayout on resize and re-read the window when the hash changes (back/forward).
    window.addEventListener('resize', function () {
        layoutChart();
        renderChart();
    });

    window.addEventListener('hashchange', function () {
        loadViewFromHash();
        renderChart();
    });
}
