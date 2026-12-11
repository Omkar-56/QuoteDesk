CREATE TABLE IF NOT EXISTS requests (
 id TEXT PRIMARY KEY, workspace TEXT NOT NULL, company TEXT NOT NULL, email TEXT NOT NULL,
 style TEXT NOT NULL, quantity INTEGER NOT NULL CHECK(quantity > 0),
 length INTEGER NOT NULL CHECK(length > 0), width INTEGER NOT NULL CHECK(width > 0), height INTEGER NOT NULL CHECK(height > 0),
 deadline TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', sample INTEGER NOT NULL DEFAULT 0,
 created TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS requests_workspace ON requests(workspace, created);

CREATE TABLE IF NOT EXISTS quotes (
 request_id TEXT PRIMARY KEY REFERENCES requests(id), cents INTEGER NOT NULL CHECK(cents > 0),
 followup TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('Quoted','Won','Lost'))
);
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
