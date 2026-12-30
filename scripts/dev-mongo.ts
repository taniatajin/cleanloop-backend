import fs from "node:fs";
import path from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server";

// Runs a local single-node MongoDB replica set on 127.0.0.1:27017.
// A replica set is required for transactions (Better Auth sign-up and payment verification).
// Data is stored in .mongo-data so it survives restarts.
async function main() {
  const dbPath = path.resolve(process.cwd(), ".mongo-data");
  fs.mkdirSync(dbPath, { recursive: true });

  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    instanceOpts: [
      {
        port: 27017,
        dbPath,
        storageEngine: "wiredTiger",
      },
    ],
  });

  console.log(`Local MongoDB replica set is running at ${replSet.getUri("cleanloop_db")}`);
  console.log(`Data directory: ${dbPath}`);

  const stop = async () => {
    await replSet.stop({ doCleanup: false });
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((error) => {
  console.error("Failed to start local MongoDB:", error);
  process.exit(1);
});
