import { readFileSync, writeFileSync } from "node:fs";

const tables = JSON.parse(readFileSync(process.argv[2], "utf8"));
const enums = JSON.parse(readFileSync(process.argv[3], "utf8"));

const enumNames = new Set(enums.map((e) => e.name));

function pascalCase(name) {
  return name
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("");
}

function pgTypeToTs(pgType) {
  let t = pgType.replace(/\(.*\)/, "").trim();
  const isArray = t.endsWith("[]");
  if (isArray) t = t.slice(0, -2);

  let base;
  if (enumNames.has(t)) {
    base = pascalCase(t);
  } else {
    switch (t) {
      case "uuid":
      case "text":
      case "character varying":
      case "date":
      case "timestamp with time zone":
      case "timestamp without time zone":
        base = "string";
        break;
      case "integer":
      case "bigint":
      case "smallint":
      case "numeric":
      case "real":
      case "double precision":
        base = "number";
        break;
      case "boolean":
        base = "boolean";
        break;
      case "jsonb":
      case "json":
        base = "Record<string, unknown>";
        break;
      default:
        base = "unknown"; // flag anything unexpected for manual review
    }
  }
  return isArray ? `${base}[]` : base;
}

let out = "";
out += "/**\n";
out += " * Generated from the live Postgres schema (see supabase/migrations/) via\n";
out += " * scratchpad/gen_types.sql — the same introspection approach\n";
out += " * `supabase gen types typescript` uses. Regenerate whenever a migration\n";
out += " * changes table shape; do not hand-edit column lists here.\n";
out += " */\n\n";

// Enums
for (const e of enums) {
  const name = pascalCase(e.name);
  out += `export type ${name} = ${e.labels.map((l) => `"${l}"`).join(" | ")};\n`;
}
out += "\n";

for (const t of tables) {
  const ifaceName = pascalCase(singularize(t.table_name));
  // `type`, not `interface`: @supabase/supabase-js 2.112's Schema-inference
  // (Schema extends GenericSchema ? ... : never in SupabaseClient.ts) fails
  // to resolve against interface-typed Row/Insert/Update — every query
  // silently degrades to `never`/`never[]` with no error at the client
  // definition itself, only at each call site. Confirmed by isolated
  // repro; see git history of this file if this ever needs re-litigating.
  out += `export type ${ifaceName} = {\n`;
  for (const c of t.columns) {
    const tsType = pgTypeToTs(c.type);
    // Row shape: a nullable column is always present in a `select('*')`
    // result, just possibly null — so `| null`, never `?`. Optionality
    // (`?`) belongs only on Insert/Update, applied separately below via the
    // Optional<> wrapper in the Tables map.
    out += `  ${c.name}: ${tsType}${c.nullable ? " | null" : ""};\n`;
  }
  out += `};\n\n`;
}

function singularize(tableName) {
  if (tableName.endsWith("_media") || tableName.endsWith("_history")) return tableName;
  if (tableName.endsWith("ies")) return tableName.slice(0, -3) + "y";
  if (tableName.endsWith("s") && !tableName.endsWith("ss")) return tableName.slice(0, -1);
  return tableName;
}

// Database.Tables map + Row/Insert/Update
out += "type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;\n\n";
out += "export type Database = {\n  public: {\n    Tables: {\n";
for (const t of tables) {
  const ifaceName = pascalCase(singularize(t.table_name));
  const generatedKeys = t.columns.filter((c) => c.is_generated).map((c) => `"${c.name}"`);
  const optionalKeys = t.columns
    .filter((c) => !c.is_generated && (c.has_default || c.nullable))
    .map((c) => `"${c.name}"`);
  let base = ifaceName;
  if (generatedKeys.length > 0) base = `Omit<${base}, ${generatedKeys.join(" | ")}>`;
  const insertType = optionalKeys.length > 0 ? `Optional<${base}, ${optionalKeys.join(" | ")}>` : base;
  // Relationships is required by @supabase/postgrest-js's GenericTable —
  // without it, Schema fails to structurally match GenericSchema and every
  // Row/Insert/Update in the client silently degrades to `never`. Populated
  // from each table's actual foreign keys (gen_types.sql) so embedded
  // selects (`.select('*, other_table(...)')`) type-check instead of
  // resolving to SelectQueryError.
  const relationships = (t.foreign_keys ?? [])
    .map(
      (fk) =>
        `{ foreignKeyName: "${fk.foreignKeyName}"; columns: [${fk.columns.map((c) => `"${c}"`).join(", ")}]; isOneToOne: ${fk.isOneToOne}; referencedRelation: "${fk.referencedRelation}"; referencedColumns: [${fk.referencedColumns.map((c) => `"${c}"`).join(", ")}] }`,
    )
    .join(", ");
  out += `      ${t.table_name}: { Row: ${ifaceName}; Insert: ${insertType}; Update: Partial<${insertType}>; Relationships: [${relationships}] };\n`;
}
out += "    };\n";
out += "    Views: Record<string, never>;\n";
// Function signatures aren't introspected (return-type parsing from
// pg_proc is a lot more work than it's worth for a handful of RPCs) —
// hand-listed here to match supabase/migrations/20260101000007_rbac_helpers.sql,
// 20260101000020_employee_profile_fields.sql, 20260101000021_fleet_management.sql,
// 20260101000022_inspection_template_system.sql, and
// 20260101000024_pretrip_workflow.sql. Update this block if those
// signatures change.
out += "    Functions: {\n";
out += "      invite_employee: { Args: { p_company_id: string; p_email: string; p_role_code: UserRoleCode }; Returns: { invitation_id: string; token: string }[] };\n";
out += "      accept_employee_invitation: { Args: { p_token: string }; Returns: string };\n";
out += "      redeem_company_invitation_code: { Args: { p_code: string }; Returns: string };\n";
out += "      reset_employee_invitation: { Args: { p_invitation_id: string }; Returns: { invitation_id: string; token: string }[] };\n";
out += "      is_platform_super_admin: { Args: Record<string, never>; Returns: boolean };\n";
out += "      auth_user_in_company: { Args: { target_company_id: string }; Returns: boolean };\n";
out += "      auth_user_has_role: { Args: { target_company_id: string; roles: UserRoleCode[] }; Returns: boolean };\n";
out += "      auth_user_role_in_company: { Args: { target_company_id: string }; Returns: UserRoleCode | null };\n";
out += "      auth_current_membership_id: { Args: { target_company_id: string }; Returns: string | null };\n";
out += "      set_vehicle_status: { Args: { p_vehicle_id: string; p_new_status: VehicleStatus; p_reason?: string | null }; Returns: void };\n";
out += "      regenerate_vehicle_qr: { Args: { p_vehicle_id: string }; Returns: { qr_id: string; code: string }[] };\n";
out += "      connect_driver_to_vehicle: { Args: { p_vehicle_id: string; p_gps_lat?: number | null; p_gps_lng?: number | null; p_connected_via?: string; p_override_reason?: string | null; p_driver_membership_id?: string | null }; Returns: { assignment_id: string; new_status: VehicleStatus; requires_pre_trip_inspection: boolean; override_applied: boolean }[] };\n";
out += "      create_template_version: { Args: { p_source_template_id: string }; Returns: string };\n";
out += "      reorder_template_items: { Args: { p_template_id: string; p_ordered_item_ids: string[] }; Returns: void };\n";
out += "      submit_inspection: { Args: { p_inspection_id: string; p_signature_data?: string | null; p_gps_lat?: number | null; p_gps_lng?: number | null; p_device_submitted_at?: string | null; p_override_reason?: string | null }; Returns: { new_status: InspectionStatus; override_applied: boolean }[] };\n";
out += "    };\n";
out += `    Enums: { ${enums.map((e) => `${e.name}: ${pascalCase(e.name)}`).join("; ")} };\n`;
out += "    CompositeTypes: Record<string, never>;\n";
out += "  };\n};\n";

writeFileSync(process.argv[4], out);
console.log("wrote", process.argv[4]);
