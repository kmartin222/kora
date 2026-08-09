import { createApp } from "../app.js";
import { createInMemoryRepositories } from "../repositories/memory/index.js";

/** Fresh app + fresh in-memory repos for each test file/case — never
 * shares state across tests. */
export function buildTestApp() {
  const repos = createInMemoryRepositories();
  const app = createApp(repos);
  return { app, repos };
}
