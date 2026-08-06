import type {
  AiReviewStatus,
  BreakdownStatus,
  CheckResult,
  DamageReviewDecision,
  DefectStatus,
  InspectionStatus,
  InspectionType,
  InvitationStatus,
  NotificationType,
  ProfileStatus,
  Role,
  Severity,
  VehicleStatus,
  WorkOrderStatus,
} from "./domain";

/**
 * Hand-authored Supabase database types, matching the schema laid out in
 * docs/FLEETGUARD_ARCHITECTURE_PLAN.md. This is intentionally structured the
 * same way `supabase gen types typescript` output is (a `Database.public.Tables`
 * map of Row/Insert/Update) so that once real migrations exist, this file can
 * be replaced by the generated one with no call-site changes.
 *
 * Every table is tenant-scoped via `company_id` — see the architecture plan,
 * §3–§4, for the full entity-relationship rationale.
 */

/** Keys that make a field optional on insert (has a DB default or is generated). */
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
type Defaulted<T> = Optional<T, Extract<"id" | "created_at" | "updated_at", keyof T>>;

export interface Company {
  id: string;
  name: string;
  slug: string;
  status: "active" | "suspended";
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string; // matches auth.users.id
  company_id: string;
  role: Role;
  status: ProfileStatus;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Invitation {
  id: string;
  company_id: string;
  email: string;
  role: Role;
  status: InvitationStatus;
  invited_by: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface Vehicle {
  id: string;
  company_id: string;
  unit_number: string;
  vin: string | null;
  make: string | null;
  model: string | null;
  year: number | null;
  status: VehicleStatus;
  odometer: number | null;
  created_at: string;
  updated_at: string;
}

export interface InspectionTemplate {
  id: string;
  company_id: string;
  name: string;
  type: InspectionType;
  version: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InspectionTemplateItem {
  id: string;
  company_id: string;
  template_id: string;
  label: string;
  sort_order: number;
  is_required: boolean;
  created_at: string;
  updated_at: string;
}

export interface Inspection {
  id: string;
  company_id: string;
  vehicle_id: string;
  driver_id: string;
  template_id: string;
  type: InspectionType;
  status: InspectionStatus;
  odometer: number | null;
  gps_lat: number | null;
  gps_lng: number | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InspectionItem {
  id: string;
  company_id: string;
  inspection_id: string;
  template_item_id: string;
  result: CheckResult;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface InspectionMedia {
  id: string;
  company_id: string;
  inspection_id: string;
  storage_path: string;
  captured_at_client: string | null;
  gps_lat: number | null;
  gps_lng: number | null;
  uploaded_at: string;
  created_at: string;
}

export interface Defect {
  id: string;
  company_id: string;
  vehicle_id: string;
  source_type: "inspection" | "mechanical_inspection" | "manual";
  source_id: string | null;
  severity: Severity;
  status: DefectStatus;
  description: string;
  reported_by: string;
  created_at: string;
  updated_at: string;
}

export interface WorkOrder {
  id: string;
  company_id: string;
  vehicle_id: string;
  opened_from: "defect" | "breakdown" | "schedule" | "manual";
  source_id: string | null;
  assigned_mechanic_id: string | null;
  status: WorkOrderStatus;
  summary: string;
  created_at: string;
  updated_at: string;
}

export interface BreakdownReport {
  id: string;
  company_id: string;
  vehicle_id: string;
  driver_id: string;
  status: BreakdownStatus;
  description: string;
  gps_lat: number | null;
  gps_lng: number | null;
  reported_at: string;
  created_at: string;
  updated_at: string;
}

export interface DispatchAssignment {
  id: string;
  company_id: string;
  breakdown_id: string;
  mechanic_id: string;
  dispatched_by: string;
  status: "assigned" | "en_route" | "on_site" | "completed";
  created_at: string;
  updated_at: string;
}

export interface DamageReport {
  id: string;
  company_id: string;
  vehicle_id: string;
  source_type: "inspection" | "breakdown_report" | "manual";
  source_id: string | null;
  reported_by: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface DamageReview {
  id: string;
  company_id: string;
  damage_report_id: string;
  reviewer_id: string;
  decision: DamageReviewDecision;
  rationale: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  company_id: string;
  user_id: string;
  type: NotificationType;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  company_id: string;
  actor_id: string | null;
  actor_role: Role | null;
  action: string;
  entity_type: string;
  entity_id: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

/** Reserved for the future AI-assisted damage detection service — schema
 * only in v1, nothing writes to this table yet. See architecture plan §16. */
export interface AiAnalysisResult {
  id: string;
  company_id: string;
  media_id: string;
  model_name: string;
  model_version: string;
  analysis_type: string;
  result: Record<string, unknown> | null;
  confidence: number | null;
  status: "pending" | "completed" | "failed" | "not_analyzed";
  reviewed_by: string | null;
  review_status: AiReviewStatus;
  reviewed_at: string | null;
  created_at: string;
}

type TableDef<Row> = {
  Row: Row;
  Insert: Defaulted<Row>;
  Update: Partial<Defaulted<Row>>;
};

export interface Database {
  public: {
    Tables: {
      companies: TableDef<Company>;
      profiles: TableDef<Profile>;
      invitations: TableDef<Invitation>;
      vehicles: TableDef<Vehicle>;
      inspection_templates: TableDef<InspectionTemplate>;
      inspection_template_items: TableDef<InspectionTemplateItem>;
      inspections: TableDef<Inspection>;
      inspection_items: TableDef<InspectionItem>;
      inspection_media: TableDef<InspectionMedia>;
      defects: TableDef<Defect>;
      work_orders: TableDef<WorkOrder>;
      breakdown_reports: TableDef<BreakdownReport>;
      dispatch_assignments: TableDef<DispatchAssignment>;
      damage_reports: TableDef<DamageReport>;
      damage_review: TableDef<DamageReview>;
      notifications: TableDef<Notification>;
      audit_logs: TableDef<AuditLog>;
      ai_analysis_results: TableDef<AiAnalysisResult>;
    };
  };
}
