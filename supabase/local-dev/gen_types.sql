-- Introspect the live schema and emit JSON describing every table's columns
-- (name, postgres type, nullability, has-default) and outgoing foreign keys,
-- plus every enum's labels, so a script can turn it into TypeScript without
-- hand-transcription error. The foreign-key list is what lets PostgREST
-- embedded selects (`.select('*, other_table(...)')`) type-check instead of
-- resolving to SelectQueryError — see supabase/local-dev/emit_types.mjs.
select json_agg(t) from (
  select
    c.table_name,
    (
      select json_agg(json_build_object(
        'name', a.attname,
        'type', format_type(a.atttypid, a.atttypmod),
        'nullable', not a.attnotnull,
        'has_default', a.atthasdef,
        'is_generated', a.attgenerated <> ''
      ) order by a.attnum)
      from pg_attribute a
      where a.attrelid = (quote_ident(c.table_schema) || '.' || quote_ident(c.table_name))::regclass
        and a.attnum > 0 and not a.attisdropped
    ) as columns,
    (
      select json_agg(json_build_object(
        'foreignKeyName', con.conname,
        'columns', (
          select json_agg(att.attname order by ord)
          from unnest(con.conkey) with ordinality as u(attnum, ord)
          join pg_attribute att on att.attrelid = con.conrelid and att.attnum = u.attnum
        ),
        'referencedRelation', ref.relname,
        'referencedColumns', (
          select json_agg(att.attname order by ord)
          from unnest(con.confkey) with ordinality as u(attnum, ord)
          join pg_attribute att on att.attrelid = con.confrelid and att.attnum = u.attnum
        ),
        'isOneToOne', exists (
          select 1 from pg_index i
          where i.indrelid = con.conrelid and i.indisunique
            and i.indkey::text = (select string_agg(k::text, ' ' order by ord) from unnest(con.conkey) with ordinality as u(k, ord))
        )
      ))
      from pg_constraint con
      join pg_class ref on ref.oid = con.confrelid
      where con.conrelid = (quote_ident(c.table_schema) || '.' || quote_ident(c.table_name))::regclass
        and con.contype = 'f'
    ) as foreign_keys
  from information_schema.tables c
  where c.table_schema = 'public' and c.table_type = 'BASE TABLE'
  order by c.table_name
) t;
