import { settings } from "../../../_lib/config.js";
import { cached } from "../../../_lib/cache.js";
import { handle, json } from "../../../_lib/http.js";
import { fetchProfile } from "../../../_lib/roblox.js";

// GET /api/roblox/profile/:username
export const onRequestGet = (context) =>
  handle(context, async () => {
    const username = String(context.params.username || "");
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return json({ error: "Invalid Roblox username" }, { status: 400 });
    const s = settings(context.env);
    const data = await cached(context, `profile:${username.toLowerCase()}`, s.profileTtl, () => fetchProfile(username, s));
    return json(data, { ttl: s.profileTtl });
  });
