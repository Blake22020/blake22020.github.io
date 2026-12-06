const svg = 'http://www.w3.org/2000/svg';

function primitive(tag, attributes) {
  const node = document.createElementNS(svg, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function prepareLens(element, index) {
  const width = Math.round(element.clientWidth);
  const height = Math.round(element.clientHeight);
  if (!width || !height) return;
  const radius = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, width / 2, height / 2);
  const deep = element.dataset.glass === 'deep';
  const bevel = Math.min(23, radius);
  const strength = deep ? 86 : 60;
  const density = Math.min(1, 720 / width, 420 / height);
  const map = document.createElement('canvas');
  map.width = Math.round(width * density);
  map.height = Math.round(height * density);
  const context = map.getContext('2d');
  if (!context || !map.width || !map.height) return;
  const displacement = context.createImageData(map.width, map.height);
  const highlight = context.createImageData(map.width, map.height);
  const w = map.width, h = map.height;
  const r = radius * density, edgeWidth = Math.max(.001, bevel * density);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + .5 - w / 2;
      const py = y + .5 - h / 2;
      const edgeX = Math.abs(px) - w / 2 + r;
      const edgeY = Math.abs(py) - h / 2 + r;
      const dx = Math.max(edgeX, 0), dy = Math.max(edgeY, 0);
      const corner = Math.hypot(dx, dy);
      const depth = r - corner - Math.min(Math.max(edgeX, edgeY), 0);
      const t = Math.min(1, Math.max(.018, depth / edgeWidth));
      const slope = .88 * (1 - t) ** 1.7 / Math.sqrt(t * (2 - t));
      const incident = Math.atan(slope);
      const refracted = Math.asin(Math.sin(incident) / 1.52);
      const offset = Math.min(28, 42 * Math.tan(incident - refracted));
      const nx = corner ? Math.sign(px) * dx / corner : 0;
      const ny = corner ? Math.sign(py) * dy / corner : 0;
      const rim = 1 - t;
      const i = (y * w + x) * 4;
      displacement.data.set([
        128 - nx * offset * 255 / 60,
        128 - ny * offset * 255 / 60,
        128, 255,
      ], i);
      const specular = Math.max(0, -.38 * nx - .92 * ny) ** 2 + .21 * Math.max(0, ny);
      highlight.data.set([244, 255, 220, (deep ? 128 : 105) * rim ** 3 * specular], i);
    }
  }

  const id = 'glass-lens-' + index;
  const filter = primitive('filter', { id, x: '0%', y: '0%', width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB' });
  context.putImageData(displacement, 0, 0);
  filter.append(
    primitive('feImage', { href: map.toDataURL(), x: 0, y: 0, width, height, result: 'lens' }),
    primitive('feDisplacementMap', { in: 'SourceGraphic', in2: 'lens', scale: strength, xChannelSelector: 'R', yChannelSelector: 'G' }),
  );
  document.getElementById(id)?.remove();
  document.querySelector('#glass-filters').append(filter);
  context.putImageData(highlight, 0, 0);
  element.style.setProperty('--glass-filter', 'url(#' + id + ')');
  element.style.setProperty('--glass-shine', 'url("' + map.toDataURL() + '")');
  element.setAttribute('data-refractive', '');
}

export function mountGlass() {
  if (!supportsGlassRefraction()) return;
  document.querySelectorAll('.glass:not(.header-inner > *)').forEach((element, index) => {
    const observer = new ResizeObserver(() => prepareLens(element, index));
    observer.observe(element);
  });
}

export function supportsGlassRefraction() {
  return /Chrom(?:e|ium)\//.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#lens)');
}

export function createHeaderRefraction() {
  const filter = primitive('filter', {
    id: 'header-liquid-lens', x: '0%', y: '0%', width: '100%', height: '100%',
    'color-interpolation-filters': 'sRGB',
  });
  const top = primitive('feFlood', { 'flood-color': '#80d080', x: 0, result: 'top' });
  const bottom = primitive('feFlood', { 'flood-color': '#803080', x: 0, result: 'bottom' });
  const merge = primitive('feMerge', { result: 'bands' });
  for (const layer of ['neutral', 'top', 'bottom']) {
    merge.append(primitive('feMergeNode', { in: layer }));
  }
  filter.append(
    primitive('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: .45, edgeMode: 'duplicate', result: 'softened' }),
    primitive('feFlood', { 'flood-color': '#808080', result: 'neutral' }),
    top,
    bottom,
    merge,
    primitive('feGaussianBlur', { in: 'bands', stdDeviation: '0 3', edgeMode: 'duplicate', result: 'lens' }),
    primitive('feDisplacementMap', {
      in: 'softened', in2: 'lens', scale: 82, xChannelSelector: 'R', yChannelSelector: 'G',
    }),
  );
  document.querySelector('#glass-filters').append(filter);
  return (width, upperEdge, lowerEdge) => {
    for (const [band, y] of [[top, upperEdge - 4], [bottom, lowerEdge - 8]]) {
      band.setAttribute('y', y);
      band.setAttribute('width', width);
      band.setAttribute('height', 12);
    }
  };
}
