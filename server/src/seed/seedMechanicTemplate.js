import { connectMongo, disconnectMongo } from "../config/db.js";
import { InspectionTemplate } from "../models/InspectionTemplate.model.js";
import { buildMechanicReadinessTemplate } from "./mechanicTemplateData.js";

async function run() {
  await connectMongo();
  const data = buildMechanicReadinessTemplate();

  await InspectionTemplate.updateMany(
    { category: "mechanic_readiness", companyId: null, isActive: true },
    { $set: { isActive: false } },
  );
  const created = await InspectionTemplate.create(data);
  console.log(`Seeded mechanic readiness template ${created.id} (v${created.version})`);

  await disconnectMongo();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
