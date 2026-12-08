# One-pager: Ghost Job Detector

## Problem

Some job postings are not real openings. They stay up for months, get reposted to stay near the top
of job boards, collect résumés "for future opportunities", or describe a role nobody has budgeted
for. Job seekers can't tell these apart from real roles, so they spend hours tailoring applications
that were never going to be read. The warning signs are well known, but checking every posting by
hand is slow and inconsistent.

## Users

| User                        | What they need                                                                                     |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| **Job seeker**              | Before I spend an hour on an application: how likely is this to be a real, open role, and why?     |
| **Career coach**            | A consistent, explainable checklist to teach clients what to look for.                             |
| **Recruiter / hiring team** | A self-check: which parts of my posting make it look like a ghost job (no pay range, no location)? |

## Success metrics (for a real rollout)

- Time to a decision on a posting: seconds, not a read-through with a checklist.
- Share of flags people agree with when they look at the reason (collected with a "this flag was
  wrong" button; not built yet).
- Share of "high risk" postings that are later confirmed closed without a hire, once outcomes can be
  recorded.

## Scope

**In:** paste a posting plus optional date posted, times reposted and company; nine red-flag rules
and four green-flag rules (at most 30 points off in total), each with a weight and a plain-English reason; a 0 to 100 score with
low / medium / high bands; a "How the score works" explainer; copy the result as text; three
synthetic sample postings; everything runs in the browser, nothing is stored or sent unless the
visitor saves a check (then only the result is kept, for 90 days, behind a random link).

**Not now:** AI scoring, fetching a posting from a URL,
accounts, a browser extension. See [`roadmap.md`](roadmap.md).
