const vertexSource = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position * vec2(.5, -.5) + .5;
  gl_Position = vec4(position, 0., 1.);
}`;

const fragmentSource = `
precision highp float;
varying vec2 uv;
uniform vec2 size;
uniform vec3 largeLens;
uniform vec3 smallLens;
uniform float reach;
uniform float spacing;

float surface(vec2 point) {
  float a = length(point - largeLens.xy) - largeLens.z;
  float b = length(point - smallLens.xy) - smallLens.z;
  float overlap = max(0., reach - abs(a - b));
  return min(a, b) - overlap * overlap / (4. * reach);
}

vec3 rings(vec2 point) {
  // Match the angle and center of the CSS ring artwork.
  vec2 p = (point - size * .5) / 1.13;
  p = mat2(.913545, .406737, -.406737, .913545) * p - size * vec2(.1768, .068);
  p.y *= size.x * .63 / (size.y * .55);
  float ring = mod(length(p) / spacing, 31.);
  vec3 white = vec3(203., 220., 204.);
  vec3 green = vec3(62., 97., 83.);
  vec3 moss = vec3(45., 81., 68.);
  vec3 dark = vec3(38., 65., 55.);
  vec3 sage = vec3(117., 148., 135.);
  vec3 base = vec3(35., 62., 50.);
  // Soften the narrowest bands where the pattern approaches pixel size.
  vec3 color = mix(white, green, smoothstep(1.7, 3.2, ring));
  color = mix(color, moss, smoothstep(6., 7., ring));
  color = mix(color, dark, smoothstep(15., 16., ring));
  color = mix(color, sage, smoothstep(21., 22., ring));
  color = mix(color, base, smoothstep(24., 25., ring));
  color = mix(color, white, smoothstep(30.65, 31., ring));
  return color / 255.;
}

void main() {
  vec2 point = uv * size;
  float depth = -surface(point);
  vec3 background = rings(point);
  if (depth < -.8) {
    gl_FragColor = vec4(background, 1.);
    return;
  }
  vec2 n = vec2(
    surface(point + vec2(1., 0.)) - surface(point - vec2(1., 0.)),
    surface(point + vec2(0., 1.)) - surface(point - vec2(0., 1.))
  );
  n /= max(length(n), .0001);
  float bevel = 1. - clamp(depth / min(36., size.x * .105), 0., 1.);
  vec2 bent = point - n * (31. * bevel * bevel);
  vec3 glass = (rings(bent) * 2. + rings(bent + vec2(.55)) + rings(bent - vec2(.55))) / 4.;
  float rim = exp(-abs(depth - 1.) * .62);
  float light = pow(max(0., dot(n, vec2(-.52, -.85))), 3.);
  float bounce = pow(max(0., dot(n, vec2(.62, .78))), 3.);
  glass = mix(glass, vec3(1.), .055 + rim * (.10 + .52 * light + .37 * bounce));
  gl_FragColor = vec4(mix(background, glass, smoothstep(-.8, .8, depth)), 1.);
}`;

export function createOpticsRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const size = gl.getUniformLocation(program, 'size');
  const largeLens = gl.getUniformLocation(program, 'largeLens');
  const smallLens = gl.getUniformLocation(program, 'smallLens');
  const lensReach = gl.getUniformLocation(program, 'reach');
  const ringSpacing = gl.getUniformLocation(program, 'spacing');

  return (width, height, { large, small, reach }, spacing) => {
    if (gl.isContextLost()) return false;
    const density = Math.min(devicePixelRatio, 1.4, Math.sqrt(420000 / (width * height)));
    const pixelsWide = Math.max(1, Math.round(width * density));
    const pixelsHigh = Math.max(1, Math.round(height * density));
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
      gl.viewport(0, 0, pixelsWide, pixelsHigh);
    }
    gl.uniform2f(size, width, height);
    gl.uniform3f(largeLens, large.x, large.y, large.radius);
    gl.uniform3f(smallLens, small.x, small.y, small.radius);
    gl.uniform1f(lensReach, reach);
    gl.uniform1f(ringSpacing, spacing);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
}
