// Local SSLCommerz stub for development and flow tests. Never use in production.
// Listens on 127.0.0.1:5055 and speaks the two SSLCommerz endpoints the backend calls.
import http from "node:http";

const PORT = Number(process.env.SSLCOMMERZ_STUB_PORT || 5055);
const transactions = new Map();

function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => resolve(raw));
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (req.method === "POST" && url.pathname === "/gwprocess/v4/api.php") {
    const raw = await readBody(req);
    const form = new URLSearchParams(raw);
    const tranId = form.get("tran_id") || "";
    const amount = form.get("total_amount") || "0";
    const currency = form.get("currency") || "BDT";
    transactions.set(tranId, { amount: Number(amount), currency });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        status: "SUCCESS",
        sessionkey: `stub-session-${tranId}`,
        GatewayPageURL: `http://127.0.0.1:${PORT}/stub-pay?tran_id=${encodeURIComponent(tranId)}`,
      })
    );
    return;
  }

  if (req.method === "GET" && url.pathname === "/validator/api/validationserverAPI.php") {
    const valId = url.searchParams.get("val_id") || "";
    const tranId = valId.replace(/^val-/, "");
    const record = transactions.get(tranId);
    res.writeHead(200, { "Content-Type": "application/json" });
    if (!record) {
      res.end(JSON.stringify({ status: "INVALID_TRANSACTION", tran_id: tranId }));
      return;
    }
    res.end(
      JSON.stringify({
        status: "VALID",
        tran_id: tranId,
        val_id: valId,
        amount: record.amount,
        currency: record.currency,
        bank_tran_id: `STUBBANK${Date.now()}`,
      })
    );
    return;
  }

  if (req.method === "GET" && url.pathname === "/stub-pay") {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<html><body><h1>CleanLoop local payment stub</h1><p>Test mode only.</p></body></html>");
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ message: "Not found" }));
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`SSLCommerz local stub listening on http://127.0.0.1:${PORT}`);
});
