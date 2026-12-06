import { createGlassFilter, supportsGlassRefraction } from './glass.js';
import { glassContour } from './glass-contour.js';

const padding = 12;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (from, to, amount) => from + (to - from) * amount;
const ease = t => t * t * (3 - 2 * t);
const tension = (progress, peak) => progress < peak
  ? ease(clamp(progress / peak))
  : ease(clamp((1 - progress) / (1 - peak)));

function roundedRect(left, top, width, height, radius) {
  return {
    x: left + width / 2,
    y: top + height / 2,
    radius,
    flatX: width / 2 - radius,
    flatY: height / 2 - radius,
  };
}

function distance(x, y, shape) {
  const dx = Math.abs(x - shape.x) - shape.flatX;
  const dy = Math.abs(y - shape.y) - shape.flatY;
  const edgeX = Math.max(dx, 0);
  const edgeY = Math.max(dy, 0);
  return Math.sqrt(edgeX * edgeX + edgeY * edgeY) + Math.min(Math.max(dx, dy), 0) - shape.radius;
}

function dropDistance(x, y, shape) {
  const across = (x - shape.x) / (shape.flatX + shape.radius);
  const down = (y - shape.y) / (shape.flatY + shape.radius);
  const horizontal = clamp(1 - down * down * .56);
  const vertical = clamp(1 - across * across * .65);
  const stretchX = (shape.pullRight * ease(clamp(across * 1.45)) -
    shape.pullLeft * ease(clamp(-across * 1.45))) * horizontal;
  const stretchY = shape.pullDown * ease(clamp(down * Math.sign(shape.pullDown) * 1.45)) * vertical;
  return distance(x - stretchX, y - stretchY, shape);
}

// Blend the distance fields before taking their outline, so the neck has its own normals.
function join(a, b, reach) {
  const overlap = Math.max(0, reach - Math.abs(a - b));
  return Math.min(a, b) - overlap * overlap / (4 * reach);
}

export function mountHeaderGlass() {
  const header = document.querySelector('.site-header');
  const bar = header.querySelector('.header-inner');
  const pane = header.querySelector('.header-glass');
  const sheen = pane.querySelector('canvas').getContext('2d');
  const outline = pane.querySelector('.header-rim path');
  const refraction = supportsGlassRefraction() && document.createElement('canvas').getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduceTransparency = matchMedia('(prefers-reduced-transparency: reduce)');
  const mobile = matchMedia('(max-width: 560px)');
  const controls = [...bar.querySelectorAll(':scope > .glass')];
  const lens = refraction && sheen && createGlassFilter('header-liquid-lens');
  let geometry, maps, lastProgress;
  let paintOptics, opticsProgress, idleTimer;
  let frame = 0;
  let progress;
  let speed = 0;
  let lastTime = 0;

  function measure() {
    const [brand, nav, language] = controls.map(element => ({
      left: element.offsetLeft + padding,
      top: element.offsetTop + padding,
      width: element.offsetWidth,
      height: element.offsetHeight,
    }));
    const width = bar.clientWidth + padding * 2;
    const height = bar.clientHeight + padding * 2;
    const center = nav.left + nav.width / 2;
    const halfWidth = Math.max(nav.width / 2, (brand.width + language.width + 12) / 2);
    const brandEnd = mobile.matches ? center - halfWidth : nav.left - brand.width - 4;
    const languageEnd = mobile.matches ? center + halfWidth - language.width : nav.left + nav.width + 4;
    const travelY = mobile.matches ? [3, -3, 3] : [0, 0, 0];
    const boxes = [brand, nav, language];
    const top = Math.min(...boxes.map((box, index) => box.top + travelY[index])) - 3;
    const bottom = Math.max(...boxes.map((box, index) => box.top + travelY[index] + box.height)) + 3;
    const left = Math.min(brandEnd, nav.left, languageEnd) - 4;
    const right = Math.max(brandEnd + brand.width, languageEnd + language.width, nav.left + nav.width) + 4;
    const combined = roundedRect(left, top, right - left, bottom - top, Math.min(29, (bottom - top) / 2));
    geometry = { width, height, boxes, travelX: [brandEnd - brand.left, 0, languageEnd - language.left], travelY, combined };

    pane.classList.remove('is-refractive');
    clearTimeout(idleTimer);
    opticsProgress = undefined;
    if (lens) {
      const density = Math.min(1, 960 / width);
      const w = Math.ceil(width * density);
      const h = Math.ceil(height * density);
      for (const context of [sheen, refraction]) {
        context.canvas.width = w;
        context.canvas.height = h;
      }
      lens.setAttribute('width', width);
      lens.setAttribute('height', height);
      maps = {
        w, h, dx: width / w, dy: height / h,
        field: new Float32Array(w * h),
        rim: sheen.createImageData(w, h),
        offsets: refraction.createImageData(w, h),
      };
    }
    lastProgress = undefined;
    schedule();
  }

  function render(morph) {
    const { width, height, boxes, travelX, travelY, combined } = geometry;
    const settled = ease(clamp((morph - .84) / .16));
    const draw = tension(morph, .76);
    const earlyDraw = .38 * tension(morph, .32) + .62 * tension(morph, .76);
    const reach = 9 + 35 * ease(morph);
    const isMobile = mobile.matches;
    const shapes = boxes.map(({ left, top, width, height }, index) => {
      const phase = index === 0 ? clamp((morph - .025) / .975) : morph;
      const movement = ease(phase);
      const x = travelX[index] * movement;
      const y = travelY[index] * movement;
      controls[index].style.translate = x + 'px ' + y + 'px';
      return {
        ...roundedRect(left + x, top + y, width, height, height / 2),
        pullLeft: index === 0 ? 0 : (index === 2 ? 36 : 28) * earlyDraw * (isMobile ? .34 : 1),
        pullRight: index === 2 ? 0 : (index === 1 ? 34 : 26) * draw * (isMobile ? .34 : 1),
        pullDown: isMobile ? (index === 1 ? -7 * draw : 8 * earlyDraw) : 0,
      };
    });

    function sample(x, y) {
      if (settled === 1) return distance(x, y, combined);
      const center = dropDistance(x, y, shapes[1]);
      const right = join(center, dropDistance(x, y, shapes[2]), reach);
      const drops = join(right, dropDistance(x, y, shapes[0]), reach * .82);
      return settled ? mix(drops, distance(x, y, combined), settled) : drops;
    }

    const path = glassContour(width, height, sample);
    pane.style.setProperty('--header-shape', 'path(evenodd, "' + path + '")');
    outline.setAttribute('d', path);
    bar.classList.add('has-liquid-glass');
    paintOptics = () => renderOptics(sample, settled);
  }

  function renderOptics(sample, settled) {
    const { w, h, dx, dy, field, rim, offsets } = maps;
    for (let row = 0; row < h; row++) {
      const y = (row + .5) * dy;
      for (let col = 0; col < w; col++) {
        field[row * w + col] = sample((col + .5) * dx, y);
      }
    }

    const shade = rim.data;
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        const i = row * w + col;
        const p = i * 4;
        const depth = -field[i];
        const coverage = clamp(.5 + depth / Math.max(dx, dy));
        shade[p + 3] = 0;
        offsets.data[p] = offsets.data[p + 1] = 128;
        offsets.data[p + 3] = 255;
        if (!coverage || depth > 20) continue;

        const gx = (field[i + (col < w - 1 ? 1 : 0)] - field[i - (col > 0 ? 1 : 0)]) / dx;
        const gy = (field[i + (row < h - 1 ? w : 0)] - field[i - (row > 0 ? w : 0)]) / dy;
        const length = Math.sqrt(gx * gx + gy * gy) || 1;
        const nx = gx / length;
        const ny = gy / length;
        const bevel = 1 - clamp(depth / 19);
        const glint = Math.max(0, -.57 * nx - .82 * ny);
        const reflection = Math.max(0, .62 * nx + .78 * ny);
        const fineEdge = clamp(1 - depth / 2);
        const lightAlongEdge = .64 + .36 * Math.sin((col / w + .12) * Math.PI);
        shade[p] = 241;
        shade[p + 1] = 250;
        shade[p + 2] = 255;
        shade[p + 3] = coverage * (lightAlongEdge * glint ** 3 * (148 * fineEdge + 30 * bevel ** 2) +
          reflection ** 4 * (76 * fineEdge + 24 * bevel ** 3) + 18 * fineEdge);
        const offset = (62 + 14 * settled) * bevel * bevel * Math.sqrt(bevel) * coverage;
        offsets.data[p] = 128 - nx * offset;
        offsets.data[p + 1] = 128 - ny * offset;
      }
    }

    sheen.putImageData(rim, 0, 0);
    refraction.putImageData(offsets, 0, 0);
    lens.setAttribute('href', refraction.canvas.toDataURL());
  }

  function update(time) {
    frame = 0;
    const bounds = header.getBoundingClientRect();
    const y = Math.min(innerHeight - 1, bounds.top + bounds.height / 2);
    const section = document.elementsFromPoint(innerWidth / 2, y).find(element => element.matches('main > section'));
    header.classList.toggle('on-light', Boolean(section?.matches('.work, .stack')));
    const still = reduceMotion.matches || document.documentElement.dataset.motion === 'off';
    const target = still ? Number(scrollY > 24) : clamp(scrollY / clamp(innerHeight * .48, 270, 420));
    const dt = lastTime ? Math.max(0, (time - lastTime) / 1000) : 1 / 60;
    lastTime = time;
    progress ??= target;
    const displacement = progress - target;
    const frequency = 20;
    const spring = speed + frequency * displacement;
    const decay = Math.exp(-frequency * dt);
    progress = target + (displacement + spring * dt) * decay;
    speed = (speed - frequency * spring * dt) * decay;
    const moving = !still && (Math.abs(target - progress) > .001 || Math.abs(speed) > .02);
    if (!moving) {
      progress = target;
      speed = 0;
      lastTime = 0;
    }
    const morph = clamp(progress);
    if (lastProgress !== morph) {
      pane.classList.remove('is-refractive');
      render(morph);
      lastProgress = morph;
    }
    clearTimeout(idleTimer);
    if (moving) {
      schedule();
    } else if (lens && !reduceTransparency.matches) {
      idleTimer = setTimeout(() => {
        if (opticsProgress !== morph) paintOptics();
        opticsProgress = morph;
        pane.classList.add('is-refractive');
      }, 120);
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function moveLight(event) {
    const bounds = pane.getBoundingClientRect();
    pane.style.setProperty('--light-x', event.clientX - bounds.left + 'px');
    pane.style.setProperty('--light-y', event.clientY - bounds.top + 'px');
  }
  bar.addEventListener('pointermove', moveLight, { passive: true });
  bar.addEventListener('pointerdown', moveLight, { passive: true });
  bar.addEventListener('pointerleave', () => {
    pane.style.removeProperty('--light-x');
    pane.style.removeProperty('--light-y');
  });

  const observer = new ResizeObserver(measure);
  observer.observe(bar);
  controls.forEach(control => observer.observe(control));
  window.addEventListener('scroll', () => {
    pane.classList.remove('is-refractive');
    clearTimeout(idleTimer);
    schedule();
  }, { passive: true });
  reduceMotion.addEventListener('change', schedule);
  reduceTransparency.addEventListener('change', measure);
  new MutationObserver(schedule).observe(document.documentElement, { attributeFilter: ['data-motion'] });
  measure();
}
