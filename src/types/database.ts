/**
 * Generated from the live Postgres schema (see supabase/migrations/) via
 * scratchpad/gen_types.sql — the same introspection approach
 * `supabase gen types typescript` uses. Regenerate whenever a migration
 * changes table shape; do not hand-edit column lists here.
 */

export type UserRoleCode = "driver" | "mechanic" | "dispatcher" | "supervisor" | "company_admin" | "super_admin";
export type MembershipStatus = "invited" | "pending_approval" | "active" | "suspended" | "terminated" | "rejected";
export type InvitationStatus = "pending" | "accepted" | "revoked" | "expired";
export type ActiveStatus = "active" | "inactive";
export type VehicleType = "street_sweeper" | "support_truck" | "pickup" | "trailer" | "other";
export type TripStatus = "in_progress" | "completed" | "cancelled";
export type InspectionStatus = "in_progress" | "submitted" | "flagged" | "reviewed";
export type CheckResult = "pass" | "fail" | "not_applicable";
export type SeverityLevel = "low" | "medium" | "high" | "critical";
export type DefectSourceType = "inspection" | "mechanical_inspection" | "manual";
export type DefectStatus = "open" | "in_progress" | "resolved" | "deferred";
export type BreakdownStatus = "reported" | "acknowledged" | "dispatched" | "on_site" | "resolved" | "cancelled";
export type DamageSourceType = "inspection" | "breakdown_report" | "manual";
export type DamageReviewDecision = "pending" | "confirmed" | "disputed" | "dismissed";
export type DispatchOutcome = "mechanic_dispatched" | "tow_requested" | "self_resolve" | "no_action_needed";
export type ServiceCallType = "tow" | "mobile_repair" | "fuel_delivery" | "tire_service" | "other";
export type ServiceCallStatus = "requested" | "en_route" | "on_site" | "completed" | "cancelled";
export type WorkOrderSource = "defect" | "breakdown" | "schedule" | "manual";
export type WorkOrderStatus = "open" | "assigned" | "in_progress" | "on_hold" | "completed" | "cancelled";
export type MileageSource = "inspection" | "manual" | "work_order" | "trip";
export type NotificationType = "breakdown_reported" | "mechanic_dispatched" | "work_order_updated" | "damage_review_needed" | "inspection_flagged" | "defect_reported" | "service_call_updated" | "invitation_received" | "approval_needed" | "comment_added";
export type EntityType = "vehicle" | "inspection" | "defect_report" | "breakdown_report" | "damage_report" | "work_order" | "service_call" | "maintenance_record";
export type AiReviewRunStatus = "pending" | "completed" | "failed" | "not_analyzed";
export type AiReviewStatus = "unreviewed" | "confirmed" | "overridden";
export type ShiftType = "day" | "night" | "swing" | "weekend" | "rotating";
export type CdlStatus = "none" | "permit" | "licensed";
export type TrainingStatus = "not_started" | "in_progress" | "completed";
export type DriverOperationalStatus = "active" | "restricted" | "out_of_service";
export type VehicleStatus = "available" | "assigned" | "in_use" | "inspection_required" | "maintenance_due" | "out_of_service" | "breakdown_reported" | "awaiting_repair" | "being_repaired" | "awaiting_parts" | "tow_required" | "retired";
export type FuelType = "diesel" | "gasoline" | "electric" | "hybrid" | "cng" | "propane" | "other";
export type SweeperType = "mechanical_broom" | "regenerative_air" | "vacuum" | "other";
export type InspectionCategory = "pre_trip" | "post_trip" | "mechanical" | "custom";
export type TemplateItemType = "pass_fail_na" | "yes_no" | "numeric" | "text";
export type InspectionCompletionRule = "all_items_required" | "required_items_only";

export type AiDamageFinding = {
  id: string;
  review_id: string;
  company_id: string;
  finding_type: string;
  confidence: number | null;
  bounding_box: Record<string, unknown> | null;
  description: string | null;
  human_confirmed: boolean | null;
  created_at: string;
};

export type AiDamageReview = {
  id: string;
  company_id: string;
  media_id: string;
  model_name: string;
  model_version: string;
  status: AiReviewRunStatus;
  requested_at: string;
  completed_at: string | null;
  summary: string | null;
  overall_confidence: number | null;
  reviewed_by: string | null;
  review_status: AiReviewStatus;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Attachment = {
  id: string;
  company_id: string;
  entity_type: EntityType;
  entity_id: string;
  storage_bucket: string;
  storage_path: string;
  file_name: string;
  content_type: string | null;
  size_bytes: number | null;
  uploaded_by: string | null;
  created_at: string;
  deleted_at: string | null;
};

export type AuditLog = {
  id: string;
  company_id: string | null;
  actor_id: string | null;
  actor_role: UserRoleCode | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type BreakdownReport = {
  id: string;
  company_id: string;
  vehicle_id: string;
  driver_membership_id: string;
  trip_id: string | null;
  status: BreakdownStatus;
  description: string;
  gps_lat: number | null;
  gps_lng: number | null;
  reported_at: string;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
};

export type Comment = {
  id: string;
  company_id: string;
  entity_type: EntityType;
  entity_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Company = {
  id: string;
  name: string;
  slug: string;
  status: ActiveStatus;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
  deleted_at: string | null;
};

export type CompanyInvitationCode = {
  id: string;
  company_id: string;
  code: string;
  default_role_id: string;
  max_uses: number | null;
  use_count: number;
  is_active: boolean;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type CompanyLocation = {
  id: string;
  company_id: string;
  name: string;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string;
  latitude: number | null;
  longitude: number | null;
  is_primary: boolean;
  status: ActiveStatus;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
  deleted_at: string | null;
};

export type DamageReport = {
  id: string;
  company_id: string;
  vehicle_id: string;
  source_type: DamageSourceType;
  source_inspection_id: string | null;
  source_breakdown_id: string | null;
  reported_by: string;
  description: string;
  estimated_cost: number | null;
  decision: DamageReviewDecision;
  decided_by: string | null;
  decided_at: string | null;
  decision_rationale: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
  deleted_at: string | null;
};

export type DefectReport = {
  id: string;
  company_id: string;
  vehicle_id: string;
  source_type: DefectSourceType;
  source_inspection_id: string | null;
  severity: SeverityLevel;
  status: DefectStatus;
  description: string;
  reported_by: string;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
  deleted_at: string | null;
  work_order_id: string | null;
};

export type DispatchDecision = {
  id: string;
  company_id: string;
  breakdown_report_id: string;
  decided_by: string;
  outcome: DispatchOutcome;
  assigned_mechanic_membership_id: string | null;
  notes: string | null;
  decided_at: string;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
};

export type DriverDetail = {
  id: string;
  membership_id: string;
  company_id: string;
  license_number: string | null;
  license_state: string | null;
  license_class: string | null;
  license_expires_on: string | null;
  endorsements: string[];
  medical_cert_expires_on: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  cdl_status: CdlStatus;
  cdl_class: string | null;
  cdl_endorsements: string[];
  approved_vehicle_types: VehicleType[];
  training_status: TrainingStatus;
  training_completed_at: string | null;
  driver_status: DriverOperationalStatus;
};

export type EmployeeDetail = {
  id: string;
  membership_id: string;
  company_id: string;
  employee_number: string | null;
  job_title: string | null;
  home_location_id: string | null;
  hire_date: string | null;
  termination_date: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  shift: ShiftType | null;
  supervisor_membership_id: string | null;
  emergency_contact_relationship: string | null;
};

export type EmployeeInvitation = {
  id: string;
  company_id: string;
  email: string;
  role_id: string;
  status: InvitationStatus;
  token_hash: string;
  invited_by: string;
  accepted_by: string | null;
  accepted_at: string | null;
  revoked_by: string | null;
  revoked_at: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
};

export type InspectionMedia = {
  id: string;
  inspection_id: string;
  response_id: string | null;
  company_id: string;
  storage_bucket: string;
  storage_path: string;
  captured_at_client: string | null;
  gps_lat: number | null;
  gps_lng: number | null;
  uploaded_at: string;
  uploaded_by: string | null;
  created_at: string;
  deleted_at: string | null;
  photo_slot: string | null;
};

export type InspectionResponse = {
  id: string;
  inspection_id: string;
  company_id: string;
  template_item_id: string;
  result: CheckResult | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  numeric_value: number | null;
  text_value: string | null;
  boolean_value: boolean | null;
  severity: SeverityLevel | null;
};

export type InspectionTemplateItem = {
  id: string;
  template_id: string;
  company_id: string | null;
  label: string;
  item_type: TemplateItemType;
  sort_order: number;
  is_required: boolean;
  requires_photo: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  section: string | null;
  instructions: string | null;
  severity: SeverityLevel;
  requires_video: boolean;
  auto_creates_defect: boolean;
  triggers_out_of_service: boolean;
  conditional_parent_item_id: string | null;
  conditional_trigger_value: string | null;
};

export type InspectionTemplate = {
  id: string;
  company_id: string | null;
  category: InspectionCategory;
  name: string;
  version: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
  deleted_at: string | null;
  description: string | null;
  vehicle_type: VehicleType | null;
  effective_date: string;
  completion_rule: InspectionCompletionRule;
  requires_signature: boolean;
  requires_gps: boolean;
  requires_photos: boolean;
  requires_video: boolean;
  allow_supervisor_override: boolean;
  supervisor_override_rules: string | null;
  performed_by_role: UserRoleCode | null;
  custom_type_label: string | null;
  family_id: string;
};

export type Inspection = {
  id: string;
  company_id: string;
  vehicle_id: string;
  template_id: string;
  trip_id: string | null;
  inspector_membership_id: string;
  category: InspectionCategory;
  status: InspectionStatus;
  odometer: number | null;
  engine_hours: number | null;
  gps_lat: number | null;
  gps_lng: number | null;
  started_at: string;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  signature_data: string | null;
  signed_at: string | null;
  device_started_at: string | null;
  device_submitted_at: string | null;
  override_by: string | null;
  override_reason: string | null;
};

export type MaintenanceRecord = {
  id: string;
  company_id: string;
  vehicle_id: string;
  maintenance_type_id: string;
  schedule_id: string | null;
  work_order_id: string | null;
  performed_by_membership_id: string | null;
  performed_at: string;
  odometer: number | null;
  engine_hours: number | null;
  notes: string | null;
  cost: number | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
};

export type MaintenanceSchedule = {
  id: string;
  company_id: string;
  vehicle_id: string;
  maintenance_type_id: string;
  interval_miles: number | null;
  interval_days: number | null;
  interval_engine_hours: number | null;
  last_completed_at: string | null;
  last_completed_odometer: number | null;
  next_due_at: string | null;
  next_due_odometer: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  next_due_engine_hours: number | null;
  last_completed_engine_hours: number | null;
};

export type MaintenanceType = {
  id: string;
  company_id: string | null;
  name: string;
  description: string | null;
  default_interval_miles: number | null;
  default_interval_days: number | null;
  default_interval_engine_hours: number | null;
  status: ActiveStatus;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
};

export type MechanicCertification = {
  id: string;
  membership_id: string;
  company_id: string;
  certification_name: string;
  issuing_organization: string | null;
  issued_on: string | null;
  expires_on: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
};

export type MechanicDetail = {
  id: string;
  membership_id: string;
  company_id: string;
  ase_certified: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  mechanic_employee_id: string | null;
  areas_of_expertise: string[];
  on_call: boolean;
  normal_work_schedule: string | null;
  assigned_service_vehicle_id: string | null;
};

export type MechanicRepairCategory = {
  id: string;
  membership_id: string;
  company_id: string;
  maintenance_type_id: string;
  created_at: string;
  created_by: string | null;
};

export type NotificationPreference = {
  id: string;
  user_id: string;
  company_id: string;
  type: NotificationType;
  in_app_enabled: boolean;
  email_enabled: boolean;
  push_enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: string;
  company_id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  payload: Record<string, unknown>;
  entity_type: EntityType | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
};

export type PlatformAdmin = {
  id: string;
  user_id: string;
  granted_by: string | null;
  granted_at: string;
  revoked_by: string | null;
  revoked_at: string | null;
  notes: string | null;
};

export type RolePermission = {
  id: string;
  role_id: string;
  company_id: string | null;
  permission_code: string;
  created_at: string;
  updated_at: string;
};

export type ServiceCall = {
  id: string;
  company_id: string;
  breakdown_report_id: string | null;
  vehicle_id: string;
  vendor_name: string;
  vendor_phone: string | null;
  service_type: ServiceCallType;
  status: ServiceCallStatus;
  requested_by: string;
  requested_at: string;
  arrived_at: string | null;
  completed_at: string | null;
  cost: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
};

export type Trip = {
  id: string;
  company_id: string;
  vehicle_id: string;
  driver_membership_id: string;
  route_name: string | null;
  status: TripStatus;
  start_odometer: number | null;
  end_odometer: number | null;
  started_at: string;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
};

export type UserCompanyMembership = {
  id: string;
  user_id: string;
  company_id: string;
  role_id: string;
  status: MembershipStatus;
  primary_location_id: string | null;
  invited_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  suspended_by: string | null;
  suspended_at: string | null;
  suspension_reason: string | null;
  terminated_by: string | null;
  terminated_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
};

export type UserProfile = {
  id: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  status: ActiveStatus;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  preferred_name: string | null;
  preferred_language: string;
  timezone: string;
  full_name: string | null;
};

export type UserRole = {
  id: string;
  code: UserRoleCode;
  name: string;
  description: string | null;
  is_system: boolean;
  created_at: string;
  updated_at: string;
};

export type VehicleAssignment = {
  id: string;
  company_id: string;
  vehicle_id: string;
  driver_membership_id: string;
  shift: string | null;
  start_date: string;
  end_date: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  connected_via: string;
  gps_lat: number | null;
  gps_lng: number | null;
  critical_defect_override_by: string | null;
  critical_defect_override_reason: string | null;
};

export type VehicleEngineHourHistory = {
  id: string;
  company_id: string;
  vehicle_id: string;
  engine_hours: number;
  source: MileageSource;
  source_id: string | null;
  recorded_by: string | null;
  recorded_at: string;
};

export type VehicleMileageHistory = {
  id: string;
  company_id: string;
  vehicle_id: string;
  odometer: number;
  source: MileageSource;
  source_id: string | null;
  recorded_by: string | null;
  recorded_at: string;
};

export type VehicleQrCode = {
  id: string;
  company_id: string;
  vehicle_id: string;
  code: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
};

export type VehicleStatusHistory = {
  id: string;
  company_id: string;
  vehicle_id: string;
  previous_status: VehicleStatus | null;
  new_status: VehicleStatus;
  reason: string | null;
  changed_by: string | null;
  changed_at: string;
};

export type Vehicle = {
  id: string;
  company_id: string;
  unit_number: string;
  vin: string | null;
  make: string | null;
  model: string | null;
  year: number | null;
  vehicle_type: VehicleType;
  status: VehicleStatus;
  home_location_id: string | null;
  current_odometer: number | null;
  current_engine_hours: number | null;
  purchase_date: string | null;
  in_service_date: string | null;
  retired_date: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
  deleted_at: string | null;
  license_plate: string | null;
  plate_state: string | null;
  fuel_type: FuelType | null;
  sweeper_type: SweeperType | null;
  assigned_mechanic_membership_id: string | null;
  registration_expiration: string | null;
  insurance_expiration: string | null;
  last_inspection_date: string | null;
  last_service_date: string | null;
  next_service_mileage: number | null;
  next_service_engine_hours: number | null;
  next_service_date: string | null;
  photo_url: string | null;
  notes: string | null;
};

export type WorkOrderLabor = {
  id: string;
  work_order_id: string;
  company_id: string;
  mechanic_membership_id: string;
  description: string | null;
  hours: number;
  hourly_rate: number | null;
  performed_at: string;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
};

export type WorkOrderPart = {
  id: string;
  work_order_id: string;
  company_id: string;
  part_name: string;
  part_number: string | null;
  quantity: number;
  unit_cost: number | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
};

export type WorkOrder = {
  id: string;
  company_id: string;
  vehicle_id: string;
  opened_from: WorkOrderSource;
  source_defect_id: string | null;
  source_breakdown_id: string | null;
  source_maintenance_schedule_id: string | null;
  assigned_mechanic_membership_id: string | null;
  status: WorkOrderStatus;
  summary: string;
  opened_at: string;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
  deleted_at: string | null;
};

type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type Database = {
  public: {
    Tables: {
      ai_damage_findings: { Row: AiDamageFinding; Insert: Optional<AiDamageFinding, "id" | "confidence" | "bounding_box" | "description" | "human_confirmed" | "created_at">; Update: Partial<Optional<AiDamageFinding, "id" | "confidence" | "bounding_box" | "description" | "human_confirmed" | "created_at">>; Relationships: [{ foreignKeyName: "ai_damage_findings_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "ai_damage_findings_review_id_fkey"; columns: ["review_id"]; isOneToOne: false; referencedRelation: "ai_damage_reviews"; referencedColumns: ["id"] }] };
      ai_damage_reviews: { Row: AiDamageReview; Insert: Optional<AiDamageReview, "id" | "status" | "requested_at" | "completed_at" | "summary" | "overall_confidence" | "reviewed_by" | "review_status" | "reviewed_at" | "created_at" | "updated_at">; Update: Partial<Optional<AiDamageReview, "id" | "status" | "requested_at" | "completed_at" | "summary" | "overall_confidence" | "reviewed_by" | "review_status" | "reviewed_at" | "created_at" | "updated_at">>; Relationships: [{ foreignKeyName: "ai_damage_reviews_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "ai_damage_reviews_media_id_fkey"; columns: ["media_id"]; isOneToOne: false; referencedRelation: "inspection_media"; referencedColumns: ["id"] }, { foreignKeyName: "ai_damage_reviews_reviewed_by_fkey"; columns: ["reviewed_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      attachments: { Row: Attachment; Insert: Optional<Attachment, "id" | "content_type" | "size_bytes" | "uploaded_by" | "created_at" | "deleted_at">; Update: Partial<Optional<Attachment, "id" | "content_type" | "size_bytes" | "uploaded_by" | "created_at" | "deleted_at">>; Relationships: [{ foreignKeyName: "attachments_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "attachments_uploaded_by_fkey"; columns: ["uploaded_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      audit_logs: { Row: AuditLog; Insert: Optional<AuditLog, "id" | "company_id" | "actor_id" | "actor_role" | "entity_id" | "before" | "after" | "metadata" | "created_at">; Update: Partial<Optional<AuditLog, "id" | "company_id" | "actor_id" | "actor_role" | "entity_id" | "before" | "after" | "metadata" | "created_at">>; Relationships: [{ foreignKeyName: "audit_logs_actor_id_fkey"; columns: ["actor_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "audit_logs_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }] };
      breakdown_reports: { Row: BreakdownReport; Insert: Optional<BreakdownReport, "id" | "trip_id" | "status" | "gps_lat" | "gps_lng" | "reported_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">; Update: Partial<Optional<BreakdownReport, "id" | "trip_id" | "status" | "gps_lat" | "gps_lng" | "reported_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">>; Relationships: [{ foreignKeyName: "breakdown_reports_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "breakdown_reports_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "breakdown_reports_driver_membership_id_fkey"; columns: ["driver_membership_id"]; isOneToOne: false; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "breakdown_reports_trip_id_fkey"; columns: ["trip_id"]; isOneToOne: false; referencedRelation: "trips"; referencedColumns: ["id"] }, { foreignKeyName: "breakdown_reports_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "breakdown_reports_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      comments: { Row: Comment; Insert: Optional<Comment, "id" | "created_at" | "updated_at" | "deleted_at">; Update: Partial<Optional<Comment, "id" | "created_at" | "updated_at" | "deleted_at">>; Relationships: [{ foreignKeyName: "comments_author_id_fkey"; columns: ["author_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "comments_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }] };
      companies: { Row: Company; Insert: Optional<Company, "id" | "status" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at">; Update: Partial<Optional<Company, "id" | "status" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at">>; Relationships: [{ foreignKeyName: "companies_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "companies_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      company_invitation_codes: { Row: CompanyInvitationCode; Insert: Optional<CompanyInvitationCode, "id" | "code" | "max_uses" | "use_count" | "is_active" | "expires_at" | "created_by" | "created_at" | "updated_at">; Update: Partial<Optional<CompanyInvitationCode, "id" | "code" | "max_uses" | "use_count" | "is_active" | "expires_at" | "created_by" | "created_at" | "updated_at">>; Relationships: [{ foreignKeyName: "company_invitation_codes_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "company_invitation_codes_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "company_invitation_codes_default_role_id_fkey"; columns: ["default_role_id"]; isOneToOne: false; referencedRelation: "user_roles"; referencedColumns: ["id"] }] };
      company_locations: { Row: CompanyLocation; Insert: Optional<CompanyLocation, "id" | "address_line1" | "address_line2" | "city" | "state" | "postal_code" | "country" | "latitude" | "longitude" | "is_primary" | "status" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at">; Update: Partial<Optional<CompanyLocation, "id" | "address_line1" | "address_line2" | "city" | "state" | "postal_code" | "country" | "latitude" | "longitude" | "is_primary" | "status" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at">>; Relationships: [{ foreignKeyName: "company_locations_company_id_fkey"; columns: ["company_id"]; isOneToOne: true; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "company_locations_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "company_locations_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      damage_reports: { Row: DamageReport; Insert: Optional<DamageReport, "id" | "source_type" | "source_inspection_id" | "source_breakdown_id" | "estimated_cost" | "decision" | "decided_by" | "decided_at" | "decision_rationale" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at">; Update: Partial<Optional<DamageReport, "id" | "source_type" | "source_inspection_id" | "source_breakdown_id" | "estimated_cost" | "decision" | "decided_by" | "decided_at" | "decision_rationale" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at">>; Relationships: [{ foreignKeyName: "damage_reports_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "damage_reports_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "damage_reports_decided_by_fkey"; columns: ["decided_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "damage_reports_reported_by_fkey"; columns: ["reported_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "damage_reports_source_breakdown_id_fkey"; columns: ["source_breakdown_id"]; isOneToOne: false; referencedRelation: "breakdown_reports"; referencedColumns: ["id"] }, { foreignKeyName: "damage_reports_source_inspection_id_fkey"; columns: ["source_inspection_id"]; isOneToOne: false; referencedRelation: "inspections"; referencedColumns: ["id"] }, { foreignKeyName: "damage_reports_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "damage_reports_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      defect_reports: { Row: DefectReport; Insert: Optional<DefectReport, "id" | "source_type" | "source_inspection_id" | "severity" | "status" | "resolved_by" | "resolved_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at" | "work_order_id">; Update: Partial<Optional<DefectReport, "id" | "source_type" | "source_inspection_id" | "severity" | "status" | "resolved_by" | "resolved_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at" | "work_order_id">>; Relationships: [{ foreignKeyName: "defect_reports_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "defect_reports_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "defect_reports_reported_by_fkey"; columns: ["reported_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "defect_reports_resolved_by_fkey"; columns: ["resolved_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "defect_reports_source_inspection_id_fkey"; columns: ["source_inspection_id"]; isOneToOne: false; referencedRelation: "inspections"; referencedColumns: ["id"] }, { foreignKeyName: "defect_reports_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "defect_reports_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }, { foreignKeyName: "defect_reports_work_order_id_fkey"; columns: ["work_order_id"]; isOneToOne: false; referencedRelation: "work_orders"; referencedColumns: ["id"] }] };
      dispatch_decisions: { Row: DispatchDecision; Insert: Optional<DispatchDecision, "id" | "assigned_mechanic_membership_id" | "notes" | "decided_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">; Update: Partial<Optional<DispatchDecision, "id" | "assigned_mechanic_membership_id" | "notes" | "decided_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">>; Relationships: [{ foreignKeyName: "dispatch_decisions_assigned_mechanic_membership_id_fkey"; columns: ["assigned_mechanic_membership_id"]; isOneToOne: false; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "dispatch_decisions_breakdown_report_id_fkey"; columns: ["breakdown_report_id"]; isOneToOne: false; referencedRelation: "breakdown_reports"; referencedColumns: ["id"] }, { foreignKeyName: "dispatch_decisions_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "dispatch_decisions_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "dispatch_decisions_decided_by_fkey"; columns: ["decided_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "dispatch_decisions_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      driver_details: { Row: DriverDetail; Insert: Optional<DriverDetail, "id" | "license_number" | "license_state" | "license_class" | "license_expires_on" | "endorsements" | "medical_cert_expires_on" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "cdl_status" | "cdl_class" | "cdl_endorsements" | "approved_vehicle_types" | "training_status" | "training_completed_at" | "driver_status">; Update: Partial<Optional<DriverDetail, "id" | "license_number" | "license_state" | "license_class" | "license_expires_on" | "endorsements" | "medical_cert_expires_on" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "cdl_status" | "cdl_class" | "cdl_endorsements" | "approved_vehicle_types" | "training_status" | "training_completed_at" | "driver_status">>; Relationships: [{ foreignKeyName: "driver_details_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "driver_details_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "driver_details_membership_id_fkey"; columns: ["membership_id"]; isOneToOne: true; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "driver_details_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      employee_details: { Row: EmployeeDetail; Insert: Optional<EmployeeDetail, "id" | "employee_number" | "job_title" | "home_location_id" | "hire_date" | "termination_date" | "emergency_contact_name" | "emergency_contact_phone" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "shift" | "supervisor_membership_id" | "emergency_contact_relationship">; Update: Partial<Optional<EmployeeDetail, "id" | "employee_number" | "job_title" | "home_location_id" | "hire_date" | "termination_date" | "emergency_contact_name" | "emergency_contact_phone" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "shift" | "supervisor_membership_id" | "emergency_contact_relationship">>; Relationships: [{ foreignKeyName: "employee_details_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "employee_details_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "employee_details_home_location_id_fkey"; columns: ["home_location_id"]; isOneToOne: false; referencedRelation: "company_locations"; referencedColumns: ["id"] }, { foreignKeyName: "employee_details_membership_id_fkey"; columns: ["membership_id"]; isOneToOne: true; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "employee_details_supervisor_membership_id_fkey"; columns: ["supervisor_membership_id"]; isOneToOne: false; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "employee_details_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      employee_invitations: { Row: EmployeeInvitation; Insert: Optional<EmployeeInvitation, "id" | "status" | "accepted_by" | "accepted_at" | "revoked_by" | "revoked_at" | "expires_at" | "created_at" | "updated_at">; Update: Partial<Optional<EmployeeInvitation, "id" | "status" | "accepted_by" | "accepted_at" | "revoked_by" | "revoked_at" | "expires_at" | "created_at" | "updated_at">>; Relationships: [{ foreignKeyName: "employee_invitations_accepted_by_fkey"; columns: ["accepted_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "employee_invitations_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "employee_invitations_invited_by_fkey"; columns: ["invited_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "employee_invitations_revoked_by_fkey"; columns: ["revoked_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "employee_invitations_role_id_fkey"; columns: ["role_id"]; isOneToOne: false; referencedRelation: "user_roles"; referencedColumns: ["id"] }] };
      inspection_media: { Row: InspectionMedia; Insert: Optional<InspectionMedia, "id" | "response_id" | "storage_bucket" | "captured_at_client" | "gps_lat" | "gps_lng" | "uploaded_at" | "uploaded_by" | "created_at" | "deleted_at" | "photo_slot">; Update: Partial<Optional<InspectionMedia, "id" | "response_id" | "storage_bucket" | "captured_at_client" | "gps_lat" | "gps_lng" | "uploaded_at" | "uploaded_by" | "created_at" | "deleted_at" | "photo_slot">>; Relationships: [{ foreignKeyName: "inspection_media_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_media_inspection_id_fkey"; columns: ["inspection_id"]; isOneToOne: false; referencedRelation: "inspections"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_media_response_id_fkey"; columns: ["response_id"]; isOneToOne: false; referencedRelation: "inspection_responses"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_media_uploaded_by_fkey"; columns: ["uploaded_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      inspection_responses: { Row: InspectionResponse; Insert: Optional<InspectionResponse, "id" | "result" | "notes" | "created_at" | "updated_at" | "created_by" | "updated_by" | "numeric_value" | "text_value" | "boolean_value" | "severity">; Update: Partial<Optional<InspectionResponse, "id" | "result" | "notes" | "created_at" | "updated_at" | "created_by" | "updated_by" | "numeric_value" | "text_value" | "boolean_value" | "severity">>; Relationships: [{ foreignKeyName: "inspection_responses_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_responses_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_responses_inspection_id_fkey"; columns: ["inspection_id"]; isOneToOne: false; referencedRelation: "inspections"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_responses_template_item_id_fkey"; columns: ["template_item_id"]; isOneToOne: false; referencedRelation: "inspection_template_items"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_responses_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      inspection_template_items: { Row: InspectionTemplateItem; Insert: Optional<InspectionTemplateItem, "id" | "company_id" | "item_type" | "sort_order" | "is_required" | "requires_photo" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "section" | "instructions" | "severity" | "requires_video" | "auto_creates_defect" | "triggers_out_of_service" | "conditional_parent_item_id" | "conditional_trigger_value">; Update: Partial<Optional<InspectionTemplateItem, "id" | "company_id" | "item_type" | "sort_order" | "is_required" | "requires_photo" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "section" | "instructions" | "severity" | "requires_video" | "auto_creates_defect" | "triggers_out_of_service" | "conditional_parent_item_id" | "conditional_trigger_value">>; Relationships: [{ foreignKeyName: "inspection_template_items_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_template_items_conditional_parent_item_id_fkey"; columns: ["conditional_parent_item_id"]; isOneToOne: false; referencedRelation: "inspection_template_items"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_template_items_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_template_items_template_id_fkey"; columns: ["template_id"]; isOneToOne: false; referencedRelation: "inspection_templates"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_template_items_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      inspection_templates: { Row: InspectionTemplate; Insert: Optional<InspectionTemplate, "id" | "company_id" | "version" | "is_active" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at" | "description" | "vehicle_type" | "effective_date" | "completion_rule" | "requires_signature" | "requires_gps" | "requires_photos" | "requires_video" | "allow_supervisor_override" | "supervisor_override_rules" | "performed_by_role" | "custom_type_label" | "family_id">; Update: Partial<Optional<InspectionTemplate, "id" | "company_id" | "version" | "is_active" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at" | "description" | "vehicle_type" | "effective_date" | "completion_rule" | "requires_signature" | "requires_gps" | "requires_photos" | "requires_video" | "allow_supervisor_override" | "supervisor_override_rules" | "performed_by_role" | "custom_type_label" | "family_id">>; Relationships: [{ foreignKeyName: "inspection_templates_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_templates_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "inspection_templates_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      inspections: { Row: Inspection; Insert: Optional<Inspection, "id" | "trip_id" | "status" | "odometer" | "engine_hours" | "gps_lat" | "gps_lng" | "started_at" | "submitted_at" | "reviewed_by" | "reviewed_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "signature_data" | "signed_at" | "device_started_at" | "device_submitted_at" | "override_by" | "override_reason">; Update: Partial<Optional<Inspection, "id" | "trip_id" | "status" | "odometer" | "engine_hours" | "gps_lat" | "gps_lng" | "started_at" | "submitted_at" | "reviewed_by" | "reviewed_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "signature_data" | "signed_at" | "device_started_at" | "device_submitted_at" | "override_by" | "override_reason">>; Relationships: [{ foreignKeyName: "inspections_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "inspections_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "inspections_inspector_membership_id_fkey"; columns: ["inspector_membership_id"]; isOneToOne: false; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "inspections_override_by_fkey"; columns: ["override_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "inspections_reviewed_by_fkey"; columns: ["reviewed_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "inspections_template_id_fkey"; columns: ["template_id"]; isOneToOne: false; referencedRelation: "inspection_templates"; referencedColumns: ["id"] }, { foreignKeyName: "inspections_trip_id_fkey"; columns: ["trip_id"]; isOneToOne: false; referencedRelation: "trips"; referencedColumns: ["id"] }, { foreignKeyName: "inspections_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "inspections_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      maintenance_records: { Row: MaintenanceRecord; Insert: Optional<MaintenanceRecord, "id" | "schedule_id" | "work_order_id" | "performed_by_membership_id" | "performed_at" | "odometer" | "engine_hours" | "notes" | "cost" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">; Update: Partial<Optional<MaintenanceRecord, "id" | "schedule_id" | "work_order_id" | "performed_by_membership_id" | "performed_at" | "odometer" | "engine_hours" | "notes" | "cost" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">>; Relationships: [{ foreignKeyName: "maintenance_records_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_records_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_records_maintenance_type_id_fkey"; columns: ["maintenance_type_id"]; isOneToOne: false; referencedRelation: "maintenance_types"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_records_performed_by_membership_id_fkey"; columns: ["performed_by_membership_id"]; isOneToOne: false; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_records_schedule_id_fkey"; columns: ["schedule_id"]; isOneToOne: false; referencedRelation: "maintenance_schedules"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_records_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_records_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_records_work_order_id_fkey"; columns: ["work_order_id"]; isOneToOne: false; referencedRelation: "work_orders"; referencedColumns: ["id"] }] };
      maintenance_schedules: { Row: MaintenanceSchedule; Insert: Optional<MaintenanceSchedule, "id" | "interval_miles" | "interval_days" | "interval_engine_hours" | "last_completed_at" | "last_completed_odometer" | "next_due_at" | "next_due_odometer" | "is_active" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "next_due_engine_hours" | "last_completed_engine_hours">; Update: Partial<Optional<MaintenanceSchedule, "id" | "interval_miles" | "interval_days" | "interval_engine_hours" | "last_completed_at" | "last_completed_odometer" | "next_due_at" | "next_due_odometer" | "is_active" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "next_due_engine_hours" | "last_completed_engine_hours">>; Relationships: [{ foreignKeyName: "maintenance_schedules_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_schedules_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_schedules_maintenance_type_id_fkey"; columns: ["maintenance_type_id"]; isOneToOne: false; referencedRelation: "maintenance_types"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_schedules_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_schedules_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      maintenance_types: { Row: MaintenanceType; Insert: Optional<MaintenanceType, "id" | "company_id" | "description" | "default_interval_miles" | "default_interval_days" | "default_interval_engine_hours" | "status" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">; Update: Partial<Optional<MaintenanceType, "id" | "company_id" | "description" | "default_interval_miles" | "default_interval_days" | "default_interval_engine_hours" | "status" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">>; Relationships: [{ foreignKeyName: "maintenance_types_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_types_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "maintenance_types_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      mechanic_certifications: { Row: MechanicCertification; Insert: Optional<MechanicCertification, "id" | "issuing_organization" | "issued_on" | "expires_on" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">; Update: Partial<Optional<MechanicCertification, "id" | "issuing_organization" | "issued_on" | "expires_on" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">>; Relationships: [{ foreignKeyName: "mechanic_certifications_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "mechanic_certifications_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "mechanic_certifications_membership_id_fkey"; columns: ["membership_id"]; isOneToOne: false; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "mechanic_certifications_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      mechanic_details: { Row: MechanicDetail; Insert: Optional<MechanicDetail, "id" | "ase_certified" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "mechanic_employee_id" | "areas_of_expertise" | "on_call" | "normal_work_schedule" | "assigned_service_vehicle_id">; Update: Partial<Optional<MechanicDetail, "id" | "ase_certified" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "mechanic_employee_id" | "areas_of_expertise" | "on_call" | "normal_work_schedule" | "assigned_service_vehicle_id">>; Relationships: [{ foreignKeyName: "mechanic_details_assigned_service_vehicle_id_fkey"; columns: ["assigned_service_vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }, { foreignKeyName: "mechanic_details_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "mechanic_details_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "mechanic_details_membership_id_fkey"; columns: ["membership_id"]; isOneToOne: true; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "mechanic_details_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      mechanic_repair_categories: { Row: MechanicRepairCategory; Insert: Optional<MechanicRepairCategory, "id" | "created_at" | "created_by">; Update: Partial<Optional<MechanicRepairCategory, "id" | "created_at" | "created_by">>; Relationships: [{ foreignKeyName: "mechanic_repair_categories_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "mechanic_repair_categories_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "mechanic_repair_categories_maintenance_type_id_fkey"; columns: ["maintenance_type_id"]; isOneToOne: false; referencedRelation: "maintenance_types"; referencedColumns: ["id"] }, { foreignKeyName: "mechanic_repair_categories_membership_id_fkey"; columns: ["membership_id"]; isOneToOne: false; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }] };
      notification_preferences: { Row: NotificationPreference; Insert: Optional<NotificationPreference, "id" | "in_app_enabled" | "email_enabled" | "push_enabled" | "created_at" | "updated_at">; Update: Partial<Optional<NotificationPreference, "id" | "in_app_enabled" | "email_enabled" | "push_enabled" | "created_at" | "updated_at">>; Relationships: [{ foreignKeyName: "notification_preferences_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "notification_preferences_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      notifications: { Row: Notification; Insert: Optional<Notification, "id" | "body" | "payload" | "entity_type" | "entity_id" | "read_at" | "created_at">; Update: Partial<Optional<Notification, "id" | "body" | "payload" | "entity_type" | "entity_id" | "read_at" | "created_at">>; Relationships: [{ foreignKeyName: "notifications_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "notifications_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      platform_admins: { Row: PlatformAdmin; Insert: Optional<PlatformAdmin, "id" | "granted_by" | "granted_at" | "revoked_by" | "revoked_at" | "notes">; Update: Partial<Optional<PlatformAdmin, "id" | "granted_by" | "granted_at" | "revoked_by" | "revoked_at" | "notes">>; Relationships: [{ foreignKeyName: "platform_admins_granted_by_fkey"; columns: ["granted_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "platform_admins_revoked_by_fkey"; columns: ["revoked_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "platform_admins_user_id_fkey"; columns: ["user_id"]; isOneToOne: true; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      role_permissions: { Row: RolePermission; Insert: Optional<RolePermission, "id" | "company_id" | "created_at" | "updated_at">; Update: Partial<Optional<RolePermission, "id" | "company_id" | "created_at" | "updated_at">>; Relationships: [{ foreignKeyName: "role_permissions_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "role_permissions_role_id_fkey"; columns: ["role_id"]; isOneToOne: false; referencedRelation: "user_roles"; referencedColumns: ["id"] }] };
      service_calls: { Row: ServiceCall; Insert: Optional<ServiceCall, "id" | "breakdown_report_id" | "vendor_phone" | "status" | "requested_at" | "arrived_at" | "completed_at" | "cost" | "notes" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">; Update: Partial<Optional<ServiceCall, "id" | "breakdown_report_id" | "vendor_phone" | "status" | "requested_at" | "arrived_at" | "completed_at" | "cost" | "notes" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">>; Relationships: [{ foreignKeyName: "service_calls_breakdown_report_id_fkey"; columns: ["breakdown_report_id"]; isOneToOne: false; referencedRelation: "breakdown_reports"; referencedColumns: ["id"] }, { foreignKeyName: "service_calls_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "service_calls_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "service_calls_requested_by_fkey"; columns: ["requested_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "service_calls_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "service_calls_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      trips: { Row: Trip; Insert: Optional<Trip, "id" | "route_name" | "status" | "start_odometer" | "end_odometer" | "started_at" | "ended_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">; Update: Partial<Optional<Trip, "id" | "route_name" | "status" | "start_odometer" | "end_odometer" | "started_at" | "ended_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">>; Relationships: [{ foreignKeyName: "trips_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "trips_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "trips_driver_membership_id_fkey"; columns: ["driver_membership_id"]; isOneToOne: true; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "trips_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "trips_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      user_company_memberships: { Row: UserCompanyMembership; Insert: Optional<UserCompanyMembership, "id" | "status" | "primary_location_id" | "invited_by" | "approved_by" | "approved_at" | "suspended_by" | "suspended_at" | "suspension_reason" | "terminated_by" | "terminated_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">; Update: Partial<Optional<UserCompanyMembership, "id" | "status" | "primary_location_id" | "invited_by" | "approved_by" | "approved_at" | "suspended_by" | "suspended_at" | "suspension_reason" | "terminated_by" | "terminated_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">>; Relationships: [{ foreignKeyName: "user_company_memberships_approved_by_fkey"; columns: ["approved_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "user_company_memberships_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "user_company_memberships_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "user_company_memberships_invited_by_fkey"; columns: ["invited_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "user_company_memberships_primary_location_id_fkey"; columns: ["primary_location_id"]; isOneToOne: false; referencedRelation: "company_locations"; referencedColumns: ["id"] }, { foreignKeyName: "user_company_memberships_role_id_fkey"; columns: ["role_id"]; isOneToOne: false; referencedRelation: "user_roles"; referencedColumns: ["id"] }, { foreignKeyName: "user_company_memberships_suspended_by_fkey"; columns: ["suspended_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "user_company_memberships_terminated_by_fkey"; columns: ["terminated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "user_company_memberships_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "user_company_memberships_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      user_profiles: { Row: UserProfile; Insert: Optional<Omit<UserProfile, "full_name">, "phone" | "avatar_url" | "status" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "middle_name" | "preferred_name" | "preferred_language" | "timezone">; Update: Partial<Optional<Omit<UserProfile, "full_name">, "phone" | "avatar_url" | "status" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "middle_name" | "preferred_name" | "preferred_language" | "timezone">>; Relationships: [{ foreignKeyName: "user_profiles_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "user_profiles_id_fkey"; columns: ["id"]; isOneToOne: true; referencedRelation: "users"; referencedColumns: ["id"] }, { foreignKeyName: "user_profiles_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      user_roles: { Row: UserRole; Insert: Optional<UserRole, "id" | "description" | "is_system" | "created_at" | "updated_at">; Update: Partial<Optional<UserRole, "id" | "description" | "is_system" | "created_at" | "updated_at">>; Relationships: [] };
      vehicle_assignments: { Row: VehicleAssignment; Insert: Optional<VehicleAssignment, "id" | "shift" | "start_date" | "end_date" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "connected_via" | "gps_lat" | "gps_lng" | "critical_defect_override_by" | "critical_defect_override_reason">; Update: Partial<Optional<VehicleAssignment, "id" | "shift" | "start_date" | "end_date" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at" | "connected_via" | "gps_lat" | "gps_lng" | "critical_defect_override_by" | "critical_defect_override_reason">>; Relationships: [{ foreignKeyName: "vehicle_assignments_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_assignments_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_assignments_critical_defect_override_by_fkey"; columns: ["critical_defect_override_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_assignments_driver_membership_id_fkey"; columns: ["driver_membership_id"]; isOneToOne: true; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_assignments_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_assignments_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: true; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      vehicle_engine_hour_history: { Row: VehicleEngineHourHistory; Insert: Optional<VehicleEngineHourHistory, "id" | "source_id" | "recorded_by" | "recorded_at">; Update: Partial<Optional<VehicleEngineHourHistory, "id" | "source_id" | "recorded_by" | "recorded_at">>; Relationships: [{ foreignKeyName: "vehicle_engine_hour_history_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_engine_hour_history_recorded_by_fkey"; columns: ["recorded_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_engine_hour_history_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      vehicle_mileage_history: { Row: VehicleMileageHistory; Insert: Optional<VehicleMileageHistory, "id" | "source_id" | "recorded_by" | "recorded_at">; Update: Partial<Optional<VehicleMileageHistory, "id" | "source_id" | "recorded_by" | "recorded_at">>; Relationships: [{ foreignKeyName: "vehicle_mileage_history_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_mileage_history_recorded_by_fkey"; columns: ["recorded_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_mileage_history_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      vehicle_qr_codes: { Row: VehicleQrCode; Insert: Optional<VehicleQrCode, "id" | "code" | "is_active" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">; Update: Partial<Optional<VehicleQrCode, "id" | "code" | "is_active" | "created_at" | "updated_at" | "created_by" | "updated_by" | "deleted_at">>; Relationships: [{ foreignKeyName: "vehicle_qr_codes_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_qr_codes_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_qr_codes_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_qr_codes_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: true; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      vehicle_status_history: { Row: VehicleStatusHistory; Insert: Optional<VehicleStatusHistory, "id" | "previous_status" | "reason" | "changed_by" | "changed_at">; Update: Partial<Optional<VehicleStatusHistory, "id" | "previous_status" | "reason" | "changed_by" | "changed_at">>; Relationships: [{ foreignKeyName: "vehicle_status_history_changed_by_fkey"; columns: ["changed_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_status_history_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "vehicle_status_history_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
      vehicles: { Row: Vehicle; Insert: Optional<Vehicle, "id" | "vin" | "make" | "model" | "year" | "vehicle_type" | "status" | "home_location_id" | "current_odometer" | "current_engine_hours" | "purchase_date" | "in_service_date" | "retired_date" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at" | "license_plate" | "plate_state" | "fuel_type" | "sweeper_type" | "assigned_mechanic_membership_id" | "registration_expiration" | "insurance_expiration" | "last_inspection_date" | "last_service_date" | "next_service_mileage" | "next_service_engine_hours" | "next_service_date" | "photo_url" | "notes">; Update: Partial<Optional<Vehicle, "id" | "vin" | "make" | "model" | "year" | "vehicle_type" | "status" | "home_location_id" | "current_odometer" | "current_engine_hours" | "purchase_date" | "in_service_date" | "retired_date" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at" | "license_plate" | "plate_state" | "fuel_type" | "sweeper_type" | "assigned_mechanic_membership_id" | "registration_expiration" | "insurance_expiration" | "last_inspection_date" | "last_service_date" | "next_service_mileage" | "next_service_engine_hours" | "next_service_date" | "photo_url" | "notes">>; Relationships: [{ foreignKeyName: "vehicles_assigned_mechanic_membership_id_fkey"; columns: ["assigned_mechanic_membership_id"]; isOneToOne: false; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "vehicles_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "vehicles_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "vehicles_home_location_id_fkey"; columns: ["home_location_id"]; isOneToOne: false; referencedRelation: "company_locations"; referencedColumns: ["id"] }, { foreignKeyName: "vehicles_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }] };
      work_order_labor: { Row: WorkOrderLabor; Insert: Optional<WorkOrderLabor, "id" | "description" | "hourly_rate" | "performed_at" | "created_at" | "updated_at" | "created_by" | "updated_by">; Update: Partial<Optional<WorkOrderLabor, "id" | "description" | "hourly_rate" | "performed_at" | "created_at" | "updated_at" | "created_by" | "updated_by">>; Relationships: [{ foreignKeyName: "work_order_labor_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "work_order_labor_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "work_order_labor_mechanic_membership_id_fkey"; columns: ["mechanic_membership_id"]; isOneToOne: false; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "work_order_labor_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "work_order_labor_work_order_id_fkey"; columns: ["work_order_id"]; isOneToOne: false; referencedRelation: "work_orders"; referencedColumns: ["id"] }] };
      work_order_parts: { Row: WorkOrderPart; Insert: Optional<WorkOrderPart, "id" | "part_number" | "quantity" | "unit_cost" | "created_at" | "updated_at" | "created_by" | "updated_by">; Update: Partial<Optional<WorkOrderPart, "id" | "part_number" | "quantity" | "unit_cost" | "created_at" | "updated_at" | "created_by" | "updated_by">>; Relationships: [{ foreignKeyName: "work_order_parts_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "work_order_parts_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "work_order_parts_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "work_order_parts_work_order_id_fkey"; columns: ["work_order_id"]; isOneToOne: false; referencedRelation: "work_orders"; referencedColumns: ["id"] }] };
      work_orders: { Row: WorkOrder; Insert: Optional<WorkOrder, "id" | "opened_from" | "source_defect_id" | "source_breakdown_id" | "source_maintenance_schedule_id" | "assigned_mechanic_membership_id" | "status" | "opened_at" | "closed_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at">; Update: Partial<Optional<WorkOrder, "id" | "opened_from" | "source_defect_id" | "source_breakdown_id" | "source_maintenance_schedule_id" | "assigned_mechanic_membership_id" | "status" | "opened_at" | "closed_at" | "created_at" | "updated_at" | "created_by" | "updated_by" | "archived_at" | "deleted_at">>; Relationships: [{ foreignKeyName: "work_orders_assigned_mechanic_membership_id_fkey"; columns: ["assigned_mechanic_membership_id"]; isOneToOne: false; referencedRelation: "user_company_memberships"; referencedColumns: ["id"] }, { foreignKeyName: "work_orders_company_id_fkey"; columns: ["company_id"]; isOneToOne: false; referencedRelation: "companies"; referencedColumns: ["id"] }, { foreignKeyName: "work_orders_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "work_orders_source_breakdown_id_fkey"; columns: ["source_breakdown_id"]; isOneToOne: false; referencedRelation: "breakdown_reports"; referencedColumns: ["id"] }, { foreignKeyName: "work_orders_source_defect_id_fkey"; columns: ["source_defect_id"]; isOneToOne: false; referencedRelation: "defect_reports"; referencedColumns: ["id"] }, { foreignKeyName: "work_orders_source_maintenance_schedule_id_fkey"; columns: ["source_maintenance_schedule_id"]; isOneToOne: false; referencedRelation: "maintenance_schedules"; referencedColumns: ["id"] }, { foreignKeyName: "work_orders_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] }, { foreignKeyName: "work_orders_vehicle_id_fkey"; columns: ["vehicle_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id"] }] };
    };
    Views: Record<string, never>;
    Functions: {
      invite_employee: { Args: { p_company_id: string; p_email: string; p_role_code: UserRoleCode }; Returns: { invitation_id: string; token: string }[] };
      accept_employee_invitation: { Args: { p_token: string }; Returns: string };
      redeem_company_invitation_code: { Args: { p_code: string }; Returns: string };
      reset_employee_invitation: { Args: { p_invitation_id: string }; Returns: { invitation_id: string; token: string }[] };
      is_platform_super_admin: { Args: Record<string, never>; Returns: boolean };
      auth_user_in_company: { Args: { target_company_id: string }; Returns: boolean };
      auth_user_has_role: { Args: { target_company_id: string; roles: UserRoleCode[] }; Returns: boolean };
      auth_user_role_in_company: { Args: { target_company_id: string }; Returns: UserRoleCode | null };
      auth_current_membership_id: { Args: { target_company_id: string }; Returns: string | null };
      set_vehicle_status: { Args: { p_vehicle_id: string; p_new_status: VehicleStatus; p_reason?: string | null }; Returns: void };
      regenerate_vehicle_qr: { Args: { p_vehicle_id: string }; Returns: { qr_id: string; code: string }[] };
      connect_driver_to_vehicle: { Args: { p_vehicle_id: string; p_gps_lat?: number | null; p_gps_lng?: number | null; p_connected_via?: string; p_override_reason?: string | null; p_driver_membership_id?: string | null }; Returns: { assignment_id: string; new_status: VehicleStatus; requires_pre_trip_inspection: boolean; override_applied: boolean }[] };
      create_template_version: { Args: { p_source_template_id: string }; Returns: string };
      reorder_template_items: { Args: { p_template_id: string; p_ordered_item_ids: string[] }; Returns: void };
      submit_inspection: { Args: { p_inspection_id: string; p_signature_data?: string | null; p_gps_lat?: number | null; p_gps_lng?: number | null; p_device_submitted_at?: string | null; p_override_reason?: string | null }; Returns: { new_status: InspectionStatus; override_applied: boolean }[] };
    };
    Enums: { user_role_code: UserRoleCode; membership_status: MembershipStatus; invitation_status: InvitationStatus; active_status: ActiveStatus; vehicle_type: VehicleType; trip_status: TripStatus; inspection_status: InspectionStatus; check_result: CheckResult; severity_level: SeverityLevel; defect_source_type: DefectSourceType; defect_status: DefectStatus; breakdown_status: BreakdownStatus; damage_source_type: DamageSourceType; damage_review_decision: DamageReviewDecision; dispatch_outcome: DispatchOutcome; service_call_type: ServiceCallType; service_call_status: ServiceCallStatus; work_order_source: WorkOrderSource; work_order_status: WorkOrderStatus; mileage_source: MileageSource; notification_type: NotificationType; entity_type: EntityType; ai_review_run_status: AiReviewRunStatus; ai_review_status: AiReviewStatus; shift_type: ShiftType; cdl_status: CdlStatus; training_status: TrainingStatus; driver_operational_status: DriverOperationalStatus; vehicle_status: VehicleStatus; fuel_type: FuelType; sweeper_type: SweeperType; inspection_category: InspectionCategory; template_item_type: TemplateItemType; inspection_completion_rule: InspectionCompletionRule };
    CompositeTypes: Record<string, never>;
  };
};
