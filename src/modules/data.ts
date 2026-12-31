/** Loads data/timeline.json and turns each row into a typed item with UTC millisecond dates. */
import rawData from '../../data/timeline.json';
import { ACT_LABEL } from './constants';
import { parseUtcDate } from './format';
import type { EventItem, LiveItem, MemberItem, StudioItem, TimelineData } from './types';

// The cast is safe because `npm run build` validates the JSON before bundling.
export const DATA = rawData as unknown as TimelineData;

// Live releases and events are sorted by date. Studio albums and members keep file order.
export const live: LiveItem[] = DATA.live
    .map(function (r) {
        const it: LiveItem = {
            kind: 'live',
            series: r.series,
            ms: parseUtcDate(r.date),
            date: r.date,
            title: r.title,
            venue: r.venue,
            note: r.note || '',
            rel: r.rel || null,
            st: r.st || '',
            co: r.co || '',
            act: r.act || 'band',
            // Includes the performer, so searching "tim" or "solo" finds those releases.
            search: [r.title, r.venue, r.date, r.series, r.act ? ACT_LABEL[r.act] : '']
                .join(' ')
                .toLowerCase(),
        };
        return it;
    })
    .sort(function (a, b) {
        return a.ms - b.ms;
    });

export const studio: StudioItem[] = DATA.studio.map(function (r) {
    return {
        kind: 'studio' as const,
        ms: parseUtcDate(r.date),
        date: r.date,
        title: r.title,
        type: r.type,
        rel: r.rel || null,
        act: r.act || 'band',
        search: (r.title + ' studio ' + (r.act ? ACT_LABEL[r.act] : '')).toLowerCase(),
    };
});

export const members: MemberItem[] = DATA.members.map(function (m) {
    return {
        kind: 'member' as const,
        name: m.name,
        s: parseUtcDate(m.start),
        e: m.end ? parseUtcDate(m.end) : null,
        note: m.note,
        hatch: !!m.hatch,
        search: m.name.toLowerCase(),
    };
});

export const events: EventItem[] = DATA.events
    .map(function (e) {
        return {
            kind: 'event' as const,
            name: e.name,
            ms: parseUtcDate(e.date),
            date: e.date,
            tone: e.tone,
            note: e.note || '',
            search: e.name.toLowerCase(),
        };
    })
    .sort(function (a, b) {
        return a.ms - b.ms;
    });
