// Central, non-secret configuration. Secrets only ever come from `env`.

export const GROUPS = [
  {
    id: 931469259,
    slug: "trivex-ugc",
    name: "TriveX UGC",
    url: "https://www.roblox.com/communities/931469259/TriveX-UGC",
    fallbackDescription: "The official TriveX store. Every UGC accessory we publish lives here.",
  },
  {
    id: 103155975,
    slug: "trivex",
    name: "TriveX",
    url: "https://www.roblox.com/communities/103155975/TriveX",
    fallbackDescription: "The main TriveX community: news, drops and the people behind them.",
  },
  {
    id: 592553831,
    slug: "trivex-girl",
    name: "TriveX Girl",
    url: "https://www.roblox.com/communities/592553831/TriveX-Girl",
    fallbackDescription: "The TriveX community for girls' styles and looks.",
  },
];

export const CREATORS = [
  {
    username: "xXyo2_12",
    userId: 1950281198,
    role: "OWNER",
    profileUrl: "https://www.roblox.com/users/1950281198/profile",
  },
  {
    username: "PCgamerbom",
    userId: 2281180949,
    role: "UGC CREATOR & 3D MODELER",
    profileUrl: "https://www.roblox.com/users/2281180949/profile",
  },
  {
    username: "VictorHarinos",
    userId: 910078449,
    role: "CO-OWNER",
    profileUrl: "https://www.roblox.com/users/910078449/profile",
  },
];

// Roblox AssetType enum ids -> friendly category names (only the ones UGC/catalog items use).
export const ASSET_TYPES = {
  2: "T-Shirts",
  8: "Hats",
  11: "Shirts",
  12: "Pants",
  17: "Heads",
  18: "Faces",
  41: "Hair",
  42: "Face accessories",
  43: "Neck accessories",
  44: "Shoulder accessories",
  45: "Front accessories",
  46: "Back accessories",
  47: "Waist accessories",
  64: "Layered clothing",
  65: "Layered clothing",
  66: "Layered clothing",
  67: "Layered clothing",
  68: "Layered clothing",
  69: "Layered clothing",
  70: "Shoes",
  71: "Shoes",
  72: "Layered clothing",
  61: "Emotes",
};

const num = (v, d) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : d;
};

export function settings(env = {}) {
  return {
    ugcGroupId: String(env.UGC_GROUP_ID || GROUPS[0].id),
    catalogTtl: num(env.CATALOG_TTL_SECONDS, 300),
    profileTtl: num(env.PROFILE_TTL_SECONDS, 3600),
    thumbSize: /^\d{2,3}x\d{2,3}$/.test(env.THUMBNAIL_SIZE || "") ? env.THUMBNAIL_SIZE : "420x420",
    proxyDomain: (env.ROBLOX_PROXY_DOMAIN || "").trim().replace(/^https?:\/\//, "").replace(/\/+$/, ""),
    maxPages: 10,
  };
}
