// Trace the zero level of the glass field. Neighboring cells share edge IDs,
// so the segments can be stitched into closed paths for both clipping and the rim.
export function glassContour(width, height, distance) {
  const columns = Math.ceil(width / 4) + 1;
  const rows = Math.ceil(height / 4) + 1;
  const dx = width / (columns - 1);
  const dy = height / (rows - 1);
  const field = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      field[row * columns + col] = distance(col * dx, row * dy);
    }
  }

  const points = new Map();
  const neighbors = new Map();
  function connect(a, b) {
    if (!neighbors.has(a)) neighbors.set(a, []);
    if (!neighbors.has(b)) neighbors.set(b, []);
    neighbors.get(a).push(b);
    neighbors.get(b).push(a);
  }

  for (let row = 0; row < rows - 1; row++) {
    for (let col = 0; col < columns - 1; col++) {
      const top = row * columns + col;
      const a = field[top], b = field[top + 1];
      const c = field[top + columns + 1], d = field[top + columns];
      const bits = Number(a < 0) | (Number(b < 0) << 1) | (Number(c < 0) << 2) | (Number(d < 0) << 3);
      if (bits === 0 || bits === 15) continue;

      const sides = [
        [2 * top, a, b, col, row, 1, 0],
        [2 * (top + 1) + 1, b, c, col + 1, row, 0, 1],
        [2 * (top + columns), d, c, col, row + 1, 1, 0],
        [2 * top + 1, a, d, col, row, 0, 1],
      ];
      const crossings = [];
      for (const [id, from, to, x, y, stepX, stepY] of sides) {
        if ((from < 0) === (to < 0)) continue;
        const weight = from / (from - to);
        points.set(id, [(x + stepX * weight) * dx, (y + stepY * weight) * dy]);
        crossings.push(id);
      }
      if (crossings.length === 2) {
        connect(...crossings);
      } else {
        const aroundFirstCorner = (bits === 5) === (a + b + c + d >= 0);
        const [first, second, third, fourth] = crossings;
        connect(first, aroundFirstCorner ? fourth : second);
        connect(third, aroundFirstCorner ? second : fourth);
      }
    }
  }

  const visited = new Set();
  let path = '';
  for (const start of neighbors.keys()) {
    if (visited.has(start)) continue;
    let node = start;
    let previous;
    let command = 'M';
    while (node !== undefined && !visited.has(node)) {
      visited.add(node);
      const [x, y] = points.get(node);
      path += command + x.toFixed(2) + ' ' + y.toFixed(2);
      command = 'L';
      const next = neighbors.get(node).find(id => id !== previous);
      previous = node;
      node = next;
    }
    path += 'Z';
  }
  return path;
}
// Blend distances before tracing the boundary so the bridge has its own normals.
export function joinGlass(a, b, reach) {
  const overlap = Math.max(0, reach - Math.abs(a - b));
  return Math.min(a, b) - overlap * overlap / (4 * reach);
}
