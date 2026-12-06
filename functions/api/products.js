import { settings } from "../_lib/config.js";
import { cached } from "../_lib/cache.js";
import { handle, json } from "../_lib/http.js";
import { fetchGroupProducts } from "../_lib/roblox.js";

// GET /api/products  ->  every on-sale item of the TriveX UGC group, with real images and prices.
export const onRequestGet = (context) =>
  handle(context, async () => {
    const s = settings(context.env);
    const data = await cached(context, `products:${s.ugcGroupId}`, s.catalogTtl, () => fetchGroupProducts(s));
    return json(data, { ttl: s.catalogTtl });
  });
