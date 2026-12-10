# Decision log

**D1. Rules instead of a model.** Each sign of a ghost job is a small, pure function in
`src/lib/ghost-rules.ts` that returns either nothing or a flag with a weight and a reason. Rules
are free to run, give the same answer every time, can be tested one by one, and can be explained
to the person reading the result. Trade-off: rules only catch the patterns someone wrote down; a
model might catch subtler ones, which is why an AI second opinion is on the roadmap as an addition,
not a replacement.

**D2. Every flag carries its reason.** The result never shows a bare number. Each flag says what
was found ("It has been up for 95 days") and why that matters, so a person can disagree with a
flag instead of trusting a black box. Trade-off: the reasons are more text to read, and they have
to be kept honest as rules change.

**D3. The score is a capped sum of weights.** Score = the weights of the red flags that fired,
minus the weights of the green flags (D8), kept between 0 and 100; 0 to 29 is low, 30 to 59 medium, 60 and over high. Anyone can check the arithmetic by
adding up the numbers next to each flag. Trade-off: the weights are judgment calls, not fitted to
data, and a sum treats flags as independent (an old posting that is also reposted counts twice).

**D4. Strong signals weigh more than weak ones.** "Talent pool" wording and a posting up for 60+
days weigh 25; filler phrases or a missing location weigh 10. Thresholds step up with the
evidence: 30 days old adds 10, 60 days adds 25; one repost adds 10, three or more add 20.
Trade-off: one strong flag and one small one (25 + 10) are enough to put a real role in medium;
the reasons make that visible.

**D5. It runs in the browser and stores nothing.** People paste postings they may be applying to;
keeping the text on their machine is the simplest privacy promise to make and to keep. The same
zod schema checks the form (length, date format, repost count) before any rule runs. Trade-off: no
saved history or shareable link. Saved checks (D14) later added a link as an opt-in exception.

**D6. `today` is an argument.** Age-based rules take the date as a parameter instead of reading
the clock, so tests give the same answer every day and the samples stay "95 days old" whenever
they are loaded. Trade-off: one more argument on every call.

**D7. Synthetic samples only.** The three "Try a sample" postings are written for this
project, for fictional companies, and the tests pin what they score. Real postings belong to the
companies that wrote them, and showing one as a "ghost job" would accuse a real employer.
Trade-off: the samples are tidier than the postings people will paste.

**D8. Green flags take points off, but less than the strongest red flags.** Signs of a real
opening each take 10 points off, with their own reason: the posting says who the role reports to,
lays out two or more interview steps, gives a start date or decision timeline, or (since v1.4) gives
a requisition number. They are shown in their own list, so a person sees both sides. Together they
take at most 30 points off (`GREEN_CAP`, enforced in code since the fourth rule, so adding signs
never weakens the cap). That lets them soften a borderline score, but not pull a stale, reposted
talent-pool posting out of high risk.
Trade-off: a ghost posting can copy these phrases; the red flags still count in full.

**D9. Phrase rules match specific phrases.** The first version
matched "evergreen" and "ongoing basis" anywhere, so a company called Evergreen or a duty done "on an
ongoing basis" scored 25 points; "401k" counted as a pay figure; and "founded 25 years ago" counted as
years of experience. Each of these now has a failing-then-passing test, phrases are compared after
folding line breaks and hyphens, and the rule quotes only the phrase it found. Trade-off: tighter
phrases miss some looser wordings; a missed flag is cheaper than a wrong accusation.

**D10. Say when the rules can't read the posting.** The rules are written for English. A posting
where most letters aren't A to Z, or almost none of the words are common English ones, still gets
a score, but with a warning above it instead of a confident-looking number. Trade-off: the guess is
rough; a short English posting full of jargon could trip it.

**D11. "Copy result" copies the reasons, never the posting.** The text has the score, band and each
flag's reason, so it can go into a note or a message without sharing what was pasted. Reasons can
quote a few words of the posting (the phrase that fired a rule). Trade-off: the copied text has no link
back to the check; saving the check (D14) gives one.

**D12. Editing the posting marks the result out of date.** As soon as any
field differs from what was checked (ignoring spaces at the ends), the result is dimmed, a note over
its top edge says to check again, and "Copy result" is turned off, so an old score can't be read or
shared as the current one. The note sits over the card's border so nothing moves. Trade-off: the
dimmed text is low-contrast on purpose (WCAG exempts inactive content); the browser test checks it
with every axe rule except contrast.

**D13. A visual design of its own.** The demo started on the same starter theme as the
résumé-gap demo, so the two looked identical. It now has its own: a "posting ghost" mascot (a job
posting whose hem has turned into a ghost), dusk indigo with a night-sky dark mode, and a heading
font with some character (Bricolage Grotesque, OFL). The mascot and the empty-result illustration
were made with a local image model; I kept the generated art (background removed) over a cleaner
hand-drawn version because it had more life. Teal means "a real opening" and is kept apart from the
brand colour, so low risk never reads as "the app's colour". The risk bands are also drawn, from a
solid posting to a dotted ghost, with the band's name under each picture so colour is never the only
cue. Trade-off: a PNG logo instead of SVG (a few KB more, and it can't change colour with the theme).

**D14. A saved check keeps the result, never the posting.** Sharing a result needs a server, so
"Save and share" sends the form to a server function. The server scores the posting again itself,
rather than storing a score sent by the page, so a link on this domain can't show a made-up result.
It stores only the score, band, flags with their reasons (which can quote a few words), the company
if given and the date, under a random 12-character id (60 bits: not guessable or countable), in
Cloudflare D1. The page says exactly what is kept before the button is pressed. Links expire after
90 days; expired rows are deleted on the next save, so no scheduled job is needed. Two limits keep it
on the free tier. Cloudflare's rate-limit binding allows 5 saves a minute per visitor (keyed on a
hashed IP and counted separately in each Cloudflare location, so it slows abuse but isn't exact).
The app also refuses more than 1,000 saves a day overall, the hard limit that keeps D1 well inside
its free allowance. Saved pages are kept out of search
engines. Trade-offs: the "nothing leaves your browser" promise now has an exception, stated on the
page and in the footer; a saved result doesn't change if the rules improve later (it is dated); and
nobody can delete a check before it expires, since there are no accounts.
