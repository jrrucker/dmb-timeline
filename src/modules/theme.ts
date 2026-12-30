/** Light and dark theme switching, including following the operating system setting. */
import { getElement, toggles } from './dom';
import { createHatchPattern } from './hatch';
import { THEMES } from './palettes';
import { renderChart } from './render';
import { state } from './state';
import type { Series, ThemeName } from './types';

// The initial theme comes from index.html. After that the button toggles it and
// the choice is saved to localStorage. The OS setting is followed only until
// the user has chosen.
const themeBtn = getElement('theme');

/** Switch palette, update the DOM and chip colours, rebuild the hatch pattern and repaint. `save` stores the choice. */
function applyTheme(name: ThemeName, save: boolean) {
    state.theme = name;
    state.palette = THEMES[name];
    document.documentElement.setAttribute('data-theme', name);
    toggles.querySelectorAll<HTMLElement>('i[data-key]').forEach(function (i) {
        const k = i.getAttribute('data-key') as string;
        i.style.background =
            k === 'Studio'
                ? state.palette.studio
                : k === 'Lineup'
                  ? state.palette.bar
                  : state.palette.col[k as Series];
    });
    themeBtn.textContent = name === 'dark' ? '☀ Light mode' : '☾ Dark mode';
    themeBtn.setAttribute('aria-pressed', name === 'dark' ? 'true' : 'false');
    state.hatchPattern = createHatchPattern();
    if (save) {
        try {
            localStorage.setItem('dmb-theme', name);
        } catch {}
    }
    renderChart();
}

/** Attach the theme button and system-theme listener, and set the button label for the starting theme. */
export function initTheme() {
    themeBtn.addEventListener('click', function () {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
    });

    try {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onSystemThemeChange = function (e: MediaQueryListEvent) {
            let saved: string | null = null;
            try {
                saved = localStorage.getItem('dmb-theme');
            } catch {}
            if (!saved) applyTheme(e.matches ? 'dark' : 'light', false);
        };
        if (mq.addEventListener) mq.addEventListener('change', onSystemThemeChange);
    } catch {}

    themeBtn.textContent = state.theme === 'dark' ? '☀ Light mode' : '☾ Dark mode';

    themeBtn.setAttribute('aria-pressed', state.theme === 'dark' ? 'true' : 'false');
}
