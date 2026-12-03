# Ghost job check (the core of the app)

Goal: paste a job posting (plus optional date posted, times reposted, company), get a 0–100
ghost-job risk score with a plain-English reason behind every red flag, saved at a shareable link.
Not now: AI scoring, fetching a posting from a URL, accounts, browser extension.

## Decisions

- Rules only: each rule is a small pure function in `src/lib/ghost-rules.ts` with a weight and a
  reason. Deterministic, free, tested, easy to explain.
- Score = sum of the weights of the flags that fired, capped at 100. Bands: 0–29 low,
  30–59 medium, 60+ high.
- Checks are stored in D1 and get a random public id (not the row number), so links can't be
  guessed by counting.

## Steps

1. [x] Rules engine: `src/lib/ghost-rules.ts` (zod input schema, ~10 rules, `scoreGhostRisk()`)
       with tests for each rule and for the score/band — done when: `bun run check` passes and each
       rule has a test that fires it and one that doesn't.
2. [ ] Storage: `migrations/0002_checks.sql` and `src/server/checks-data.ts` (insert a check,
       read one by public id, list recent) — done when: data tests on a real local D1 pass.
3. [x] Check form and result page: `/check` (form) saves and goes to `/check/$id` (score, band,
       each flag with its reason) — done when: an e2e test pastes a posting and sees the score and a
       reason.
       Shipped first without saving: the form and result live on the home page and the rules run
       in the browser, so nothing is stored. Saving and `/check/$id` links come with step 2.
4. [x] Home page: replace the starter landing copy with the real pitch, a "Check a posting" button
       and recent checks; remove the starter notes demo — done when: the home e2e test is updated and
       passes. (Recent checks wait for step 2.)
5. [x] README for recruiters (what, why, decisions, run it in 60 seconds) and `docs/` one-pager +
       decision log — done when: it reads well and has no private info.

## Later

- Optional AI second opinion (an LLM) on top of the rules.
- Paste a URL and fetch the posting where the site allows it.
- "Green flags" (named hiring manager, clear start date) that lower the score.
- Deploy to Cloudflare with synthetic example postings.
