import { esc, LOGO, safeUrl } from "./util.js";
import { productCard, productKey } from "./productCard.js";
import { productSkeletons } from "./skeleton.js";

export function mountHome(root, ctx) {
  root.innerHTML = `
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <h1 id="hero-title"><span>DEFINE</span><span>YOUR</span><span>STYLE.</span></h1>
        <p>Discover exclusive UGC made by TriveX creators.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="/catalog" data-link>Explore Collection</a>
          <a class="btn btn-ghost" href="/groups" data-link>Our communities</a>
        </div>
      </div>
      <div class="stage" id="stage" aria-label="Showcase of TriveX accessories"></div>
    </section>
    <section class="page banner-wrap" aria-label="Featured collection">
      <a class="banner glass" href="/catalog" data-link>
        <img src="/banner.webp" alt="Five TriveX horned accessories glowing in blue, green, yellow, orange and red" width="930" height="310" loading="lazy" decoding="async">
        <span class="btn btn-primary btn-sm banner-cta">Explore Collection</span>
      </a>
    </section>
    <section class="page" aria-labelledby="latest-title">
      <div class="section-head">
        <h2 id="latest-title" class="chrome-text">Latest drops</h2>
        <a class="btn btn-ghost btn-sm" href="/catalog" data-link>View full catalog</a>
      </div>
      <div class="grid" id="latest"></div>
    </section>`;

  const stage = root.querySelector("#stage");
  const latest = root.querySelector("#latest");
  let ringKey = null;

  stage.addEventListener("pointermove", (e) => {
    const tilt = stage.querySelector(".tilt");
    if (!tilt) return;
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    tilt.style.setProperty("--ry", `${(x * 26).toFixed(1)}deg`);
    tilt.style.setProperty("--rx", `${(-8 - y * 18).toFixed(1)}deg`);
  });
  stage.addEventListener("pointerleave", () => {
    const tilt = stage.querySelector(".tilt");
    tilt?.style.removeProperty("--ry");
    tilt?.style.removeProperty("--rx");
  });

  function renderRing() {
    const items = ctx.state.products.filter((p) => safeUrl(p.image, "img")).slice(0, 8);
    const key = items.map(productKey).join(",");
    if (key === ringKey) return; // keep the rotation running when nothing changed
    ringKey = key;
    if (!items.length) {
      stage.innerHTML = `<div class="stage-empty"><img src="${LOGO}" alt="" width="260" height="260"></div>`;
      return;
    }
    stage.innerHTML = `
      <div class="tilt"><div class="ring">
        ${items.map((p, i) => `
          <button class="ring-item" data-view data-key="${productKey(p)}" style="--a:${(360 / items.length) * i}deg" aria-label="View ${esc(p.name)}">
            <span class="face"><img src="${esc(safeUrl(p.image, "img"))}" alt="" width="190" height="190" decoding="async"></span>
          </button>`).join("")}
      </div></div>`;
  }

  function renderLatest() {
    const { status, products } = ctx.state;
    if (products.length) latest.innerHTML = products.slice(0, 4).map(productCard).join("");
    else if (status === "error") latest.innerHTML = `<div class="state" style="grid-column:1/-1"><h3>Catalog unavailable</h3><p>We couldn't reach Roblox right now.</p><button class="btn btn-ghost" data-retry>Try again</button></div>`;
    else latest.innerHTML = productSkeletons(4);
  }

  return { update() { renderRing(); renderLatest(); } };
}
