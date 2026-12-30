import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.MONGODB_URI, { dbName: env.MONGODB_DB_NAME });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

export function supportsTransactions(): boolean {
  const client = mongoose.connection.getClient() as unknown as {
    topology?: { description?: { type?: string } };
  };
  const type = client?.topology?.description?.type;
  return type === "ReplicaSetWithPrimary" || type === "Sharded";
}

export function getNativeDb() {
  return mongoose.connection.getClient().db(env.MONGODB_DB_NAME);
}

export function getNativeClient() {
  return mongoose.connection.getClient();
}
