CREATE TABLE IF NOT EXISTS votes (
  comic   TEXT    NOT NULL,
  device  TEXT    NOT NULL,
  score   INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
  updated INTEGER NOT NULL,
  PRIMARY KEY (comic, device)
);
