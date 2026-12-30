/** Date parsing, date formatting and HTML escaping. */

/** Parse 'YYYY-MM-DD' to UTC milliseconds. Avoids `new Date(str)` so the result never depends on the local time zone. */
export function parseUtcDate(s: string) {
    return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
}

/** Format as e.g. 'Jun 5, 1998' (UTC). */
export function formatDate(ms: number) {
    return new Date(ms).toLocaleDateString('en-US', {
        timeZone: 'UTC',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

/** Format as e.g. 'Jun 1998' (UTC). */
export function formatMonthYear(ms: number) {
    return new Date(ms).toLocaleDateString('en-US', {
        timeZone: 'UTC',
        year: 'numeric',
        month: 'short',
    });
}

/** Escape text for use in `innerHTML`. Data strings go through this before they reach the DOM. */
export function escapeHtml(s: string) {
    const m: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
    return String(s).replace(/[&<>"]/g, function (c) {
        return m[c];
    });
}
