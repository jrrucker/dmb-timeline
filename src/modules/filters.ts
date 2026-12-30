/** Search and location filtering, plus state name formatting. */
import { DATA } from './data';
import { state } from './state';
import type { Item } from './types';

/** True when a state or country filter is set. */
export function hasLocationFilter() {
    return !!(state.stateFilter || state.countryFilter);
}

/** Location filter. Only live releases are filtered; other kinds always pass. */
export function matchesLocation(it: Item) {
    return (
        it.kind !== 'live' ||
        ((!state.stateFilter || it.st === state.stateFilter) &&
            (!state.countryFilter || it.co === state.countryFilter))
    );
}

/** Search text and location filter combined. */
export function matchesFilters(it: Item) {
    return (!state.searchQuery || it.search.indexOf(state.searchQuery) >= 0) && matchesLocation(it);
}

/** 'Virginia (VA)' for a known code, otherwise the code unchanged. */
export function formatStateLabel(code: string) {
    return DATA.states[code] ? DATA.states[code] + ' (' + code + ')' : code;
}
