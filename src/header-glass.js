import { createHeaderRefraction, supportsGlassRefraction } from './glass.js';
import { glassContour, joinGlass } from './glass-contour.js';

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
  const stretchX = (shape.pullRight * ease(clamp(across * 1.45)) -
    shape.pullLeft * ease(clamp(-across * 1.45))) * horizontal;
  return distance(x - stretchX, y, shape);
}

export function mountHeaderGlass() {
  const header = document.querySelector('.site-header');
  const bar = header.querySelector('.header-inner');
  const pane = header.querySelector('.header-glass');
  const outline = pane.querySelector('.header-rim path');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduceTransparency = matchMedia('(prefers-reduced-transparency: reduce)');
  const mobile = matchMedia('(max-width: 560px)');
  const controls = [...bar.querySelectorAll(':scope > .glass')];
  const sizeRefraction = supportsGlassRefraction() && createHeaderRefraction();
  let geometry, lastProgress;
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
    const gap = mobile.matches ? 2 : 4;
    const brandEnd = nav.left - brand.width - gap;
    const languageEnd = nav.left + nav.width + gap;
    const boxes = [brand, nav, language];
    const top = Math.min(...boxes.map(box => box.top)) - 3;
    const bottom = Math.max(...boxes.map(box => box.top + box.height)) + 3;
    const left = Math.min(brandEnd, nav.left, languageEnd) - 4;
    const right = Math.max(brandEnd + brand.width, languageEnd + language.width, nav.left + nav.width) + 4;
    const combined = roundedRect(left, top, right - left, bottom - top, Math.min(29, (bottom - top) / 2));
    geometry = { width, height, boxes, travelX: [brandEnd - brand.left, 0, languageEnd - language.left], combined };

    if (sizeRefraction) sizeRefraction(width, top, bottom);
    pane.classList.toggle('is-refractive', Boolean(sizeRefraction && !reduceTransparency.matches));
    lastProgress = undefined;
    schedule();
  }

  function render(morph) {
    const { width, height, boxes, travelX, combined } = geometry;
    const settled = ease(clamp((morph - .84) / .16));
    const draw = tension(morph, .76);
    const earlyDraw = .38 * tension(morph, .32) + .62 * tension(morph, .76);
    const reach = 9 + 35 * ease(morph);
    const isMobile = mobile.matches;
    const shapes = boxes.map(({ left, top, width, height }, index) => {
      const phase = index === 0 ? clamp((morph - .025) / .975) : morph;
      const movement = ease(phase);
      const x = travelX[index] * movement;
      controls[index].style.translate = x + 'px';
      return {
        ...roundedRect(left + x, top, width, height, height / 2),
        pullLeft: index === 0 ? 0 : (index === 2 ? 36 : 28) * earlyDraw * (isMobile ? .34 : 1),
        pullRight: index === 2 ? 0 : (index === 1 ? 34 : 26) * draw * (isMobile ? .34 : 1),
      };
    });

    function sample(x, y) {
      if (settled === 1) return distance(x, y, combined);
      const center = dropDistance(x, y, shapes[1]);
      const right = joinGlass(center, dropDistance(x, y, shapes[2]), reach);
      const drops = joinGlass(right, dropDistance(x, y, shapes[0]), reach * .82);
      return settled ? mix(drops, distance(x, y, combined), settled) : drops;
    }

    const path = glassContour(width, height, sample);
    pane.style.setProperty('--header-shape', 'path(evenodd, "' + path + '")');
    outline.setAttribute('d', path);
    bar.classList.add('has-liquid-glass');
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
      render(morph);
      lastProgress = morph;
    }
    if (moving) schedule();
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
  window.addEventListener('scroll', schedule, { passive: true });
  reduceMotion.addEventListener('change', schedule);
  reduceTransparency.addEventListener('change', measure);
  new MutationObserver(schedule).observe(document.documentElement, { attributeFilter: ['data-motion'] });
  measure();
}
