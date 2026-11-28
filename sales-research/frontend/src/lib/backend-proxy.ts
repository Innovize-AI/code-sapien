import http from "node:http";
import https from "node:https";
import { Readable } from "node:stream";
import type { ReadableStream as NodeWebStream } from "node:stream/web";
import type { NextRequest } from "next/server";

/**
 * Server-side proxy from the Next.js app to the Glial backend.
 *
 * The browser only ever talks to this app (same origin). This handler forwards the call to
 * BACKEND_URL and, on Cloud Run, attaches a Google ID token so the backend can require IAM
 * (no public access). The token goes in `X-Serverless-Authorization`, because Cloud Run reads
 * that header for IAM and strips it, leaving `Authorization` for the app's own login JWT.
 */

const METADATA_IDENTITY_URL =
  "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity";

const keepAliveHttp = new http.Agent({ keepAlive: true });
const keepAliveHttps = new https.Agent({ keepAlive: true });

// Headers that must not be forwarded to the backend.
const SKIP_REQUEST_HEADERS = new Set([
  "connection",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
  "te",
  "trailer",
  "proxy-authorization",
  "host",
  "cookie",
  "x-serverless-authorization",
]);

// Hop-by-hop headers that must not be returned to the browser.
const SKIP_RESPONSE_HEADERS = new Set([
  "connection",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
  "te",
  "trailer",
  "proxy-authenticate",
]);

type CachedToken = { token: string; expiresAtMs: number };
const tokenCache = new Map<string, CachedToken>();
const inflight = new Map<string, Promise<string | null>>();

function jwtExpiryMs(token: string): number {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    return typeof payload.exp === "number" ? payload.exp * 1000 : Date.now() + 30 * 60 * 1000;
  } catch {
    return Date.now() + 30 * 60 * 1000;
  }
}

async function fetchIdToken(audience: string): Promise<string | null> {
  try {
    const url = `${METADATA_IDENTITY_URL}?audience=${encodeURIComponent(audience)}&format=full`;
    const res = await fetch(url, {
      headers: { "Metadata-Flavor": "Google" },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) {
      console.warn(`[backend-proxy] metadata server returned ${res.status} for ID token`);
      return null;
    }
    const token = (await res.text()).trim();
    tokenCache.set(audience, { token, expiresAtMs: jwtExpiryMs(token) });
    return token;
  } catch (err) {
    // Not running on Google Cloud (local dev): no token, backend must allow unauthenticated calls.
    console.warn("[backend-proxy] could not fetch ID token:", (err as Error).message);
    return null;
  }
}

/** Returns a cached ID token for the backend origin, refreshing it 5 minutes before expiry. */
async function getIdToken(audience: string): Promise<string | null> {
  if (!audience.startsWith("https://")) return null; // local http backend needs no token
  const cached = tokenCache.get(audience);
  if (cached && cached.expiresAtMs - Date.now() > 5 * 60 * 1000) return cached.token;

  let pending = inflight.get(audience);
  if (!pending) {
    pending = fetchIdToken(audience).finally(() => inflight.delete(audience));
    inflight.set(audience, pending);
  }
  return pending;
}

export async function proxyToBackend(req: NextRequest): Promise<Response> {
  const base = new URL(process.env.BACKEND_URL || "http://127.0.0.1:8000");
  const target = new URL(req.nextUrl.pathname + req.nextUrl.search, base);
  if (target.origin !== base.origin) {
    return Response.json({ detail: "Bad request" }, { status: 400 });
  }

  const headers: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    if (!SKIP_REQUEST_HEADERS.has(key)) headers[key] = value;
  });
  headers.host = target.host;

  const idToken = await getIdToken(target.origin);
  if (idToken) headers["x-serverless-authorization"] = `Bearer ${idToken}`;

  const method = req.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD" && req.body !== null;
  const lib = target.protocol === "https:" ? https : http;
  const agent = target.protocol === "https:" ? keepAliveHttps : keepAliveHttp;

  return new Promise<Response>((resolve) => {
    const proxyReq = lib.request(target, { method, headers, agent }, (proxyRes) => {
      const out = new Headers();
      for (const [key, value] of Object.entries(proxyRes.headers)) {
        if (value === undefined || SKIP_RESPONSE_HEADERS.has(key)) continue;
        if (Array.isArray(value)) value.forEach((v) => out.append(key, v));
        else out.set(key, value);
      }

      // Keep redirects on this origin so the browser never learns the backend URL.
      const location = proxyRes.headers.location;
      if (location) {
        try {
          const loc = new URL(location, target);
          if (loc.origin === base.origin) out.set("location", loc.pathname + loc.search + loc.hash);
        } catch {
          /* leave the header as it is */
        }
      }

      // Stream server-sent events straight through, without compression or buffering.
      if ((proxyRes.headers["content-type"] || "").includes("text/event-stream")) {
        out.set("cache-control", "no-cache, no-transform");
        out.set("x-accel-buffering", "no");
      }

      const status = proxyRes.statusCode || 502;
      const noBody = method === "HEAD" || status === 101 || status === 204 || status === 205 || status === 304;
      resolve(
        new Response(noBody ? null : (Readable.toWeb(proxyRes) as unknown as ReadableStream), {
          status,
          statusText: proxyRes.statusMessage,
          headers: out,
        })
      );
    });

    proxyReq.on("error", (err) => {
      console.error("[backend-proxy] upstream error:", err.message);
      resolve(Response.json({ detail: "Backend unavailable" }, { status: 502 }));
    });
    req.signal.addEventListener("abort", () => proxyReq.destroy());

    if (hasBody) {
      Readable.fromWeb(req.body as unknown as NodeWebStream).pipe(proxyReq);
    } else {
      proxyReq.end();
    }
  });
}
