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

## v1.3: saved checks (#3, #4)

5. D1 table + migration for a saved check under a random public id (no posting text stored unless
   the visitor says so). Data tests on a real local D1.
6. "Save and share" button, `/c/<id>` page that rebuilds the result, 404 for unknown ids, rate limit.
   e2e: save, open the link in a fresh page, see the same score.

## Later

- "This flag was wrong" button (#6); AI second opinion (#7).
