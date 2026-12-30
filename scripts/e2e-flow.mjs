// End-to-end flow check for CleanLoop API.
// Usage: node scripts/e2e-flow.mjs
const BASE = process.env.API_BASE || "http://127.0.0.1:5000";
const API = `${BASE}/api`;
const RUN = Date.now().toString(36);
const PASSWORD = "StrongPassword123!";

function log(step, detail) {
  console.log(`\n[${step}] ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
}

async function authRequest(path, { method = "GET", body, cookie, token } = {}) {
  const headers = { Origin: "http://localhost:3000" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  const cookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
  return { status: response.status, data, cookies, headers: response.headers };
}

async function signIn(email, password) {
  const result = await authRequest("/api/auth/sign-in/email", {
    method: "POST",
    body: { email, password },
  });
  if (result.status !== 200) throw new Error(`sign-in failed (${result.status}): ${JSON.stringify(result.data)}`);
  const cookie = result.cookies.map((entry) => entry.split(";")[0]).join("; ");
  const tokenResult = await authRequest("/api/auth/token", { cookie });
  if (tokenResult.status !== 200 || !tokenResult.data?.token) {
    throw new Error(`token failed (${tokenResult.status}): ${JSON.stringify(tokenResult.data)}`);
  }
  return { cookie, token: tokenResult.data.token, user: result.data.user };
}

async function signUp(name, email, password) {
  const result = await authRequest("/api/auth/sign-up/email", {
    method: "POST",
    body: { name, email, password },
  });
  log("sign-up", { status: result.status, body: result.data });
  return result;
}

async function api(path, { method = "GET", body, token } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Origin: "http://localhost:3000",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: response.status, data };
}

function expectOk(label, result) {
  log(label, { status: result.status, data: result.data });
  if (result.status >= 400 || result.data?.success === false) {
    throw new Error(`${label} failed (${result.status}): ${JSON.stringify(result.data)}`);
  }
  return result.data.data;
}

async function main() {
  log("run", RUN);

  const admin = await signIn("admin@cleanloop.com", PASSWORD);
  log("admin token", admin.user.email);

  const operatorEmail = `operator.${RUN}@cleanloop.test`;
  const operator = expectOk(
    "admin creates operator",
    await api("/admin/operators", {
      method: "POST",
      token: admin.token,
      body: { name: `Operator ${RUN}`, email: operatorEmail, password: PASSWORD, phone: "01700000001" },
    })
  );
  log("operator authUserId", operator.authUserId);

  const category = expectOk(
    "admin creates category",
    await api("/admin/categories", {
      method: "POST",
      token: admin.token,
      body: {
        name: `Plastic ${RUN}`,
        description: "Clean plastic bottles and containers",
        image: { url: "https://res.cloudinary.com/demo/image/upload/sample.jpg", publicId: `local-${RUN}` },
        acceptedExamples: ["bottles", "containers"],
        pricePerKg: 30,
      },
    })
  );

  const area = expectOk(
    "admin creates service area",
    await api("/admin/service-areas", {
      method: "POST",
      token: admin.token,
      body: { name: `Area ${RUN}`, city: "Dhaka", district: "Dhaka" },
    })
  );

  const customerEmail = `customer.${RUN}@cleanloop.test`;
  await signUp(`Customer ${RUN}`, customerEmail, PASSWORD);
  const customer = await signIn(customerEmail, PASSWORD);
  const customerProfile = expectOk("customer profile", await api("/users/me", { token: customer.token }));
  log("customer role", customerProfile.role);

  const request = expectOk(
    "customer creates request",
    await api("/requests", {
      method: "POST",
      token: customer.token,
      body: {
        serviceAreaId: area._id,
        items: [{ categoryId: category._id, estimatedWeightKg: 4, description: "bottles" }],
        pickup: {
          address: "House 1, Road 1, Dhanmondi",
          preferredDate: new Date(Date.now() + 86400000).toISOString(),
          preferredTimeSlot: "MORNING",
        },
      },
    })
  );
  const requestId = request._id;
  log("request", { id: requestId, number: request.requestNumber, status: request.requestStatus, estimatedFee: request.estimatedFee });

  const assigned = expectOk(
    "admin assigns operator",
    await api(`/admin/requests/${requestId}/assign`, {
      method: "PATCH",
      token: admin.token,
      body: { operatorId: operator.authUserId },
    })
  );
  log("after assign", assigned.requestStatus);

  const operatorSession = await signIn(operatorEmail, PASSWORD);
  const scheduled = expectOk(
    "operator schedules pickup",
    await api(`/operator/requests/${requestId}/schedule`, {
      method: "PATCH",
      token: operatorSession.token,
      body: {
        scheduledDate: new Date(Date.now() + 2 * 86400000).toISOString(),
        scheduledTimeSlot: "MORNING",
      },
    })
  );
  log("after schedule", scheduled.requestStatus);

  const collected = expectOk(
    "operator records collection",
    await api(`/operator/requests/${requestId}/collection`, {
      method: "POST",
      token: operatorSession.token,
      body: {
        items: [{ categoryId: category._id, actualWeightKg: 3.5 }],
        notes: "e2e collection",
      },
    })
  );
  log("after collection", {
    status: collected.requestStatus,
    paymentStatus: collected.paymentStatus,
    finalFee: collected.finalFee,
  });

  const initiated = await api(`/payments/requests/${requestId}/initiate`, {
    method: "POST",
    token: customer.token,
  });
  log("payment initiate", initiated);
  if (initiated.status >= 400) {
    throw new Error(`payment initiate failed (${initiated.status}): ${JSON.stringify(initiated.data)}`);
  }
  const paymentId = initiated.data.data.paymentId;

  // The local SSLCommerz stub (scripts/payment-stub.mjs) returns payment links to this callback.
  const callback = await fetch(`${BASE}/api/payments/sslcommerz/success`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: "http://localhost:3000" },
    body: new URLSearchParams({
      tran_id: initiated.data.data.transactionId,
      val_id: `val-${initiated.data.data.transactionId}`,
      status: "VALID",
    }).toString(),
    redirect: "manual",
  });
  log("payment callback", { status: callback.status, location: callback.headers.get("location") });

  const payment = expectOk("payment status", await api(`/payments/${paymentId}`, { token: customer.token }));
  log("payment", { status: payment.status, verificationStatus: payment.verificationStatus });

  const paidRequest = expectOk("request after payment", await api(`/requests/${requestId}`, { token: customer.token }));
  log("request after payment", { requestStatus: paidRequest.requestStatus, paymentStatus: paidRequest.paymentStatus });
  if (paidRequest.requestStatus !== "PAID") throw new Error("Request did not become PAID");

  expectOk(
    "operator saves recycling",
    await api(`/operator/requests/${requestId}/recycling`, {
      method: "POST",
      token: operatorSession.token,
      body: {
        items: [
          {
            categoryId: category._id,
            recyclableWeightKg: 3,
            nonRecyclableWeightKg: 0.5,
            recyclingCenter: "Dhaka Recycling Center",
          },
        ],
      },
    })
  );

  const records = expectOk(
    "operator lists recycling",
    await api(`/operator/recycling?requestId=${requestId}`, { token: operatorSession.token })
  );
  log("recycling records", records.map((record) => ({ id: record._id, status: record.status })));
  const record = records[0];

  const processed = expectOk(
    "operator processes recycling",
    await api(`/operator/recycling/${record._id}/process`, {
      method: "PATCH",
      token: operatorSession.token,
    })
  );
  log("after process", {
    recordStatus: processed.record.status,
    requestStatus: processed.request.requestStatus,
  });

  const finalRequest = expectOk("final request", await api(`/requests/${requestId}`, { token: customer.token }));
  log("FINAL", {
    requestStatus: finalRequest.requestStatus,
    paymentStatus: finalRequest.paymentStatus,
    finalFee: finalRequest.finalFee,
  });
  if (finalRequest.requestStatus !== "COMPLETED") {
    throw new Error(`Flow ended in status ${finalRequest.requestStatus}, expected COMPLETED`);
  }
  console.log("\nFLOW OK");
}

main().catch((error) => {
  console.error("\nFLOW FAILED:", error.message);
  process.exit(1);
});
