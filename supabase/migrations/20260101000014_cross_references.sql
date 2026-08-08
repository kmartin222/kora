-- defect_reports.work_order_id couldn't be declared at table-creation time
-- because work_orders didn't exist yet (work_orders.source_defect_id needs
-- defect_reports to exist first) — this is the one genuinely circular pair
-- in the schema. Add it now that both tables exist.

alter table defect_reports
  add column work_order_id uuid references work_orders(id);

create index defect_reports_work_order_id_idx on defect_reports (work_order_id) where work_order_id is not null;
