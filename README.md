# dmb-timeline

An interactive canvas timeline of Dave Matthews Band studio albums, official live releases and lineup events, 1991–2026. It is a static site: one HTML page, one stylesheet, one script.

- Zoom by pinching or with ⌘/Ctrl + scroll wheel, pan by dragging, hover or click for details.
- Filter by series, search by venue/city/volume, filter by US state and country.
- Light and dark themes (follows the system setting, remembers your choice).
- Each release links to its DMBAlmanac release page and that year's show list.

## Quick start

Needs Node 18 or newer.

```sh
npm install
npm run dev      # unminified build + source maps, rebuilds on change, serves http://localhost:8080
npm run build    # production build into dist/ (minified JS, Sass compiled to minified CSS)
npm run typecheck # TypeScript check only (the build also runs it)
npm run validate # check data/timeline.json without building
```

`dist/` is ignored by git. To publish, copy its contents to any static host. It also opens straight from disk (`dist/index.html`).

## Deploying

Pushes to `main` build and publish the site to GitHub Pages through `.github/workflows/pages.yml`. In the repository, set Settings → Pages → Source to "GitHub Actions" once. The site is served from `https://jrrucker.github.io/dmb-timeline/`.

## Layout

```
data/timeline.json      all content: releases, albums, lineup, events
src/index.html          page skeleton (links styles.css and app.js, the compiled names)
src/styles.scss         Sass styles, including the light/dark colour variables
src/app.ts              entry point; lists the modules and starts the app
src/modules/*.ts        modules: data, state, layout, render, details, view,
                        interaction, controls, theme (see the header of app.ts)
scripts/build.mjs       esbuild build + dev server
scripts/validate-data.mjs  schema checks, run on every build
dist/                   build output (generated)
```

The build bundles `data/timeline.json` into `dist/app.min.js`, so the page needs no network or `fetch`.

## Editing the data

`data/timeline.json` has five top-level keys. Dates are `YYYY-MM-DD`. The build fails with a list of problems if something is malformed.

| Key | Fields |
|---|---|
| `live` | `series` (`DMBLive`, `Live Trax`, `Other`, `Warehouse`), `date` (the show date), `title`, `venue`, `st` (US state code), `co` (country), optional `rel` (DMBAlmanac release id), optional `act` (`dave-tim` or `dave`; omit for the full band) |
| `studio` | `title`, `date` (release date), `type` (`LP` or `EP`), optional `rel`, optional `act` |
| `members` | `name`, `start`, `end` (`null` = still in the band), `note`, optional `hatch` |
| `events` | `name`, `date`, `tone` (`good` purple, `loss` red, `info` teal), optional `note` |
| `states` | state code to name, used for the state filter labels |

Add a release by appending an object to `live`. Release pages are `https://dmbalmanac.com/ReleaseView.aspx?release=<rel>`. Only US states go in `st`; Canadian provinces stay in the venue text and `co` is `Canada`.

## Notes

- Live releases are plotted at the recorded show date, not the release date.
- Show and volume dates follow DMBAlmanac where they differed from the original library tags (DMBLive Vol. 27, Live Trax Vol. 43).
- `Europe 2009, Academy, Brixton, London` has no `rel` yet because no matching release was identified.
- dmbalmanac.com's `robots.txt` disallows automated crawling, so ids were collected from a page saved by hand. Please do not script requests to the site.
