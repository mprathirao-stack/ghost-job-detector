-- Each file in migrations/ runs once, in name order. Never edit a file that has already run:
-- add a new one (0002_..., 0003_...) instead.
create table if not exists notes (
	body text not null,
	createdAt integer not null default (unixepoch()),
	idNote integer primary key autoincrement
);

insert into notes (body) values ('Your first note. Add another below.');
