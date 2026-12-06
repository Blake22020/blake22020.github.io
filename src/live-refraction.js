// A small uncompressed displacement texture avoids PNG encoding during scroll.
export function createLiveRefraction(width, height, limit) {
  const density = Math.min(1, limit / Math.max(width, height));
  const columns = Math.max(2, Math.ceil(width * density));
  const rows = Math.max(2, Math.ceil(height * density));
  const stride = (columns * 3 + 3) & ~3;
  const bytes = new Uint8Array(54 + stride * rows);
  const header = new DataView(bytes.buffer);
  bytes[0] = 0x42;
  bytes[1] = 0x4d;
  header.setUint32(2, bytes.length, true);
  header.setUint32(10, 54, true);
  header.setUint32(14, 40, true);
  header.setInt32(18, columns, true);
  // A negative height keeps the RGB channels aligned with CSS coordinates.
  header.setInt32(22, -rows, true);
  header.setUint16(26, 1, true);
  header.setUint16(28, 24, true);
  header.setUint32(34, stride * rows, true);

  const dx = width / columns;
  const dy = height / rows;
  const field = new Float32Array(columns * rows);

  return function paint(lens, sample, bevelWidth, strength) {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        field[row * columns + col] = sample((col + .5) * dx, (row + .5) * dy);
      }
    }

    for (let row = 0; row < rows; row++) {
      const above = Math.max(0, row - 1) * columns;
      const below = Math.min(rows - 1, row + 1) * columns;
      for (let col = 0; col < columns; col++) {
        const index = row * columns + col;
        const pixel = 54 + row * stride + col * 3;
        const depth = -field[index];
        bytes[pixel + 1] = bytes[pixel + 2] = 128;
        if (depth < -Math.max(dx, dy) || depth >= bevelWidth) continue;

        const nx = (field[index + Number(col < columns - 1)] - field[index - Number(col > 0)]) / dx;
        const ny = (field[below + col] - field[above + col]) / dy;
        const bevel = 1 - Math.max(0, depth) / bevelWidth;
        const offset = strength * bevel * bevel / (Math.sqrt(nx * nx + ny * ny) || 1);
        bytes[pixel + 1] = 128 - ny * offset;
        bytes[pixel + 2] = 128 - nx * offset;
      }
    }
    const encoded = bytes.toBase64?.() ?? btoa(String.fromCharCode(...bytes));
    lens.setAttribute('href', 'data:image/bmp;base64,' + encoded);
  };
}
