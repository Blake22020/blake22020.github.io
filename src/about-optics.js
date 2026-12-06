import { glassContour, joinGlass } from './glass-contour.js';
import { createOpticsRenderer } from './optics-renderer.js';

function lensGeometry(width, height, progress) {
  const phase = progress * Math.PI * 2;
  const swing = Math.sin(phase);
  const drift = Math.cos(phase);
  const approach = Math.sin(progress * Math.PI) ** 8;
  const size = Math.min(width, height * 1.16);
  const large = {
    x: width * (.33 + .04 * swing),
    y: height * (.35 - .06 * drift),
    radius: size * .208,
  };
  const small = {
    x: width * (.79 - .16 * approach - .025 * swing),
    y: height * (.76 - .15 * approach + .065 * drift),
    radius: size * .104,
  };
  return { large, small, reach: size * .106 };
}

export function mountAboutOptics(motion) {
  const panel = document.querySelector('.about-optics');
  const glass = panel.querySelector('.optics-glass');
  const rims = glass.querySelectorAll('path');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduceTransparency = matchMedia('(prefers-reduced-transparency: reduce)');
  const canvas = panel.querySelector('.optics-art');
  let renderer;
  let frame = 0;
  let previousState;

  function update() {
    frame = 0;
    const { top, bottom } = panel.getBoundingClientRect();
    const width = panel.clientWidth;
    const height = panel.clientHeight;
    if (!width || !height || bottom <= 0 || top >= innerHeight) return;

    const still = reduceMotion.matches || motion.getAttribute('aria-pressed') === 'true'
      || document.documentElement.dataset.motion === 'off';
    const transparent = !reduceTransparency.matches;
    const progress = still ? .5 : Math.min(1, Math.max(0, (innerHeight - top) / (innerHeight + height)));
    const state = [width, height, progress, still, transparent].join(',');
    if (state === previousState) return;
    previousState = state;

    const contraction = progress * progress * (3 - 2 * progress);
    const spacing = 1.48 - contraction * .96;
    const geometry = lensGeometry(width, height, still ? 0 : progress);
    if (transparent && renderer === undefined) renderer = createOpticsRenderer(canvas);
    if (transparent && renderer?.(width, height, geometry, spacing)) {
      panel.classList.add('has-live-art');
      return;
    }

    panel.classList.remove('has-live-art');
    panel.style.setProperty('--rings-spacing', spacing + 'px');
    const { large, small, reach } = geometry;
    const path = glassContour(width, height, (x, y) => joinGlass(
      Math.hypot(x - large.x, y - large.y) - large.radius,
      Math.hypot(x - small.x, y - small.y) - small.radius,
      reach,
    ));
    glass.style.setProperty('--optics-shape', 'path(evenodd, "' + path + '")');
    rims.forEach(rim => rim.setAttribute('d', path));
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer = null;
    previousState = undefined;
    schedule();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    renderer = createOpticsRenderer(canvas);
    previousState = undefined;
    schedule();
  });

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  reduceMotion.addEventListener('change', schedule);
  reduceTransparency.addEventListener('change', schedule);
  const motionObserver = new MutationObserver(schedule);
  motionObserver.observe(motion, { attributeFilter: ['aria-pressed'] });
  motionObserver.observe(document.documentElement, { attributeFilter: ['data-motion'] });
  new ResizeObserver(schedule).observe(panel);
  schedule();
}
