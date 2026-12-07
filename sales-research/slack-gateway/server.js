// Public entry point for Slack buttons, and nothing else.
// Checks Slack's signature, answers within Slack's 3 second limit, then passes the request to
// the private backend with a Google ID token. No dependencies, to keep the public surface small.
const http = require("node:http");
const crypto = require("node:crypto");

const PATH = "/slack/interactions";
const MAX_BODY = 256 * 1024;
const MAX_AGE_SECONDS = 5 * 60;

const { SLACK_SIGNING_SECRET, BACKEND_URL } = process.env;
if (!SLACK_SIGNING_SECRET || !BACKEND_URL) {
  console.error("SLACK_SIGNING_SECRET and BACKEND_URL are required");
  process.exit(1);
}
const backend = new URL(BACKEND_URL);

function signatureOk(headers, body) {
  const timestamp = headers["x-slack-request-timestamp"];
  const signature = headers["x-slack-signature"];
  if (!/^\d+$/.test(timestamp || "") || !signature) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > MAX_AGE_SECONDS) return false;
  const expected = Buffer.from(
    "v0=" + crypto.createHmac("sha256", SLACK_SIGNING_SECRET).update(`v0:${timestamp}:`).update(body).digest("hex")
  );
  const given = Buffer.from(signature);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

async function idToken() {
  if (!process.env.K_SERVICE) return null; // not on Cloud Run
  const res = await fetch(
    "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=" +
      encodeURIComponent(backend.origin),
    { headers: { "Metadata-Flavor": "Google" } }
  );
  if (!res.ok) throw new Error(`metadata server returned ${res.status}`);
  return res.text();
}

async function forward(body, contentType) {
  const headers = { "content-type": contentType };
  const token = await idToken();
  if (token) headers["x-serverless-authorization"] = `Bearer ${token}`;
  // Long timeout: the backend may be starting from zero.
  const res = await fetch(new URL(PATH, backend), {
    method: "POST",
    headers,
    body,
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`backend returned ${res.status}`);
}

const server = http.createServer((req, res) => {
  const reply = (status, text = "") => {
    res.writeHead(status, { "content-type": "text/plain", connection: status === 413 ? "close" : "keep-alive" });
    res.end(text);
  };
  if (req.url !== PATH) return reply(404);
  if (req.method !== "POST") return reply(405);

  const chunks = [];
  let size = 0;
  req.on("data", (chunk) => {
    size += chunk.length;
    if (size > MAX_BODY) {
      reply(413);
      req.removeAllListeners("data");
      req.removeAllListeners("end");
      req.resume();
      return;
    }
    chunks.push(chunk);
  });
  req.on("end", () => {
    const body = Buffer.concat(chunks);
    if (!signatureOk(req.headers, body)) return reply(401);
    reply(200);
    forward(body, req.headers["content-type"] || "application/x-www-form-urlencoded").catch((err) =>
      console.error("[slack-gateway] forward failed:", err.message)
    );
  });
});

server.listen(Number(process.env.PORT) || 8080);
