# FirstAidKit — First Aid, When Seconds Count

A calm first-aid companion for Indian homes. No account, no backend — everything
is saved only in your browser (localStorage).

**Live:** https://abhiramunni.github.io/firstaidkit/

## What it does

- **Triage board** — tap what's happening (heavy bleeding, burns, choking,
  fracture/sprain, fainting, bites & stings, nosebleed, CPR) and follow short
  steps in order, one at a time, with plain-language "do NOT" warnings.
- **Burn cooling timer** — a 10-minute countdown for the most common home burn.
- **CPR beat trainer** — flashes at 110 compressions a minute so your pace stays right.
- **Kit shelf** — 14 items every home kit should hold, with expiry dates and a
  readiness ring (seeded at 9 of 14 stocked — 64%).
- **Incident log** — what happened, when, and what you did; seeded with one
  sample entry.
- **Myth quiz** — 6 true/false first-aid myths, best score saved.
- **Guides** — 6 short plain-language reads (recovery position, 108 vs 112,
  kit contents, expiry dates, kids, after the emergency).
- **Helplines** — tap to call 112, 108, 102, 1098, 181 and the AIIMS poison centre.
- **Emergency strip** — 112 / 108 always one tap away at the top of the page.

Steps follow widely used first-aid guidance (Indian Red Cross / St John
Ambulance style). The app is not a substitute for medical care — when in doubt,
call 108 or 112.

## Files

- `index.html` — the whole app, one self-contained file (photos embedded as
  base64 in the local copy; the published copy references the two `.webp` files
  at the repo root).
- `firstaidkit-hero.webp`, `firstaidkit-flatlay.webp` — AI-generated warm
  editorial photos.
- `qa-test.js` — headless jsdom QA (see below).
- `LICENSE` (MIT), `MANIFEST.txt`, `favicon.svg`, `.nojekyll`.

## QA

`node qa-test.js` — jsdom assertions, zero uncaught JS errors. `node --check`
on the extracted script. See `qa-test.js` header for hand-verified ground truth.

## Built

Single-file HTML + CSS + JS, localStorage only. Warm editorial palette
(ivory paper, espresso ink, bronze, terracotta). Cinematic intro with
tap-to-skip (quick version on return visits), Ken Burns hero photo.
