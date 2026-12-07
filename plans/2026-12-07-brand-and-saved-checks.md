# Own brand, then saved checks

Goal: give the app its own look (so it no longer matches the gap-map demo), then let a visitor save
a check and share it by link. Not now: accounts, editing a saved check, the AI second opinion (#7).

## v1.2: brand (branch `brand-identity`)

1. Palette and type: dusk indigo as the one accent, a teal "real opening" colour for low risk and
   green flags, amber and coral for medium and high; Bricolage Grotesque (OFL) for headings.
   Done when: the check passes and both themes keep AA contrast (axe in e2e).
2. Logo: the "posting ghost" (a job posting with a folded corner and a wavy hem), the generated art
   itself with its background cut out (a hand-drawn SVG version was tried and dropped: the original
   looked better); header mark, favicon, apple-touch icon, theme colour. One of a family of four
   mascots across the pinned demos.
   Done when: the header, the tab icon and the home-screen icon all show it.
3. Artwork from the subject: a backdrop of posting cards that fade into dots behind the hero, a
   three-step band picture (a posting, a half ghost, a dotted outline) beside the score, and a
   generated illustration in the empty result panel. Done when: light and dark screenshots look right.
4. Footer like the other demos (source code, MIT, nothing saved), new link-preview card, README
   screenshots. Done when: the e2e suite passes and the card is 1280×640 with no metadata.

## v1.3: saved checks (#3, #4) (branch `saved-checks`)

Decisions: the server scores the posting again itself (a saved link can't carry a made-up score);
it stores the result (score, band, flags with their reasons, the company if given, the date), never
the posting text; ids are random (12 characters, not guessable or in order); checks expire after 90
days; free tier only: D1, plus Cloudflare's rate-limit binding (5 saves a minute per visitor) and a
cap of 1,000 saves a day across everyone, so the database can't be filled.

5. D1 table + migration, the data functions (insert, read unless expired, delete expired, count
   today), the id and stored-result schemas. Done when: data tests on a real local D1 pass,
   including "the posting text is not stored" and "an expired check is not found".
6. Server functions `saveCheck` (rate limit, daily cap, re-score, store) and `getCheck`; guards as
   plain tested functions. Done when: unit tests pass.
7. "Save and share" under the result (off while the result is out of date) with the link and a copy
   button; `/c/<id>` page (no-index) that shows the saved result and its date; unknown or expired
   ids show the 404 page; the copy "nothing leaves your browser" says "unless you save a check".
   Done when: e2e saves a sample, opens the link in a fresh page and sees the same score; axe passes.
8. Remote D1 created and migrated, deploy, live check; docs (decision, roadmap, README).

## Later

- "This flag was wrong" button (#6); AI second opinion (#7).
