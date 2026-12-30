import { CollectionRequestModel } from "../requests/requests.model";
import { PaymentModel } from "../payments/payments.model";
import { RecyclingRecordModel } from "../recycling/recycling.model";
import { AppUserModel } from "../users/users.model";

const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

function toObjectId(value: string) {
  if (!OBJECT_ID_RE.test(value)) return null;
  const { Types } = require("mongoose") as typeof import("mongoose");
  return new Types.ObjectId(value);
}

export async function getCustomerDashboard(customerId: string) {
  const [statusCounts, recentRequests, paymentAgg, totalPaid] = await Promise.all([
    CollectionRequestModel.aggregate([
      { $match: { customerId } },
      { $group: { _id: "$requestStatus", count: { $sum: 1 } } },
    ]),
    CollectionRequestModel.find({ customerId }).sort({ createdAt: -1 }).limit(5).lean(),
    PaymentModel.aggregate([
      { $match: { customerId, status: "PAID" } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    CollectionRequestModel.countDocuments({ customerId }),
  ]);

  const statusMap: Record<string, number> = {};
  for (const row of statusCounts) statusMap[row._id] = row.count;

  return {
    totalRequests: totalPaid,
    statusCounts: statusMap,
    totalPaidAmount: paymentAgg[0]?.total ?? 0,
    paidCount: paymentAgg[0]?.count ?? 0,
    recentRequests,
  };
}

export async function getOperatorDashboard(operatorId: string) {
  const [statusCounts, recentRequests, recyclingAgg] = await Promise.all([
    CollectionRequestModel.aggregate([
      { $match: { operatorId } },
      { $group: { _id: "$requestStatus", count: { $sum: 1 } } },
    ]),
    CollectionRequestModel.find({ operatorId }).sort({ updatedAt: -1 }).limit(5).lean(),
    RecyclingRecordModel.aggregate([
      { $match: { operatorId } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          recyclable: { $sum: "$recyclableWeightKg" },
          nonRecyclable: { $sum: "$nonRecyclableWeightKg" },
        },
      },
    ]),
  ]);

  const statusMap: Record<string, number> = {};
  for (const row of statusCounts) statusMap[row._id] = row.count;

  return {
    statusCounts: statusMap,
    recentRequests,
    recyclingByStatus: recyclingAgg,
  };
}

export async function getAdminDashboard() {
  const [requestCounts, usersAgg, paymentsAgg, weightAgg, recentRequests] = await Promise.all([
    CollectionRequestModel.aggregate([
      { $group: { _id: "$requestStatus", count: { $sum: 1 } } },
    ]),
    AppUserModel.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]),
    PaymentModel.aggregate([
      { $match: { status: "PAID" } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    RecyclingRecordModel.aggregate([
      {
        $group: {
          _id: null,
          recyclable: { $sum: "$recyclableWeightKg" },
          nonRecyclable: { $sum: "$nonRecyclableWeightKg" },
          collected: { $sum: "$collectedWeightKg" },
        },
      },
    ]),
    CollectionRequestModel.find().sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  const requestMap: Record<string, number> = {};
  for (const row of requestCounts) requestMap[row._id] = row.count;
  const userMap: Record<string, number> = {};
  for (const row of usersAgg) userMap[row._id] = row.count;

  return {
    requestCounts: requestMap,
    userCounts: userMap,
    totalRevenue: paymentsAgg[0]?.total ?? 0,
    paidPayments: paymentsAgg[0]?.count ?? 0,
    totalRecyclableKg: weightAgg[0]?.recyclable ?? 0,
    totalNonRecyclableKg: weightAgg[0]?.nonRecyclable ?? 0,
    totalCollectedKg: weightAgg[0]?.collected ?? 0,
    recentRequests,
  };
}

export async function getAdminAnalytics() {
  const since = new Date();
  since.setMonth(since.getMonth() - 5);
  since.setDate(1);

  const [monthlyRequests, categoryWeights, topOperators] = await Promise.all([
    CollectionRequestModel.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          requests: { $sum: 1 },
          estimatedFee: { $sum: "$estimatedFee" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
    RecyclingRecordModel.aggregate([
      {
        $group: {
          _id: "$categoryNameSnapshot",
          recyclable: { $sum: "$recyclableWeightKg" },
          nonRecyclable: { $sum: "$nonRecyclableWeightKg" },
        },
      },
      { $sort: { recyclable: -1 } },
    ]),
    PaymentModel.aggregate([
      { $match: { status: "PAID" } },
      {
        $lookup: {
          from: "collectionRequests",
          localField: "requestId",
          foreignField: "_id",
          as: "request",
        },
      },
      { $unwind: "$request" },
      { $match: { "request.operatorId": { $exists: true, $ne: null } } },
      {
        $group: {
          _id: "$request.operatorId",
          revenue: { $sum: "$amount" },
          collections: { $sum: 1 },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
    ]),
  ]);

  return { monthlyRequests, categoryWeights, topOperators };
}

export { toObjectId };
