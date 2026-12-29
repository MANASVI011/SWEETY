CREATE TABLE IF NOT EXISTS users (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 name text NOT NULL,
 email text UNIQUE NOT NULL,
 password_hash text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
 digest text PRIMARY KEY,
 user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
 expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days'
);
CREATE TABLE IF NOT EXISTS readings (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
 reading_date date NOT NULL,
 slot smallint NOT NULL CHECK(slot BETWEEN 0 AND 3),
 glucose integer NOT NULL CHECK(glucose BETWEEN 40 AND 600),
 UNIQUE(user_id, reading_date, slot)
);
