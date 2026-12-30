/** Looks up the page elements the chart uses. Runs when the bundle loads, after the HTML is parsed. */

/** `document.getElementById` that throws if the element is missing, so callers get a non-null type. */
export function getElement<T extends HTMLElement = HTMLElement>(id: string): T {
    const e = document.getElementById(id);
    if (!e) throw new Error('Missing element #' + id);
    return e as T;
}

export const canvas = getElement<HTMLCanvasElement>('c');

export const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

export const tooltip = getElement('tip');

export const detail = getElement('detail');

export const summary = getElement('summary');

// Legend chips: one per series plus Studio. Clicking hides or shows the lane and unpins any hidden item.
export const toggles = getElement('toggles');
