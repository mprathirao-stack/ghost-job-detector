-- A saved check: the result of one check, kept so it can be shared by link. The posting text is
-- never stored; only the score, its band, the flags with their reasons (which can quote a few
-- words of the posting), the company if given, and the date the rules ran.
create table saved_checks (
	id text primary key, -- random public id (12 characters), not guessable and not in order
	created_at text not null, -- ISO timestamp; checks expire 90 days after this
	checked_on text not null, -- the date the rules ran (YYYY-MM-DD)
	company text, -- as typed, or null
	result text not null -- JSON: score, band, flags, greenFlags, notice
);

create index saved_checks_created_at on saved_checks (created_at);
