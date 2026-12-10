-- schema.sql
-- Two tables: users and guitars.
-- One user can have many guitars (guitars.user_id points to users.id).

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(30) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guitars (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brand      VARCHAR(50) NOT NULL,
  model      VARCHAR(50) NOT NULL,
  type       VARCHAR(10) NOT NULL CHECK (type IN ('electric', 'acoustic', 'bass', 'classical')),
  status     VARCHAR(10) NOT NULL CHECK (status IN ('owned', 'wishlist')),
  year       INTEGER,
  price      NUMERIC(10, 2),
  notes      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
