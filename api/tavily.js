export const config = { runtime: "edge" };

const TARGET_URL = "https://api.tavily.com/search";
const UPSTREAM_TIMEOUT_MS = 25000;

const REQUEST_HEADERS_TO_DROP = [
  "host",
  "content-length",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  // Просим Tavily отдать несжатый JSON: edge-рантайм сам управляет сжатием
  // ответа, а унаследованный content-encoding испортил бы тело.
  "accept-encoding",
  "content-encoding",
];

const RESPONSE_HEADERS_TO_DROP = [
  "content-encoding",
  "content-length",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
];

function jsonResponse(payload, status) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export default async function handler(request) {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const headers = new Headers(request.headers);
  for (const name of REQUEST_HEADERS_TO_DROP) {
    headers.delete(name);
  }

  let body;
  try {
    body = await request.arrayBuffer();
  } catch {
    return jsonResponse({ error: "Cannot read request body" }, 400);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  let upstream;
  try {
    upstream = await fetch(TARGET_URL, {
      method: "POST",
      headers,
      body,
      redirect: "follow",
      signal: controller.signal,
    });
  } catch {
    return jsonResponse({ error: "Tavily upstream unavailable" }, 502);
  } finally {
    clearTimeout(timer);
  }

  const responseHeaders = new Headers(upstream.headers);
  for (const name of RESPONSE_HEADERS_TO_DROP) {
    responseHeaders.delete(name);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
