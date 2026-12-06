import { productCard } from "./productCard.js";
import { productSkeletons } from "./skeleton.js";
import { timeAgo } from "./util.js";

const SORTS = {
  new: (a, b) => a.order - b.order,
  "price-asc": (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
  "price-desc": (a, b) => (b.price ?? -1) - (a.price ?? -1),
  name: (a, b) => a.name.localeCompare(b.name),
};

export function filterProducts(products, { q, cat, sort, min, max }) {
  const needle = q.trim().toLowerCase();
  const lo = min === "" ? -Infinity : Number(min);
  const hi = max === "" ? Infinity : Number(max);
  return products
    .filter((p) => (!cat || p.category === cat) && (!needle || `${p.name} ${p.category}`.toLowerCase().includes(needle)) && (p.price ?? 0) >= lo && (p.price ?? 0) <= hi)
    .sort(SORTS[sort] || SORTS.new);
}

export function mountCatalog(root, ctx) {
  const { state } = ctx;
  const f = state.filters;
  const params = new URLSearchParams(location.search);
  if ([...params].length) {
    f.q = params.get("q") || "";
    f.cat = params.get("cat") || "";
    f.sort = SORTS[params.get("sort")] ? params.get("sort") : "new";
    f.min = params.get("min") || "";
    f.max = params.get("max") || "";
  }
  const search = document.getElementById("search");
  search.value = f.q;

  root.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1>Catalog</h1>
        <p class="muted">Every accessory from the official TriveX UGC store, pulled live from Roblox.</p>
      </header>
      <div class="toolbar glass">
        <div class="chips" id="chips" role="group" aria-label="Categories"></div>
        <div class="controls">
          <label class="field">Sort by
            <select id="sort">
              <option value="new">Newest</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="name">Name A–Z</option>
            </select>
          </label>
          <label class="field">Min price<input id="min" type="number" min="0" inputmode="numeric" placeholder="0"></label>
          <label class="field">Max price<input id="max" type="number" min="0" inputmode="numeric" placeholder="Any"></label>
          <button class="btn btn-ghost btn-sm" id="reset" type="button">Reset filters</button>
          <span class="result-count" id="count" aria-live="polite"></span>
        </div>
      </div>
      <div class="grid" id="grid"></div>
    </section>`;

  const $chips = root.querySelector("#chips");
  const $grid = root.querySelector("#grid");
  const $count = root.querySelector("#count");
  const $sort = root.querySelector("#sort");
  const $min = root.querySelector("#min");
  const $max = root.querySelector("#max");
  let chipsKey = "";

  $sort.value = f.sort;
  $min.value = f.min;
  $max.value = f.max;

  const syncUrl = () => {
    const qs = new URLSearchParams();
    if (f.q) qs.set("q", f.q);
    if (f.cat) qs.set("cat", f.cat);
    if (f.sort !== "new") qs.set("sort", f.sort);
    if (f.min !== "") qs.set("min", f.min);
    if (f.max !== "") qs.set("max", f.max);
    const s = qs.toString();
    history.replaceState(null, "", "/catalog" + (s ? `?${s}` : ""));
  };

  function renderChips() {
    const cats = ["", ...state.categories];
    const key = cats.join("|");
    if (key !== chipsKey) {
      chipsKey = key;
      $chips.innerHTML = cats.map((c) => `<button class="chip" type="button" data-cat="${c.replace(/"/g, "&quot;")}" aria-pressed="false">${c || "All"}</button>`).join("");
    }
    $chips.querySelectorAll(".chip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === f.cat)));
  }

  function renderGrid() {
    const { status, products } = state;
    if (!products.length) {
      $count.textContent = "";
      $grid.innerHTML = status === "error"
        ? `<div class="state" style="grid-column:1/-1"><h3>Catalog unavailable</h3><p>We couldn't reach Roblox right now. Your filters are safe — try again in a moment.</p><button class="btn btn-ghost" data-retry>Try again</button></div>`
        : status === "ready"
          ? `<div class="state" style="grid-column:1/-1"><h3>No accessories on sale yet</h3><p>New drops will appear here automatically.</p></div>`
          : productSkeletons(12);
      return;
    }
    const list = filterProducts(products, f);
    $count.textContent = `${list.length} of ${products.length} accessories` + (state.updatedAt ? ` · updated ${timeAgo(state.updatedAt)}` : "");
    $grid.innerHTML = list.length
      ? list.map(productCard).join("")
      : `<div class="state" style="grid-column:1/-1"><h3>Nothing matches</h3><p>Try a different search, category or price range.</p><button class="btn btn-ghost" data-reset>Clear filters</button></div>`;
  }

  const apply = () => { renderChips(); renderGrid(); syncUrl(); };
  const reset = () => {
    Object.assign(f, { q: "", cat: "", sort: "new", min: "", max: "" });
    search.value = ""; $sort.value = "new"; $min.value = ""; $max.value = "";
    apply();
  };

  $chips.addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (b) { f.cat = b.dataset.cat; apply(); }
  });
  $sort.addEventListener("change", () => { f.sort = $sort.value; apply(); });
  $min.addEventListener("input", () => { f.min = $min.value; apply(); });
  $max.addEventListener("input", () => { f.max = $max.value; apply(); });
  root.querySelector("#reset").addEventListener("click", reset);
  root.addEventListener("click", (e) => { if (e.target.closest("[data-reset]")) reset(); });

  return { update: apply, applyFilters: apply };
}
