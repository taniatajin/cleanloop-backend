import type { IncomingMessage, ServerResponse } from "node:http";
import { connectDatabase } from "../src/config/database.js";
import { createApp } from "../src/app.js";

const app = createApp();

// Vercel reuses the function instance. Keep one database connection across requests.
let connection: Promise<void> | null = null;

async function ensureDatabase() {
  if (!connection) {
    connection = connectDatabase().catch((error) => {
      connection = null;
      throw error;
    });
  }
  await connection;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await ensureDatabase();
  } catch (error) {
    console.error("Database connection failed:", error);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        success: false,
        message: "Database connection failed",
        code: "INTERNAL_ERROR",
      })
    );
    return;
  }

  return app(
    req as Parameters<typeof app>[0],
    res as Parameters<typeof app>[1]
  );
}
