# Ghost Job Detector

[![check](https://github.com/mprathirao-stack/ghost-job-detector/actions/workflows/check.yml/badge.svg)](https://github.com/mprathirao-stack/ghost-job-detector/actions/workflows/check.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

Paste a job posting and get a ghost-job risk score from 0 to 100, with a plain-English reason
behind every red flag. Built for job seekers deciding which applications are worth their time, and
for anyone who wants to check a posting before they publish it.

![The checker on the synthetic "likely ghost job" sample: 100 out of 100, high risk, with each red flag and its reason (posted 95 days ago, talent-pool wording, reposted 4 times, no pay range)](docs/img/checker.png)

**Try it live at [ghostjobs.mprathi.com](https://ghostjobs.mprathi.com)**, or run it locally in 60 seconds with the commands [below](#run-it-in-60-seconds). The
"Try a sample" buttons load three made-up postings (healthy, mixed, likely ghost job). Nothing you
paste leaves your browser unless you save a check, and then only the result (and the company name, if
you gave one) is kept. **Save and share** gives a link (`/c/<id>`) anyone can open for 90 days.

## Why I built this

Some job postings aren't real openings. They stay up for months, get reposted to stay near the top
of job boards, collect résumés "for future opportunities", or describe a role nobody has budgeted
for. From the outside they look like any other posting, so people spend an hour tailoring an
application that was never going to be read.

The warning signs are well known, but checking each posting by hand is slow and inconsistent. This
project turns them into a fast, explainable check: a score you can act on, and a reason for every
point of it that you can agree or disagree with.

It speaks to **technical program and product roles in trust and safety, risk and fraud, and
marketplace quality**. The work is the same as in those roles: turning judgment calls into explicit,
weighted rules, explaining every score instead of hiding it in a model, checking input before it is
used, and keeping private text private by default.

## What I decided

| Decision                                                                                      | Why                                                                                                                                   | Trade-off                                                                                                               |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Rules instead of a model**                                                                  | Each sign is a small tested function. Free to run, the same answer every time, and easy to explain.                                   | Rules only catch patterns someone wrote down. An AI second opinion is on the roadmap as an addition, not a replacement. |
| **Every flag carries its reason**                                                             | A bare number asks for blind trust. "It has been up for 95 days" can be checked against the date posted.                              | More text to read, and reasons must stay honest as the rules change.                                                    |
| **Score = red weights minus green weights, kept to 0–100** (0–29 low, 30–59 medium, 60+ high) | Anyone can check the arithmetic by adding the numbers next to each flag.                                                              | Weights are judgment calls, not fitted to outcome data; flags are treated as independent.                               |
| **Green flags weigh less than the strongest red ones**                                        | Signs of a real opening (a named manager, interview steps, a start date) should soften a score, not hide a stale talent-pool posting. | Four green rules (−10 each), but together they take at most 30 points off.                                              |
| **Scoring runs in the browser**                                                               | People paste postings they may be applying to. Keeping the text on their machine is the simplest privacy promise to keep.             | Sharing needs a server; see the next row.                                                                               |
| **Saved checks keep the result, not the posting**                                             | A shared link should show what the rules said, so the server scores the posting again itself and stores only the result (D14).        | The posting is sent to the server when saving (then dropped). Links expire after 90 days; a cap of 1,000 saves a day.   |
| **Synthetic samples only**                                                                    | Labelling a real company's posting a "ghost job" would accuse a real employer.                                                        | The samples are tidier than real postings.                                                                              |

Each decision is written up in [`docs/decisions.md`](docs/decisions.md).

## Results

- **Nine red-flag rules**, each with a weight and a reason: posted 30+ days ago (10, or 25 at 60+
  days), reposted (10, or 20 at 3+ times), "talent pool" or "future opportunities" wording (25), no
  pay figure (15), under 150 words (15), employer hidden behind "our client" (15), no location or
  work arrangement (10), three or more filler phrases (10), entry-level title asking for 3+ years of
  experience (10).
- **Four green-flag rules** that take 10 points off each, 30 at most in total: it says who the role
  reports to, it lays out two or more interview steps, it gives a start date or decision timeline,
  it gives a requisition number from the employer's hiring system.
- **On the three synthetic samples:** the healthy posting has no red flags and all four green
  ones (0, low); the mixed one has four red flags and one green (35, medium); the likely ghost job
  fires all nine red-flag rules (145 points) and is capped at 100, high risk. All three are pinned by
  tests.
- **Known false positives fixed with tests:** a 401k plan or a funding round no longer counts as a
  pay figure, a company called "Evergreen" or support "on an ongoing basis" no longer reads as
  talent-pool wording, and "founded 25 years ago" no longer counts as years of experience. Postings
  that don't look like English get a warning, because the rules only read English.
- **Saved checks:** a result can be saved to Cloudflare D1 and shared by link. The server scores
  the posting again, stores the result (never the posting text) under a random 12-character id, and refuses more than 5
  saves a minute per visitor or 1,000 a day overall, so the free tier can't be used up. Database
  tests run on a real local D1, including "the posting text is never stored" and "an expired check
  is not found".
- **Quality:** 62 unit tests (every rule has a test that fires it and one that doesn't) and 18
  browser tests with Playwright. The browser tests click through the samples, copying a result,
  editing after a check, saving a check and opening its link in a fresh browser, the explainer, the
  error message and phone width, and they check accessibility with axe in light and dark mode.
  `bun run check` runs lint (Biome), strict type checks, the unit tests and a production build.

<img src="docs/img/healthy-dark.png" alt="The synthetic healthy sample in dark mode: 0 out of 100, low risk, no red flags, and four signs of a real opening" width="70%">

The weights and thresholds are my judgment, not measured from real hiring outcomes. A high score
means a posting shows warning signs; it does not prove the job is fake.

## Tech stack

TypeScript (strict) · React 19 · TanStack Start and Router · Tailwind CSS · shadcn/ui · zod ·
Cloudflare Workers and D1 (SQLite) · Bun · Biome · Playwright and axe

## Run it in 60 seconds

Needs [Bun](https://bun.sh) and [Node.js](https://nodejs.org) (the Cloudflare CLI runs on it).

```bash
git clone https://github.com/mprathirao-stack/ghost-job-detector && cd ghost-job-detector
bun install && bun add -g cf
bun run dev            # open http://localhost:3000 (or the port it prints)
```

Other commands: `bun run check` (lint, types, unit tests, production build) and `bun run test:e2e`
(browser tests; the first time on Linux ARM, run `bunx playwright install chromium`).

## How it works

```mermaid
flowchart LR
    F["Form<br/>text, date posted,<br/>times reposted, company"] -->|"zod: PostingInput"| P["Posting<br/>checked"]
    P --> R["9 red + 4 green rules<br/>each returns a flag<br/>or nothing"]
    R --> FL["Flags<br/>weight + reason,<br/>heaviest first"]
    FL --> S["Score<br/>red minus green,<br/>kept to 0–100"]
    S --> B["Band<br/>low / medium / high"]
```

- **`src/lib/ghost-rules.ts`**: everything that decides the score. The `PostingInput` zod schema
  checks the form; each rule is a plain function that returns a flag (id, title, weight, reason) or
  nothing; `scoreGhostRisk(posting, today)` runs the red and green rules, sorts each list heaviest
  first, and keeps red minus green between 0 and 100. `RULE_GUIDE` is the one-line-per-rule list
  behind "How the score works". Tests are next to it in `ghost-rules.test.ts`.
- **`src/lib/samples.ts`**: the three synthetic postings behind the "Try a sample" buttons.
- **`src/lib/result-text.ts`**: the result as plain text for "Copy result" (the score and reasons,
  never the posting).
- **`src/routes/index.tsx`**: the page. The form on the left, the result (`components/result-card.tsx`)
  on the right, the explainer (`components/how-it-scores.tsx`) below. The rules run in the browser
  when you press "Check this posting".
- **Saved checks:** `components/save-share.tsx` calls the `saveCheck` server function
  (`src/server/saved-checks.ts`). It checks the limits (`src/lib/save-guard.ts`), scores the posting
  again, and stores the result through `src/server/saved-checks-data.ts` (plain SQL against D1,
  tested on a local D1). `src/routes/c.$id.tsx` shows a saved check; an unknown or expired id is a
  404. The table is in `migrations/0001_saved_checks.sql`.
- **`e2e/`**: the browser tests.

## What's next

See [`docs/roadmap.md`](docs/roadmap.md): more green flags (a named team), a
"this flag was wrong" button to tune the weights, and an optional AI second opinion shown next to the
rules.

## Docs

- [`docs/one-pager.md`](docs/one-pager.md): the problem, users, success metrics and scope
- [`docs/decisions.md`](docs/decisions.md): the decision log
- [`docs/roadmap.md`](docs/roadmap.md): milestones
- [`docs/resume-and-linkedin.md`](docs/resume-and-linkedin.md): résumé bullet and LinkedIn blurb

## License

MIT. See [LICENSE](LICENSE).
