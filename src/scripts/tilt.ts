// Pointer tilt: sets --px/--py (-1..1) on the hovered element; global.css turns them into 3D rotation.
const TARGETS = '.hero, .tile, .pcard, .product-media img';
let active: HTMLElement | null = null;

function reset() {
  active?.style.removeProperty('--px');
  active?.style.removeProperty('--py');
  active = null;
}

// Touch screens and reduced-motion users keep the flat layout.
if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
  document.addEventListener('pointermove', (event) => {
    const el = (event.target as Element).closest<HTMLElement>(TARGETS);
    if (el !== active) reset();
    if (!el) return;
    active = el;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--px', (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(2));
    el.style.setProperty('--py', (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(2));
  });
  document.documentElement.addEventListener('pointerleave', reset);
}

// Home hero: three.js is fetched only where the 3D plant shows (wide screens, motion allowed).
document.addEventListener('astro:page-load', () => {
  const hero = document.querySelector<HTMLElement>('.hero');
  if (hero && matchMedia('(min-width: 56rem) and (prefers-reduced-motion: no-preference)').matches) {
    import('./hero3d').then(({ mountHeroPlant }) => mountHeroPlant(hero));
  }
});
