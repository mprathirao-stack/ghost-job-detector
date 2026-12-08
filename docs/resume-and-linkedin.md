# Résumé and LinkedIn text

Every number below comes from this repository's code and tests. The sample postings are synthetic.

## Résumé bullet

**Short (one line):**

> Built an open-source ghost-job checker (TypeScript, React, Cloudflare) that scores a job posting
> 0 to 100 with thirteen explainable rules (nine red flags, four green) and a plain-English reason
> for every flag, plus shareable saved checks in Cloudflare D1; 62 unit tests and 18 browser tests in CI.

**Longer (projects section):**

> **Ghost Job Detector** (open source, TypeScript · React · TanStack Start · Cloudflare Workers)
> - Turned the common signs of a ghost job (stale or reposted listings, no pay range, "talent pool"
>   wording, hidden employer, contradictory requirements) into nine tested, weighted rules, plus
>   four "green flags" (named manager, interview steps, start date, requisition number) that lower
>   the score, capped so they can't hide a stale posting.
> - Designed an explainable score: red-flag weights minus green-flag weights, kept between 0 and
>   100, with low / medium / high bands, where every flag shows the evidence it found and why it
>   matters.
> - Kept pasted postings private by running every rule in the browser; input checked with one zod
>   schema; browser and accessibility tests (Playwright, axe) in light and dark mode.

## LinkedIn "Featured" blurb

> **Ghost Job Detector: is this job really open?**
> Some postings stay up for months, get reposted, or collect résumés for "future opportunities".
> I built a checker that scores a pasted posting from 0 to 100 and explains every red flag in plain
> English, so you can decide in seconds whether it's worth an application. Thirteen transparent rules,
> no AI black box, and the posting itself is never stored. TypeScript, React and Cloudflare,
> with automated tests for every rule.
