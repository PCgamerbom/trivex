import { test } from "node:test";
import assert from "node:assert/strict";

// ---- minimal mocks of the Workers runtime ----
const store = new Map();
globalThis.caches = {
  default: {
    async match(req) { const v = store.get(req.url); return v ? new Response(v) : undefined; },
    async put(req, res) { store.set(req.url, await res.text()); },
  },
};

let failRoblox = false;
let failV1 = false;
let bustPending = false;
globalThis.fetch = async (url, opts = {}) => {
  if (failRoblox) return new Response("nope", { status: 500 });
  const u = new URL(url);
  const ok = (b) => new Response(JSON.stringify(b), { status: 200 });
  if (u.hostname === "catalog.roblox.com") {
    if (failV1 && u.pathname.startsWith("/v1/")) return new Response("Too many", { status: 429 });
    assert.equal(u.searchParams.get("CreatorType"), "2");
    assert.equal(u.searchParams.get("CreatorTargetId"), "931469259");
    return ok({
      nextPageCursor: null,
      data: [
        { id: 111, itemType: "Asset", name: "Chrome Halo", price: 75, assetType: 8, priceStatus: null },
        { id: 222, itemType: "Asset", name: "Free Wings", price: 0, assetType: 46, priceStatus: "Free" },
      ],
    });
  }
  if (u.hostname === "thumbnails.roblox.com") {
    const ids = (u.searchParams.get("assetIds") || u.searchParams.get("groupIds") || u.searchParams.get("userIds") || "").split(",");
    const pending = bustPending && u.pathname === "/v1/users/avatar-bust";
    return ok({ data: ids.map((id) => ({ targetId: Number(id), state: pending ? "Pending" : "Completed", imageUrl: `https://tr.rbxcdn.com/${id}.png` })) });
  }
  if (u.hostname === "groups.roblox.com") return ok({ name: "G", description: "", memberCount: 42 });
  if (u.hostname === "users.roblox.com" && u.pathname === "/v1/users") {
    return ok({ data: JSON.parse(opts.body).userIds.map((id) => ({ id, name: `u${id}`, displayName: `U${id}` })) });
  }
  if (u.pathname === "/v1/usernames/users") return ok({ data: [{ id: 7, name: "Tester" }] });
  if (u.pathname === "/v1/users/7") return ok({ id: 7, name: "Tester", displayName: "T", description: "hi", created: "2020-01-01" });
  throw new Error("unmocked " + url);
};

const ctx = (params = {}) => ({ env: {}, params, request: new Request("https://x.test/api"), waitUntil: (p) => p });

test("products: real fields, prices and cache", async () => {
  const { onRequestGet } = await import("./functions/api/products.js");
  const res = await onRequestGet(ctx());
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.count, 2);
  assert.equal(body.products[0].price, 75);
  assert.equal(body.products[0].category, "Hats");
  assert.equal(body.products[0].url, "https://www.roblox.com/catalog/111/");
  assert.equal(body.products[0].image, "https://tr.rbxcdn.com/111.png");
  assert.equal(body.products[1].price, 0);
});

test("products: serves stale copy when Roblox fails", async () => {
  const { onRequestGet } = await import("./functions/api/products.js");
  for (const k of [...store.keys()]) if (k.includes("/fresh/")) store.delete(k);
  failRoblox = true;
  const res = await onRequestGet(ctx());
  failRoblox = false;
  assert.equal(res.status, 200);
  assert.equal((await res.json()).stale, true);
});

test("products: 502 JSON error with empty cache", async () => {
  const { onRequestGet } = await import("./functions/api/products.js");
  store.clear();
  failRoblox = true;
  const res = await onRequestGet(ctx());
  failRoblox = false;
  assert.equal(res.status, 502);
  assert.ok((await res.json()).error);
});

test("groups + creators", async () => {
  const g = await (await (await import("./functions/api/groups.js")).onRequestGet(ctx())).json();
  assert.equal(g.groups.length, 3);
  assert.equal(g.groups[0].members, 42);
  const c = await (await (await import("./functions/api/creators.js")).onRequestGet(ctx())).json();
  assert.deepEqual(c.creators.map((x) => x.role), ["OWNER", "UGC CREATOR & 3D MODELER", "OWNER"]);
  assert.ok(c.creators[0].avatar.startsWith("https://tr.rbxcdn.com/"));
});

test("profile: validates username and resolves", async () => {
  const { onRequestGet } = await import("./functions/api/roblox/profile/[username].js");
  assert.equal((await onRequestGet(ctx({ username: "a!" }))).status, 400);
  const body = await (await onRequestGet(ctx({ username: "Tester" }))).json();
  assert.equal(body.id, 7);
  assert.equal(body.profileUrl, "https://www.roblox.com/users/7/profile");
});

test("products: falls back to v2 endpoint when v1 is rate limited", async () => {
  const { onRequestGet } = await import("./functions/api/products.js");
  store.clear();
  failV1 = true;
  const res = await onRequestGet(ctx());
  failV1 = false;
  assert.equal(res.status, 200);
  assert.equal((await res.json()).count, 2);
});

test("creators: falls back to headshot when bust is pending", async () => {
  const { onRequestGet } = await import("./functions/api/creators.js");
  store.clear();
  bustPending = true;
  const body = await (await onRequestGet(ctx())).json();
  bustPending = false;
  assert.ok(body.creators.every((c) => c.avatar));
});

test("products: error detail names every attempt", async () => {
  const { onRequestGet } = await import("./functions/api/products.js");
  store.clear();
  failRoblox = true;
  const body = await (await onRequestGet(ctx())).json();
  failRoblox = false;
  assert.match(body.detail, /v1:.*v2:/);
});
