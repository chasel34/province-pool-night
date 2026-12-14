CREATE TABLE rooms (
  code TEXT PRIMARY KEY NOT NULL,
  host TEXT NOT NULL,
  guest TEXT,
  state TEXT NOT NULL,
  rev INTEGER NOT NULL DEFAULT 0,
  last TEXT,
  until_ms INTEGER NOT NULL DEFAULT 0,
  touched INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX rooms_expiration ON rooms(touched);
