# Decision log

**D1. Rules, not a model.** Each sign of a ghost job is a small, pure function in
`src/lib/ghost-rules.ts` that returns either nothing or a flag with a weight and a reason. Rules
are free to run, give the same answer every time, can be tested one by one, and can be explained
to the person reading the result. Trade-off: rules only catch the patterns someone wrote down; a
model might catch subtler ones, which is why an AI second opinion is on the roadmap as an addition,
not a replacement.

**D2. Every flag carries its reason.** The result never shows a bare number. Each flag says what
was found ("It has been up for 95 days") and why that matters, so a person can disagree with a
flag instead of trusting a black box. Trade-off: the reasons are more text to read, and they have
to be kept honest as rules change.

**D3. The score is a capped sum of weights.** Score = the weights of the flags that fired, capped
at 100; 0 to 29 is low, 30 to 59 medium, 60 and over high. Anyone can check the arithmetic by
adding up the numbers next to each flag. Trade-off: the weights are judgment calls, not fitted to
data, and a sum treats flags as independent (an old posting that is also reposted counts twice).

**D4. Strong signals weigh more than weak ones.** "Talent pool" wording and a posting up for 60+
days weigh 25; filler phrases or a missing location weigh 10. Thresholds step up with the
evidence: 30 days old adds 10, 60 days adds 25; one repost adds 10, three or more add 20.
Trade-off: a single strong flag can push a real role into medium; the reasons make that visible.

**D5. It runs in the browser and stores nothing.** People paste postings they may be applying to;
keeping the text on their machine is the simplest privacy promise to make and to keep. The same
zod schema checks the form (length, date format, repost count) before any rule runs. Trade-off: no
saved history or shareable link yet; that needs a database and is the next milestone.

**D6. `today` is an argument.** Age-based rules take the date as a parameter instead of reading
the clock, so tests give the same answer every day and the samples stay "95 days old" whenever
they are loaded. Trade-off: one more argument on every call.

**D7. Synthetic samples, not real postings.** The two "Try a sample" postings are written for this
project, for fictional companies, and the tests pin what they score. Real postings belong to the
companies that wrote them, and showing one as a "ghost job" would accuse a real employer.
Trade-off: the samples are tidier than the postings people will paste.
