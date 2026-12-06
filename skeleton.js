export function productSkeletons(n = 8) {
  return Array.from({ length: n }, () => `
    <article class="card glass skel" aria-hidden="true">
      <div class="card-media"></div>
      <div class="card-body"><i style="width:40%"></i><i style="width:85%"></i><i style="width:30%"></i></div>
    </article>`).join("");
}

export function blockSkeleton(n, cls) {
  return Array.from({ length: n }, () => `<div class="${cls} glass skel" style="min-height:220px" aria-hidden="true"><i style="width:60%;margin:1.5rem"></i></div>`).join("");
}
