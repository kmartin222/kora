-- Generic, app-agnostic trigger helpers. These don't reference any
-- FleetGuard table, so they're safe to create before any table exists.

-- Keeps `updated_at` honest without relying on every caller to set it.
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Stamps created_by/updated_by from the authenticated caller. If a row is
-- inserted with created_by already set (service-role scripts, seed data),
-- that explicit value is respected instead of being overwritten.
create or replace function set_actor_columns()
returns trigger
language plpgsql
as $$
begin
  if TG_OP = 'INSERT' then
    if new.created_by is null then
      new.created_by = auth.uid();
    end if;
    if new.updated_by is null then
      new.updated_by = new.created_by;
    end if;
  elsif TG_OP = 'UPDATE' then
    if auth.uid() is not null then
      new.updated_by = auth.uid();
    end if;
  end if;
  return new;
end;
$$;

-- Short, human-typeable codes for company invitation codes (e.g. "SWEEP-7K4Q").
-- Not cryptographically sensitive on its own — redemption is still gated by
-- expiry/max-use checks and always lands the user in 'pending_approval', so a
-- guessed code can request access but never grants it outright.
create or replace function generate_invitation_code()
returns text
language sql
as $$
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
$$;
