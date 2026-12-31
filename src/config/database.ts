import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase(retries = 3): Promise<void> {
  mongoose.set("strictQuery", true);
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await mongoose.connect(env.MONGODB_URI, { dbName: env.MONGODB_DB_NAME });
      return;
    } catch (error) {
      if (attempt === retries) throw error;
      console.warn(`MongoDB connection attempt ${attempt} failed. Retrying...`);
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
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
