-- Companion to gen_types.sql: every public-schema enum type and its labels,
-- in declaration order, as JSON.
select json_agg(json_build_object(
  'name', t.typname,
  'labels', (select json_agg(e.enumlabel order by e.enumsortorder) from pg_enum e where e.enumtypid = t.oid)
))
from pg_type t
join pg_namespace n on n.oid = t.typnamespace
where n.nspname = 'public' and t.typtype = 'e';
