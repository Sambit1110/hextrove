-- Daily totals. Nothing here says who did something.
CREATE TABLE counts (day TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, what)) WITHOUT ROWID;
-- What people send from the contact page.
CREATE TABLE feedback (id INTEGER PRIMARY KEY, at TEXT NOT NULL, text TEXT NOT NULL, reply_to TEXT NOT NULL);
