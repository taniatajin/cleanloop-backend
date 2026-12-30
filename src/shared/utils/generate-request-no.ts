import mongoose from "mongoose";

// Uses an atomic counter in MongoDB so request numbers stay unique across
// restarts and multiple serverless instances.
export async function generateRequestNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const key = `requestNumber:${year}`;
  const counters = mongoose.connection.collection<{ _id: string; seq: number }>("counters");

  const existing = await counters.findOne({ _id: key });
  if (!existing) {
    const last = await mongoose.connection
      .collection("collectionRequests")
      .findOne<{ requestNumber?: string }>(
        { requestNumber: { $regex: `^CL-${year}-` } },
        { sort: { requestNumber: -1 }, projection: { requestNumber: 1 } }
      );
    const match = last?.requestNumber?.match(/-(\d+)$/);
    const start = match ? Number.parseInt(match[1], 10) : 0;
    await counters.updateOne(
      { _id: key },
      { $setOnInsert: { seq: Number.isFinite(start) ? start : 0 } },
      { upsert: true }
    );
  }

  const updated = await counters.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { returnDocument: "after", upsert: true }
  );
  const seq = updated?.seq ?? 1;
  return `CL-${year}-${String(seq).padStart(6, "0")}`;
}
