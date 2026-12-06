// Edge caching with a stale fallback, built on the Workers Cache API.
// fresh entry  -> lives `ttl` seconds, served without touching Roblox
// stale entry  -> lives 24h, only used when Roblox fails, so the site keeps working.

const STALE_SECONDS = 60 * 60 * 24;

function keyFor(name, kind) {
  return new Request(`https://cache.trivex.internal/${kind}/${encodeURIComponent(name)}`);
}

function store(ttl) {
  return new Response(null, { headers: { "Cache-Control": `public, max-age=${ttl}` } });
}

async function read(cache, request) {
  const hit = await cache.match(request);
  return hit ? hit.json() : null;
}

async function write(cache, request, value, ttl) {
  const res = new Response(JSON.stringify(value), {
    headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${ttl}` },
  });
  await cache.put(request, res);
}

/**
 * @param {object} context Pages Function context (uses waitUntil)
 * @param {string} name cache key
 * @param {number} ttl seconds the fresh copy is valid
 * @param {() => Promise<{value:any, ttl?:number}>} producer builds the value; may shorten ttl
 */
export async function cached(context, name, ttl, producer) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  if (!cache) return (await producer()).value;

  const fresh = keyFor(name, "fresh");
  const stale = keyFor(name, "stale");

  try {
    const hit = await read(cache, fresh);
    if (hit) return hit;
  } catch {}

  try {
    const { value, ttl: ttlOverride } = await producer();
    const freshTtl = ttlOverride ?? ttl;
    const job = Promise.all([write(cache, fresh, value, freshTtl), write(cache, stale, value, STALE_SECONDS)]).catch(() => {});
    if (context?.waitUntil) context.waitUntil(job);
    else await job;
    return value;
  } catch (err) {
    const old = await read(cache, stale).catch(() => null);
    if (old) return { ...old, stale: true };
    throw err;
  }
}
