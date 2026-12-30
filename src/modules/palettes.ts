/** Canvas colour palettes for the light and dark themes. */
import type { Palette, ThemeName } from './types';

/**
 * Canvas palettes. `col` holds the per-series dot colours. `loss`, `good` and
 * `info` colour events by tone.
 */
export const THEMES: Record<ThemeName, Palette> = {
    light: {
        bg: '#ffffff',
        lane: '#f7f7f7',
        laneLabel: '#222',
        laneSub: '#666',
        gridMajor: '#d4d4d4',
        gridMinor: '#ececec',
        axis: '#555',
        bar: '#555',
        barIn: '#fff',
        barOut: '#333',
        hatchBg: '#f0f0f0',
        hatchLine: '#8c8c8c',
        studio: '#D55E00',
        studioTitle: '#7a2f00',
        studioDate: '#555',
        dotRing: '#fff',
        hover: '#111',
        evBack: '#fff',
        loss: '#b00020',
        good: '#5b3fa3',
        info: '#00796b',
        col: {
            DMBLive: '#0072B2',
            'Live Trax': '#E69F00',
            Other: '#009E73',
            Warehouse: '#CC79A7',
        },
    },
    dark: {
        bg: '#14161a',
        lane: '#1d2025',
        laneLabel: '#e8eaed',
        laneSub: '#9aa0a6',
        gridMajor: '#3a3f46',
        gridMinor: '#2a2e34',
        axis: '#aab0b6',
        bar: '#5d6670',
        barIn: '#fff',
        barOut: '#d0d4d8',
        hatchBg: '#2a2e34',
        hatchLine: '#6b727a',
        studio: '#ff8a3d',
        studioTitle: '#ffb27a',
        studioDate: '#aab0b6',
        dotRing: '#14161a',
        hover: '#fff',
        evBack: '#14161a',
        loss: '#ff6b81',
        good: '#a995ff',
        info: '#4dd0c0',
        col: {
            DMBLive: '#56B4E9',
            'Live Trax': '#F0B429',
            Other: '#2fc79a',
            Warehouse: '#e08fc0',
        },
    },
};
