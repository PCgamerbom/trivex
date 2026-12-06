// Frontend client for our own API (/api/*). Never talks to Roblox directly.
async function request(path, timeout = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(path, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const memo = new Map();
function load(key, path, force = false) {
  if (!force && memo.has(key)) return memo.get(key);
  const p = request(path).catch((err) => {
    memo.delete(key); // never memoise a failure
    throw err;
  });
  memo.set(key, p);
  return p;
}

export const getProducts = (force) => load("products", "/api/products", force);
export const getGroups = (force) => load("groups", "/api/groups", force);
export const getCreators = (force) => load("creators", "/api/creators", force);
