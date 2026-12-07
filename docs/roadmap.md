# Roadmap

Progress is tracked on GitHub: [milestones](https://github.com/mprathirao-stack/ghost-job-detector/milestones?state=all) for each stage below, and [issues](https://github.com/mprathirao-stack/ghost-job-detector/issues) for the work in each.

| Milestone             | What                                                                                                                                                         | Status                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| M1. Rules engine      | Nine rules with weights and reasons, input checks, score and bands, unit tests                                                                               | Done                                                                                                   |
| M2. Checker page      | Paste-and-check form, result with every flag explained, three synthetic samples, "How the score works", copy result as text, browser and accessibility tests | Done                                                                                                   |
| M3. Saved checks      | Store a check in Cloudflare D1 under a random public id, so a result has a shareable link                                                                    | Next                                                                                                   |
| M4. Green flags       | Signs of a real opening (named hiring manager, interview steps, start date) lower the score                                                                  | Started: the three named signs ship, −10 each; more signs (a named team, a requisition number) to come |
| M5. Feedback          | A "this flag was wrong" button, to see which rules people disagree with and tune weights                                                                     | Planned                                                                                                |
| M6. AI second opinion | An optional language-model read on top of the rules, shown separately and never replacing them                                                               | Planned                                                                                                |
| M7. Hosted demo       | Deploy to Cloudflare Workers                                                                                                                                 | Live at [ghostjobs.mprathi.com](https://ghostjobs.mprathi.com)                                         |
| M8. Own brand         | Posting-ghost mascot, indigo palette, drawn risk bands, footer, new link-preview card (D13)                                                                  | Done                                                                                                   |

## What I'd do differently

- Collect a small labelled set of postings (closed with a hire vs. closed without one) before
  choosing weights, so the bands could be checked against outcomes instead of judgment alone.
- Ship the feedback button with the first version: disagreement with a flag is the cheapest signal
  for which rule to fix next.
