-- FleetGuard database foundation
-- Extensions used across the schema: gen_random_uuid() for all primary keys,
-- and pg_trgm for fast ILIKE-style search on unit numbers / names later.
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
