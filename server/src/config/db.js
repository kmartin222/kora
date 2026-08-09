import mongoose from "mongoose";
import { env } from "./env.js";

let connected = false;

export async function connectMongo() {
  if (connected) return mongoose.connection;
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.mongoUri);
  connected = true;
  console.log(`[mongo] connected to ${env.mongoUri.replace(/\/\/.*@/, "//<redacted>@")}`);
  return mongoose.connection;
}

export async function disconnectMongo() {
  if (!connected) return;
  await mongoose.disconnect();
  connected = false;
}
