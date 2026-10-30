# Local database access tests

These tests apply **every migration** in `supabase/migrations` to a throwaway **local** Postgres and check
row-level security and RPC rules with synthetic users. They never touch the real Supabase project and need
no credentials (`scripts/local-db-test.sh` refuses any non-local `PGURL`).

- `00_local_stubs.sql` — stand-ins for Supabase `auth`/`storage` and for the tables that existed before the
  first repo migration (shapes copied from `src/integrations/supabase/types.ts`), plus `t.*` test helpers.
- `10_*.sql` and later — test files. Each line prints `PASS …` or `FAIL …`.

## Run (Postgres 16)

```sh
# one-time: start a local server (any local Postgres works)
initdb -D /tmp/rxpg -U postgres --auth=trust && pg_ctl -D /tmp/rxpg -o "-p 54329 -k /tmp" start
PGURL="postgres://postgres@localhost:54329/postgres?host=/tmp" scripts/local-db-test.sh
```

The script creates a temporary database, applies stubs + migrations + tests, prints results and drops the database.
