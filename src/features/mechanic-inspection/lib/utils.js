export function flattenSections(template) {
  if (!template) return [];
  return template.sections.map((section) => ({ ...section, items: section.items.map((item) => ({ ...item, section: section.label })) }));
}

export function findResponse(responses, itemId) {
  return (responses || []).find((r) => r.itemId === itemId);
}

export function countAnswered(items, responses) {
  return items.filter((item) => {
    const r = findResponse(responses, item.itemId);
    return r && r.result;
  }).length;
}

/** The vehicle record (still Postgres-backed) already carries
 * next_service_* fields — "scheduled" vs "overdue" is just a comparison
 * against the vehicle's current odometer/date, computed here rather than
 * duplicating that data into the new backend. */
export function getMaintenanceConcerns(vehicle) {
  if (!vehicle) return { scheduled: [], overdue: [] };
  const scheduled = [];
  const overdue = [];
  const today = new Date();

  if (vehicle.next_service_date) {
    const dueDate = new Date(vehicle.next_service_date);
    const entry = { label: "Next scheduled service", detail: vehicle.next_service_date };
    if (dueDate < today) overdue.push(entry);
    else scheduled.push(entry);
  }
  if (vehicle.next_service_mileage != null && vehicle.current_odometer != null) {
    const entry = { label: "Service due by mileage", detail: `${vehicle.next_service_mileage.toLocaleString()} mi (current: ${vehicle.current_odometer.toLocaleString()} mi)` };
    if (vehicle.current_odometer >= vehicle.next_service_mileage) overdue.push(entry);
    else scheduled.push(entry);
  }
  if (vehicle.next_service_engine_hours != null && vehicle.current_engine_hours != null) {
    const entry = { label: "Service due by engine hours", detail: `${vehicle.next_service_engine_hours} hrs (current: ${vehicle.current_engine_hours} hrs)` };
    if (vehicle.current_engine_hours >= vehicle.next_service_engine_hours) overdue.push(entry);
    else scheduled.push(entry);
  }
  return { scheduled, overdue };
}
