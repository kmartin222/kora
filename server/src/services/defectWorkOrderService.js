export function createDefectWorkOrderService({ defectRepo, workOrderRepo, auditLogRepo }) {
  async function createDefect({ companyId, vehicleId, description, severity, category, recommendedAction, sourceInspectionId, sourceItemId, actorId, actorRole }) {
    const defect = await defectRepo.create({
      companyId,
      vehicleId,
      description,
      severity,
      category: category ?? null,
      recommendedAction: recommendedAction ?? null,
      sourceInspectionId: sourceInspectionId ?? null,
      sourceItemId: sourceItemId ?? null,
      reportedBy: actorId,
      reportedByRole: actorRole,
    });
    await auditLogRepo.create({
      companyId,
      actorId,
      actorRole,
      action: "defect_created",
      entityType: "defect",
      entityId: defect.id,
      newValue: defect,
    });
    return defect;
  }

  async function createWorkOrder({ companyId, vehicleId, title, description, priority, recommendedParts, recommendAdditionalDiagnosis, sourceInspectionId, sourceItemId, sourceDefectId, actorId, actorRole }) {
    const workOrder = await workOrderRepo.create({
      companyId,
      vehicleId,
      title,
      description: description ?? null,
      priority: priority ?? "medium",
      recommendedParts: recommendedParts ?? [],
      recommendAdditionalDiagnosis: !!recommendAdditionalDiagnosis,
      sourceInspectionId: sourceInspectionId ?? null,
      sourceItemId: sourceItemId ?? null,
      sourceDefectId: sourceDefectId ?? null,
      createdBy: actorId,
    });
    await auditLogRepo.create({
      companyId,
      actorId,
      actorRole,
      action: "work_order_created",
      entityType: "work_order",
      entityId: workOrder.id,
      newValue: workOrder,
    });
    return workOrder;
  }

  async function listDefects(vehicleId, options) {
    return defectRepo.listByVehicle(vehicleId, options);
  }

  async function listWorkOrders(vehicleId, options) {
    return workOrderRepo.listByVehicle(vehicleId, options);
  }

  return { createDefect, createWorkOrder, listDefects, listWorkOrders };
}
