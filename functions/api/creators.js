import { settings } from "../_lib/config.js";
import { cached } from "../_lib/cache.js";
import { handle, json } from "../_lib/http.js";
import { fetchCreators } from "../_lib/roblox.js";

// GET /api/creators
export const onRequestGet = (context) =>
  handle(context, async () => {
    const s = settings(context.env);
    const data = await cached(context, "creators", s.profileTtl, () => fetchCreators(s));
    return json(data, { ttl: s.profileTtl });
  });
