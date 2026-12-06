import { getProducts } from "./api.js";
import { LOGO } from "./util.js";
import { mountHome } from "./hero.js";
import { mountCatalog } from "./catalog.js";
import { mountGroups } from "./groups.js";
import { mountCreators } from "./creators.js";
import { initModal, openProduct } from "./productModal.js";
import { productKey } from "./productCard.js";

const state = {
  products: [],
  categories: [],
  updatedAt: null,
  status: "loading", // loading | ready | error
  filters: { q: "", cat: "", sort: "new", min: "", max: "" },
};

const ROUTES = {
  "/": { mount: mountHome, title: "TRIVEX — Define your style" },
  "/catalog": { mount: mountCatalog, title: "Catalog — TRIVEX" },
  "/groups": { mount: mountGroups, title: "Our communities — TRIVEX" },
  "/creators": { mount: mountCreators, title: "Meet the team — TRIVEX" },
};

const $view = document.getElementById("view");
const $search = document.getElementById("search");
const $nav = document.getElementById("nav");
const $burger = document.getElementById("burger");
let current = null;
let currentPath = "/";

// ---------- data ----------
let retryTimer;
async function loadProducts(force = false) {
  if (!state.products.length) state.status = "loading";
  try {
    const data = await getProducts(force);
    state.products = data.products || [];
    state.categories = data.categories || [];
    state.updatedAt = data.updatedAt;
    state.status = "ready";
  } catch {
    if (!state.products.length) {
      state.status = "error"; // keep showing old data if a refresh fails
      clearTimeout(retryTimer);
      retryTimer = setTimeout(() => loadProducts(true), 8000); // try again by itself
    }
  }
  current?.update?.();
}
const dataReady = loadProducts();

// Catalog updates itself: poll every 5 minutes and when the tab becomes visible again.
let lastFetch = Date.now();
const refresh = () => { lastFetch = Date.now(); loadProducts(true); };
setInterval(() => { if (!document.hidden) refresh(); }, 5 * 60 * 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && Date.now() - lastFetch > 5 * 60 * 1000) refresh();
});

// ---------- routing ----------
function render(path) {
  const route = ROUTES[path] || ROUTES["/"];
  currentPath = ROUTES[path] ? path : "/";
  current?.destroy?.();
  $view.innerHTML = "";
  current = route.mount($view, { state });
  current?.update?.();
  document.title = route.title;
  document.querySelectorAll("[data-route]").forEach((a) => {
    if (a.dataset.route === currentPath) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  closeMenu();
  window.scrollTo({ top: 0 });
}

function navigate(url, { replace = false } = {}) {
  const u = new URL(url, location.origin);
  const go = () => {
    history[replace ? "replaceState" : "pushState"](null, "", u.pathname + u.search);
    render(u.pathname.replace(/\/+$/, "") || "/");
  };
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(go);
  else go();
}

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-link]");
  if (a && !e.defaultPrevented && e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
    e.preventDefault();
    navigate(a.getAttribute("href"));
    return;
  }
  const view = e.target.closest("[data-view]");
  if (view) {
    const p = state.products.find((x) => productKey(x) === view.dataset.key);
    if (p) openProduct(p);
    return;
  }
  if (e.target.closest("[data-retry]")) {
    state.status = "loading";
    current?.update?.();
    refresh();
  }
});
window.addEventListener("popstate", () => render(location.pathname.replace(/\/+$/, "") || "/"));

// ---------- search (header) ----------
$search.addEventListener("input", () => {
  state.filters.q = $search.value;
  if (currentPath === "/catalog") current.applyFilters();
  else navigate("/catalog" + ($search.value ? `?q=${encodeURIComponent($search.value)}` : ""));
});
$search.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); if (currentPath !== "/catalog") navigate("/catalog?q=" + encodeURIComponent($search.value)); }
});

// ---------- mobile menu ----------
function closeMenu() {
  $nav.classList.remove("is-open");
  $burger.setAttribute("aria-expanded", "false");
  $burger.setAttribute("aria-label", "Open menu");
}
$burger.addEventListener("click", () => {
  const open = $nav.classList.toggle("is-open");
  $burger.setAttribute("aria-expanded", String(open));
  $burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

// ---------- small details ----------
document.addEventListener("pointermove", (e) => {
  const g = e.target.closest?.(".glass");
  if (!g) return;
  const r = g.getBoundingClientRect();
  g.style.setProperty("--mx", `${e.clientX - r.left}px`);
  g.style.setProperty("--my", `${e.clientY - r.top}px`);
}, { passive: true });

// Broken Roblox thumbnail? Fall back to the logo instead of a broken-image icon.
document.addEventListener("error", (e) => {
  const img = e.target;
  if (img.tagName === "IMG" && !img.dataset.fallback) {
    img.dataset.fallback = "1";
    img.src = LOGO;
    img.classList.add("fallback-img");
  }
}, true);

document.getElementById("year").textContent = new Date().getFullYear();
initModal();

// ---------- boot ----------
render(location.pathname.replace(/\/+$/, "") || "/");

const loader = document.getElementById("loader");
const minShow = new Promise((r) => setTimeout(r, 1000));
const maxWait = new Promise((r) => setTimeout(r, 3500));
Promise.all([minShow, Promise.race([dataReady, maxWait])]).then(() => {
  loader.classList.add("is-done");
  document.body.classList.remove("is-loading");
  setTimeout(() => loader.remove(), 800);
});
