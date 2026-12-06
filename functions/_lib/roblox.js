// Roblox integration. Only documented/public endpoints are used:
//   catalog.roblox.com    GET  /v1/search/items/details   (group items, creator filter)
//   thumbnails.roblox.com GET  /v1/assets | /v1/bundles/thumbnails | /v1/groups/icons | /v1/users/avatar-bust
//   groups.roblox.com     GET  /v1/groups/{id}
//   users.roblox.com      POST /v1/users | /v1/usernames/users,  GET /v1/users/{id}
import { ASSET_TYPES, CREATORS, GROUPS } from "./config.js";
import { fetchJson, UpstreamError } from "./http.js";

const host = (sub, s) => (s.proxyDomain ? `https://${sub}.${s.proxyDomain}` : `https://${sub}.roblox.com`);
const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

// ---------- thumbnails ----------
async function thumbs(kind, ids, s, extra = "") {
  const out = new Map();
  if (!ids.length) return out;
  const paths = {
    assets: ["/v1/assets", "assetIds"],
    bundles: ["/v1/bundles/thumbnails", "bundleIds"],
    groups: ["/v1/groups/icons", "groupIds"],
    busts: ["/v1/users/avatar-bust", "userIds"],
  };
  const [path, param] = paths[kind];
  const batches = await Promise.all(
    chunk(ids, 100).map((part) =>
      fetchJson(`${host("thumbnails", s)}${path}?${param}=${part.join(",")}&size=${s.thumbSize}&format=Png${extra}`).catch(() => ({ data: [] }))
    )
  );
  for (const { data = [] } of batches) {
    for (const t of data) out.set(Number(t.targetId), t.state === "Completed" ? t.imageUrl : null);
  }
  return out;
}

// ---------- catalog / products ----------
export async function fetchGroupProducts(s) {
  const items = [];
  let cursor = "";
  for (let page = 0; page < s.maxPages; page++) {
    const qs = new URLSearchParams({
      Category: "1",
      CreatorType: "2",
      CreatorTargetId: s.ugcGroupId,
      SortType: "3",
      Limit: "120",
    });
    if (cursor) qs.set("Cursor", cursor);
    const res = await fetchJson(`${host("catalog", s)}/v1/search/items/details?${qs}`);
    items.push(...(res.data || []));
    cursor = res.nextPageCursor;
    if (!cursor) break;
  }

  const unique = [...new Map(items.map((i) => [`${i.itemType}:${i.id}`, i])).values()];
  const assetIds = unique.filter((i) => i.itemType !== "Bundle").map((i) => i.id);
  const bundleIds = unique.filter((i) => i.itemType === "Bundle").map((i) => i.id);
  const [assetThumbs, bundleThumbs] = await Promise.all([thumbs("assets", assetIds, s), thumbs("bundles", bundleIds, s)]);

  let pending = 0;
  const products = unique.map((i, order) => {
    const isBundle = i.itemType === "Bundle";
    const image = (isBundle ? bundleThumbs : assetThumbs).get(Number(i.id)) || null;
    if (!image) pending++;
    const free = i.priceStatus === "Free" || i.price === 0;
    const onSale = i.priceStatus !== "Off Sale";
    return {
      id: i.id,
      type: isBundle ? "bundle" : "asset",
      name: i.name,
      description: i.description || "",
      price: free ? 0 : Number.isFinite(i.price) ? i.price : Number.isFinite(i.lowestPrice) ? i.lowestPrice : null,
      onSale,
      category: isBundle ? "Bundles" : ASSET_TYPES[i.assetType] || "Accessories",
      image,
      url: `https://www.roblox.com/${isBundle ? "bundles" : "catalog"}/${i.id}/`,
      favorites: i.favoriteCount ?? 0,
      order,
    };
  });

  return {
    // Thumbnails that Roblox is still generating get a short cache so they appear soon.
    ttl: pending ? 30 : undefined,
    value: {
      updatedAt: new Date().toISOString(),
      groupId: Number(s.ugcGroupId),
      count: products.length,
      categories: [...new Set(products.map((p) => p.category))].sort(),
      products,
    },
  };
}

// ---------- groups ----------
export async function fetchGroups(s) {
  const [infos, icons] = await Promise.all([
    Promise.all(GROUPS.map((g) => fetchJson(`${host("groups", s)}/v1/groups/${g.id}`).catch(() => null))),
    thumbs("groups", GROUPS.map((g) => g.id), s, "&isCircular=false"),
  ]);
  const groups = GROUPS.map((g, i) => {
    const info = infos[i];
    const description = (info?.description || "").trim();
    return {
      id: g.id,
      slug: g.slug,
      name: info?.name || g.name,
      description: description || g.fallbackDescription,
      members: info?.memberCount ?? null,
      verified: Boolean(info?.hasVerifiedBadge),
      icon: icons.get(g.id) || null,
      url: g.url,
    };
  });
  if (infos.every((x) => !x) && ![...icons.values()].some(Boolean)) throw new UpstreamError("Roblox groups API unavailable");
  return { value: { updatedAt: new Date().toISOString(), groups } };
}

// ---------- creators ----------
export async function fetchCreators(s) {
  const ids = CREATORS.map((c) => c.userId);
  const [users, busts] = await Promise.all([
    fetchJson(`${host("users", s)}/v1/users`, { method: "POST", body: { userIds: ids, excludeBannedUsers: false } }).catch(() => ({ data: [] })),
    thumbs("busts", ids, s),
  ]);
  const byId = new Map((users.data || []).map((u) => [u.id, u]));
  const creators = CREATORS.map((c) => {
    const u = byId.get(c.userId);
    return {
      userId: c.userId,
      username: u?.name || c.username,
      displayName: u?.displayName || c.username,
      verified: Boolean(u?.hasVerifiedBadge),
      role: c.role,
      avatar: busts.get(c.userId) || null,
      profileUrl: c.profileUrl,
    };
  });
  return { value: { updatedAt: new Date().toISOString(), creators } };
}

// ---------- single profile ----------
export async function fetchProfile(username, s) {
  const lookup = await fetchJson(`${host("users", s)}/v1/usernames/users`, {
    method: "POST",
    body: { usernames: [username], excludeBannedUsers: true },
  });
  const hit = lookup.data?.[0];
  if (!hit) throw Object.assign(new UpstreamError("User not found", 404), { status: 404 });

  const [user, busts] = await Promise.all([fetchJson(`${host("users", s)}/v1/users/${hit.id}`), thumbs("busts", [hit.id], s)]);
  return {
    value: {
      id: user.id,
      username: user.name,
      displayName: user.displayName,
      description: user.description || "",
      created: user.created,
      verified: Boolean(user.hasVerifiedBadge),
      avatar: busts.get(hit.id) || null,
      profileUrl: `https://www.roblox.com/users/${user.id}/profile`,
    },
  };
}
