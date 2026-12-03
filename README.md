# Ghost Job Detector

[![check](https://github.com/mprathirao-stack/ghost-job-detector/actions/workflows/check.yml/badge.svg)](https://github.com/mprathirao-stack/ghost-job-detector/actions/workflows/check.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

Paste a job posting and get a ghost-job risk score from 0 to 100, with a plain-English reason
behind every red flag. Built for job seekers deciding which applications are worth their time, and
for anyone who wants to check a posting before they publish it.

![The checker on the synthetic "likely ghost job" sample: 100 out of 100, high risk, with each red flag and its reason (posted 95 days ago, talent-pool wording, reposted 4 times, no pay range)](docs/img/checker.png)

**Try it:** run it locally in 60 seconds with the commands [below](#run-it-in-60-seconds). The
"Try a sample" buttons load two made-up postings for fictional companies. Nothing you paste leaves
your browser.

## Why I built this

Some job postings aren't real openings. They stay up for months, get reposted to stay near the top
of job boards, collect résumés "for future opportunities", or describe a role nobody has budgeted
for. From the outside they look like any other posting, so people spend an hour tailoring an
application that was never going to be read.

The warning signs are well known, but checking each posting by hand is slow and inconsistent. This
project turns them into a fast, explainable check: a score you can act on, and a reason for every
point of it that you can agree or disagree with.

It speaks to **technical program and product roles in trust and safety, risk and fraud, and
marketplace quality**: turning fuzzy judgment into explicit, weighted rules; explainability over
black-box scores; input validation; and privacy by design.

## What I decided

| Decision                                                             | Why                                                                                                                          | Trade-off                                                                                                               |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Rules, not a model**                                               | Each sign is a small tested function. Free to run, the same answer every time, and easy to explain.                          | Rules only catch patterns someone wrote down. An AI second opinion is on the roadmap as an addition, not a replacement. |
| **Every flag carries its reason**                                    | A bare number asks for blind trust. "It has been up for 95 days, and most roles close within a month or two" can be checked. | More text to read, and reasons must stay honest as the rules change.                                                    |
| **Score = capped sum of weights** (0–29 low, 30–59 medium, 60+ high) | Anyone can check the arithmetic by adding the numbers next to each flag.                                                     | Weights are judgment calls, not fitted to outcome data; flags are treated as independent.                               |
| **Runs in the browser, stores nothing**                              | People paste postings they may be applying to. Keeping the text on their machine is the simplest privacy promise to keep.    | No saved history or shareable links yet; that needs a database and is the next milestone.                               |
| **Synthetic samples only**                                           | Labelling a real company's posting a "ghost job" would accuse a real employer.                                               | The samples are tidier than real postings.                                                                              |

Each decision is written up in [`docs/decisions.md`](docs/decisions.md).

## Results

- **Nine rules**, each with a weight and a reason: posted 30+ days ago (10, or 25 at 60+ days),
  reposted (10, or 20 at 3+ times), "talent pool" or "future opportunities" wording (25), no pay
  figure (15), under 150 words (15), employer hidden behind "our client" (15), no location or work
  arrangement (10), three or more filler phrases (10), entry-level title asking for 3+ years (10).
- **On the two synthetic samples:** the healthy posting scores 0 with no flags; the likely ghost
  job fires all nine rules (weights add up to 145) and is capped at 100, high risk. Both results are
  pinned by tests.
- **Quality:** 23 unit tests (every rule has a test that fires it and one that doesn't), 8 browser
  tests with Playwright that click through both samples and the error message, and check
  accessibility with axe in light and dark mode. Lint (Biome), strict types and a production build
  run in `bun run check`.

<img src="docs/img/healthy-dark.png" alt="The synthetic healthy sample in dark mode: 0 out of 100, low risk, no red flags" width="70%">

The weights and thresholds are my judgment, not measured from real hiring outcomes; the score is a
hint, not a verdict.

## Tech stack

TypeScript (strict) · React 19 · TanStack Start and Router · Tailwind CSS · shadcn/ui · zod ·
Cloudflare Workers · Bun · Biome · Playwright and axe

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
    P --> R["9 rules<br/>each returns a flag<br/>or nothing"]
    R --> FL["Flags<br/>weight + reason,<br/>heaviest first"]
    FL --> S["Score<br/>capped sum"]
    S --> B["Band<br/>low / medium / high"]
```

- **`src/lib/ghost-rules.ts`**: everything that decides the score. The `PostingInput` zod schema
  checks the form; each rule is a plain function that returns a flag (id, title, weight, reason) or
  nothing; `scoreGhostRisk(posting, today)` runs them all, sorts the flags heaviest first and caps
  the total at 100. Tests are next to it in `ghost-rules.test.ts`.
- **`src/lib/samples.ts`**: the two synthetic postings behind the "Try a sample" buttons.
- **`src/routes/index.tsx`**: the page. The form on the left, the score and every flag with its
  reason on the right. The rules run in the browser when you press "Check this posting".
- **`src/server/`**: small helpers for a Cloudflare D1 (SQLite) database, ready for the next
  milestone (saved checks with shareable links); nothing calls them yet.
- **`e2e/`**: the browser tests.

## What's next

See [`docs/roadmap.md`](docs/roadmap.md): saved checks with shareable links, "green flags" that
lower the score (a named hiring manager, interview steps, a start date), a "this flag was wrong"
button to tune the weights, an optional AI second opinion shown next to the rules, and a hosted demo.

## Docs

- [`docs/one-pager.md`](docs/one-pager.md): the problem, users, success metrics and scope
- [`docs/decisions.md`](docs/decisions.md): the decision log
- [`docs/roadmap.md`](docs/roadmap.md): milestones
- [`docs/resume-and-linkedin.md`](docs/resume-and-linkedin.md): résumé bullet and LinkedIn blurb

## License

MIT. See [LICENSE](LICENSE).
