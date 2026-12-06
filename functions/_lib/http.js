// Small HTTP helpers shared by every Pages Function.

export class UpstreamError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "UpstreamError";
    this.status = status;
  }
}

export function json(body, { status = 200, ttl = 0 } = {}) {
  const headers = { "Content-Type": "application/json; charset=utf-8" };
  if (status === 200 && ttl > 0) {
    // Browser keeps it briefly; Cloudflare's edge keeps it for the full ttl.
    headers["Cache-Control"] = `public, max-age=${Math.min(60, ttl)}, s-maxage=${ttl}`;
  } else {
    headers["Cache-Control"] = "no-store";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export async function handle(context, fn) {
  try {
    return await fn(context);
  } catch (err) {
    const status = err instanceof UpstreamError ? err.status : err?.status || 500;
    console.error("[api]", context.request.url, err?.message || err);
    return json(
      { error: status === 404 ? "Not found" : "The Roblox data is temporarily unavailable. Please try again.", detail: err?.message },
      { status: status >= 400 && status < 600 ? status : 502 }
    );
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// fetch + JSON with timeout and light retry on 429 / 5xx.
export async function fetchJson(url, { method = "GET", body, retries = 2, timeout = 8000 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, {
        method,
        signal: ctrl.signal,
        headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (compatible; TrivexStore/1.0)", ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      clearTimeout(timer);
      if (res.ok) return await res.json();
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        const wait = Number(res.headers.get("retry-after")) * 1000 || 400 * 2 ** attempt;
        await sleep(Math.min(wait, 2500));
        continue;
      }
      const snippet = (await res.text().catch(() => "")).slice(0, 120).replace(/\s+/g, " ");
      throw new UpstreamError(`Roblox ${res.status} on ${new URL(url).pathname}${snippet ? ` (${snippet})` : ""}`, res.status === 404 ? 404 : 502);
    } catch (err) {
      clearTimeout(timer);
      lastErr = err instanceof UpstreamError ? err : new UpstreamError(`Request failed: ${err?.name === "AbortError" ? "timeout" : err?.message}`);
      if (lastErr.status === 404 || attempt === retries) throw lastErr;
      await sleep(300 * 2 ** attempt);
    }
  }
  throw lastErr;
}
