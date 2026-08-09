import { createApp } from "./app.js";
import { connectMongo } from "./config/db.js";
import { env } from "./config/env.js";
import { createMongooseRepositories } from "./repositories/mongoose/index.js";

async function main() {
  await connectMongo();
  const app = createApp(createMongooseRepositories());
  app.listen(env.port, () => {
    console.log(`[fleetguard-server] listening on http://localhost:${env.port}`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
