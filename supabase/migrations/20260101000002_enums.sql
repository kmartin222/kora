-- Enumerated types. Postgres enums give us a real constraint (invalid values
-- are rejected at the type level, not just by a CHECK someone can forget to
-- update) plus a stable, reviewable list of every valid state in the system.

-- Company-membership role. 'super_admin' exists here for labeling/display
-- only — actual platform-admin authority is granted exclusively through the
-- separate `platform_admins` table (see 20260101000005_identity.sql), never
-- by holding this role on a company membership.
create type user_role_code as enum (
  'driver',
  'mechanic',
  'dispatcher',
  'supervisor',
  'company_admin',
  'super_admin'
);

-- Lifecycle of a user's membership in one company. A user is never "in" a
-- company without an explicit row here in one of these states.
create type membership_status as enum (
  'invited',          -- admin sent an invitation, not yet accepted
  'pending_approval', -- user redeemed a company invitation code, awaiting admin approval
  'active',
  'suspended',
  'terminated',
  'rejected'          -- pending_approval request was declined
);

create type invitation_status as enum ('pending', 'accepted', 'revoked', 'expired');

create type active_status as enum ('active', 'inactive');

create type vehicle_type as enum ('street_sweeper', 'support_truck', 'pickup', 'trailer', 'other');
create type vehicle_status as enum ('active', 'in_shop', 'out_of_service', 'retired');

create type trip_status as enum ('in_progress', 'completed', 'cancelled');

create type inspection_category as enum ('pre_trip', 'post_trip', 'mechanical');
create type inspection_status as enum ('in_progress', 'submitted', 'flagged', 'reviewed');
create type template_item_type as enum ('pass_fail', 'pass_fail_na', 'numeric', 'text', 'photo_required');
create type check_result as enum ('pass', 'fail', 'not_applicable');

create type severity_level as enum ('low', 'medium', 'high', 'critical');
create type defect_source_type as enum ('inspection', 'mechanical_inspection', 'manual');
create type defect_status as enum ('open', 'in_progress', 'resolved', 'deferred');

create type breakdown_status as enum ('reported', 'acknowledged', 'dispatched', 'on_site', 'resolved', 'cancelled');

create type damage_source_type as enum ('inspection', 'breakdown_report', 'manual');
create type damage_review_decision as enum ('pending', 'confirmed', 'disputed', 'dismissed');

create type dispatch_outcome as enum ('mechanic_dispatched', 'tow_requested', 'self_resolve', 'no_action_needed');

create type service_call_type as enum ('tow', 'mobile_repair', 'fuel_delivery', 'tire_service', 'other');
create type service_call_status as enum ('requested', 'en_route', 'on_site', 'completed', 'cancelled');

create type work_order_source as enum ('defect', 'breakdown', 'schedule', 'manual');
create type work_order_status as enum ('open', 'assigned', 'in_progress', 'on_hold', 'completed', 'cancelled');

create type mileage_source as enum ('inspection', 'manual', 'work_order', 'trip');

create type notification_type as enum (
  'breakdown_reported',
  'mechanic_dispatched',
  'work_order_updated',
  'damage_review_needed',
  'inspection_flagged',
  'defect_reported',
  'service_call_updated',
  'invitation_received',
  'approval_needed',
  'comment_added'
);

create type entity_type as enum (
  'vehicle',
  'inspection',
  'defect_report',
  'breakdown_report',
  'damage_report',
  'work_order',
  'service_call',
  'maintenance_record'
);

create type ai_review_run_status as enum ('pending', 'completed', 'failed', 'not_analyzed');
create type ai_review_status as enum ('unreviewed', 'confirmed', 'overridden');
