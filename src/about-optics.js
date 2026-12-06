import { glassContour, joinGlass } from './glass-contour.js';
import { createGlassFilter, supportsGlassRefraction } from './glass.js';
import { createLiveRefraction } from './live-refraction.js';

function lensField(width, height, progress) {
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
  const reach = size * .106;

  return (x, y) => joinGlass(
    Math.hypot(x - large.x, y - large.y) - large.radius,
    Math.hypot(x - small.x, y - small.y) - small.radius,
    reach,
  );
}

function paintRefraction(context, lens, width, height, distance) {
  const scale = Math.min(1, 320 / Math.max(width, height));
  const columns = Math.ceil(width * scale);
  const rows = Math.ceil(height * scale);
  const stepX = width / columns;
  const stepY = height / rows;
  const bevel = Math.min(36, width * .105);
  context.canvas.width = columns;
  context.canvas.height = rows;
  const pixels = context.createImageData(columns, rows);
  const data = pixels.data;
  for (let row = 0; row < rows; row++) {
    const y = (row + .5) * stepY;
    for (let col = 0; col < columns; col++) {
      const x = (col + .5) * stepX;
      const index = (row * columns + col) * 4;
      data[index] = data[index + 1] = 128;
      data[index + 3] = 255;
      const depth = -distance(x, y);
      if (depth < -stepX || depth >= bevel) continue;

      const normalX = distance(x + 1, y) - distance(x - 1, y);
      const normalY = distance(x, y + 1) - distance(x, y - 1);
      const magnitude = Math.hypot(normalX, normalY) || 1;
      const strength = 88 * (1 - Math.max(0, depth) / bevel) ** 2 / magnitude;
      data[index] -= normalX * strength;
      data[index + 1] -= normalY * strength;
    }
  }
  context.putImageData(pixels, 0, 0);
  lens.setAttribute('width', width);
  lens.setAttribute('height', height);
  lens.setAttribute('href', context.canvas.toDataURL());
}

export function mountAboutOptics(motion) {
  const panel = document.querySelector('.about-optics');
  const glass = panel.querySelector('.optics-glass');
  const rims = glass.querySelectorAll('path');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduceTransparency = matchMedia('(prefers-reduced-transparency: reduce)');
  const context = supportsGlassRefraction() && document.createElement('canvas').getContext('2d');
  const lens = context && createGlassFilter('about-liquid-lens', 94);
  let frame = 0;
  let idleTimer;
  let lastWidth, lastHeight, lastProgress, lastStill;
  let distance, liveTexture;
  let lastLiveFrame = -Infinity;
  let liveDirty = true;
  let opticsReady = false;

  function update(time) {
    frame = 0;
    const { top, bottom } = panel.getBoundingClientRect();
    const width = panel.clientWidth;
    const height = panel.clientHeight;
    const inView = bottom > 0 && top < innerHeight;
    if (!width || !height) return;

    const still = reduceMotion.matches || motion.getAttribute('aria-pressed') === 'true'
      || document.documentElement.dataset.motion === 'off';
    const progress = still ? .5 : Math.min(1, Math.max(0, (innerHeight - top) / (innerHeight + height)));
    const resized = width !== lastWidth || height !== lastHeight;
    if (resized && lens) {
      liveTexture = createLiveRefraction(width, height, 170);
      lens.setAttribute('width', width);
      lens.setAttribute('height', height);
      lastLiveFrame = -Infinity;
    }
    if (progress !== lastProgress || resized || still !== lastStill) {
      lastProgress = progress;
      lastWidth = width;
      lastHeight = height;
      lastStill = still;
      const contraction = progress * progress * (3 - 2 * progress);
      panel.style.setProperty('--rings-spacing', `${1.48 - contraction * .96}px`);
      distance = lensField(width, height, still ? 0 : progress);
      const path = glassContour(width, height, distance);
      glass.style.setProperty('--optics-shape', 'path(evenodd, "' + path + '")');
      rims.forEach(rim => rim.setAttribute('d', path));
      opticsReady = false;
      liveDirty = true;
    }

    clearTimeout(idleTimer);
    if (inView && lens && !reduceTransparency.matches) {
      if (liveDirty && (time - lastLiveFrame >= 32 || !glass.classList.contains('is-refractive'))) {
        liveTexture(lens, distance, Math.min(36, width * .105), 88);
        lastLiveFrame = time;
        liveDirty = false;
      }
      glass.classList.add('is-refractive');
      if (!opticsReady) {
        idleTimer = setTimeout(() => {
          paintRefraction(context, lens, width, height, distance);
          opticsReady = true;
          liveDirty = false;
        }, 140);
      }
    } else {
      glass.classList.remove('is-refractive');
    }
  }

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
