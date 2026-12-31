// Sanity checks for data/timeline.json. Used by the build and runnable on its own (`npm run validate`).
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERIES = ['DMBLive', 'Live Trax', 'Other', 'Warehouse'];
const TONES = ['good', 'loss', 'info'];
const ACTS = ['dave-tim', 'dave'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function validDate(s) {
  if (typeof s !== 'string' || !DATE.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
const str = (v) => typeof v === 'string' && v.trim().length > 0;
const int = (v) => Number.isInteger(v) && v > 0;

export function validate(data) {
  const errors = [];
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  if (!data || typeof data !== 'object') return ['data: not an object'];
  for (const k of ['states', 'live', 'studio', 'members', 'events']) if (!(k in data)) err('data', `missing "${k}"`);
  if (errors.length) return errors;

  const seen = new Set();
  data.live.forEach((r, i) => {
    const w = `live[${i}] ${r && r.title ? `(${r.series} ${r.title} ${r.date})` : ''}`;
    if (!SERIES.includes(r.series)) err(w, `series must be one of ${SERIES.join(', ')}`);
    if (!validDate(r.date)) err(w, `bad date "${r.date}" (use YYYY-MM-DD)`);
    if (!str(r.title)) err(w, 'title is required');
    if (!str(r.venue)) err(w, 'venue is required');
    if ('rel' in r && !int(r.rel)) err(w, 'rel must be a positive integer (DMBAlmanac release id)');
    if (r.st && r.co === 'USA' && !(r.st in data.states)) err(w, `unknown US state code "${r.st}"`);
    if (r.st && r.co !== 'USA') err(w, `"st" is only used for US states (got "${r.st}" with country "${r.co}")`);
    if (!str(r.co)) err(w, 'co (country) is required');
    if ('act' in r && !ACTS.includes(r.act)) err(w, `act must be one of ${ACTS.join(', ')} (omit it for the full band)`);
    const key = `${r.series}|${r.title}|${r.date}`;
    if (seen.has(key)) err(w, 'duplicate series/title/date');
    seen.add(key);
  });
  data.studio.forEach((r, i) => {
    const w = `studio[${i}] ${r.title || ''}`;
    if (!str(r.title)) err(w, 'title is required');
    if (!validDate(r.date)) err(w, `bad date "${r.date}"`);
    if (!['LP', 'EP'].includes(r.type)) err(w, 'type must be LP or EP');
    if ('rel' in r && !int(r.rel)) err(w, 'rel must be a positive integer');
    if ('act' in r && !ACTS.includes(r.act)) err(w, `act must be one of ${ACTS.join(', ')} (omit it for the full band)`);
  });
  data.members.forEach((m, i) => {
    const w = `members[${i}] ${m.name || ''}`;
    if (!str(m.name)) err(w, 'name is required');
    if (!validDate(m.start)) err(w, `bad start "${m.start}"`);
    if (m.end !== null && !validDate(m.end)) err(w, `end must be null or a date (got "${m.end}")`);
    if (m.end && m.end < m.start) err(w, 'end is before start');
  });
  data.events.forEach((e, i) => {
    const w = `events[${i}] ${e.name || ''}`;
    if (!str(e.name)) err(w, 'name is required');
    if (!validDate(e.date)) err(w, `bad date "${e.date}"`);
    if (!TONES.includes(e.tone)) err(w, `tone must be one of ${TONES.join(', ')}`);
  });
  return errors;
}

export async function loadData(root) {
  return JSON.parse(await readFile(path.join(root, 'data', 'timeline.json'), 'utf8'));
}

// Run directly: `node scripts/validate-data.mjs`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  try {
    const data = await loadData(root);
    const errors = validate(data);
    if (errors.length) {
      console.error(`data/timeline.json has ${errors.length} problem(s):\n  ` + errors.join('\n  '));
      process.exit(1);
    }
    console.log(`data/timeline.json OK: ${data.live.length} live releases, ${data.studio.length} studio albums, ${data.members.length} members, ${data.events.length} events`);
  } catch (e) {
    console.error('Could not read data/timeline.json:', e.message);
    process.exit(1);
  }
}
