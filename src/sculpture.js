const vertexSource = `
attribute vec3 position;
attribute vec3 normal;
uniform vec3 angles;
varying vec3 surface;
varying vec3 outward;

vec3 rotate(vec3 p) {
  float a = angles.x, b = angles.y, c = angles.z;
  p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz;
  p.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.xz;
  p.xy = mat2(cos(c), sin(c), -sin(c), cos(c)) * p.xy;
  return p;
}

void main() {
  surface = rotate(position);
  outward = rotate(normal);
  float perspective = 1.0 - surface.z * .16;
  gl_Position = vec4(surface.xy * .61, .32 - surface.z * .29, perspective);
}
`;

const fragmentSource = `
precision mediump float;
varying vec3 surface;
varying vec3 outward;
float panel(vec3 r, vec3 direction, float power) {
  return pow(max(0.0, dot(r, normalize(direction))), power);
}
void main() {
  vec3 n = normalize(outward);
  vec3 eye = normalize(vec3(0.0, 0.0, 6.0) - surface);
  vec3 reflection = reflect(-eye, n);
  float fresnel = pow(1.0 - max(0.0, dot(eye, n)), 3.2);
  float sky = smoothstep(-.35, .50, reflection.y);
  float key = panel(reflection, vec3(-.72, .9, .7), 7.0);
  float strip = pow(max(0.0, 1.0 - abs(reflection.y - .38) * 3.5), 4.0)
              * smoothstep(-.65, .05, reflection.x);
  float bounce = panel(reflection, vec3(.55, -.65, .6), 9.0);
  vec3 color = mix(vec3(.045,.075,.075), vec3(.39,.55,.47), sky);
  color += key * vec3(.73,.82,.62) + strip * vec3(.57,.72,.69);
  color += bounce * vec3(.54,.51,.29) + fresnel * vec3(.20,.29,.21);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(color + grain * .024, 1.0);
}
`;

function point(u, v) {
  const twist = u * 1.5;
  const ridge = .026 * Math.cos(v * 10 + u * 6);
  const a = (.255 + ridge) * Math.cos(v);
  const b = (.46 + ridge) * Math.sin(v);
  const radius = 1 + .132 * Math.cos(3 * u) + a * Math.cos(twist) - b * Math.sin(twist);
  return [
    radius * Math.cos(u),
    radius * Math.sin(u),
    .15 * Math.sin(3 * u) + a * Math.sin(twist) + b * Math.cos(twist),
  ];
}

function vertex(u, v) {
  const position = point(u, v);
  const along = point(u + .0005, v).map((value, i) => value - position[i]);
  const around = point(u, v + .0005).map((value, i) => value - position[i]);
  const normal = [
    along[1] * around[2] - along[2] * around[1],
    along[2] * around[0] - along[0] * around[2],
    along[0] * around[1] - along[1] * around[0],
  ];
  const length = Math.hypot(...normal);
  return [...position, ...normal.map(value => value / length)];
}

function mesh() {
  const segments = 152;
  const sides = 48;
  const vertices = [];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    for (let j = 0; j <= sides; j++) {
      vertices.push(...vertex(i * Math.PI * 2 / segments, j * Math.PI * 2 / sides));
      if (i === segments || j === sides) continue;
      const a = i * (sides + 1) + j;
      const b = a + sides + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

function createProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

export function mountSculpture(canvas, control, label) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = canvas.parentElement;
  const hero = canvas.closest('.hero');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return;
  const program = createProgram(gl);
  if (!program) return;
  const { vertices, indices } = mesh();
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  ['position', 'normal'].forEach((name, i) => {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, 24, i * 12);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const angles = gl.getUniformLocation(program, 'angles');

  let pointerX = 0, pointerY = 0, x = 0, y = 0;
  let time = 0, last = 0, request = 0;
  let visible = true, paused = false;
  function paint() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(angles, -.46 + Math.sin(time * .58) * .16 + y, -.34 + Math.sin(time * .42) * .31 + x, -.28 + time * .24);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  }
  function frame(now) {
    time += last ? Math.min((now - last) / 1000, .05) : 0;
    last = now;
    x += (pointerX - x) * .05;
    y += (pointerY - y) * .05;
    paint();
    request = requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(request);
    last = 0;
    if (visible && !paused && !reduce.matches && !document.hidden && !gl.isContextLost()) request = requestAnimationFrame(frame);
    control.hidden = reduce.matches || gl.isContextLost();
    control.setAttribute('aria-pressed', String(paused));
    control.firstElementChild.textContent = paused ? '▷' : 'Ⅱ';
    label(paused);
  }
  new ResizeObserver(() => {
    const size = Math.min(1100, Math.round(stage.clientWidth * Math.min(devicePixelRatio, 1.5)));
    if (!size) return;
    canvas.width = canvas.height = size;
    gl.viewport(0, 0, size, size);
    paint();
    stage.setAttribute('data-live', '');
  }).observe(stage);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(hero);
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    pointerX = (event.clientX / innerWidth - .5) * .65;
    pointerY = (event.clientY / Math.max(hero.clientHeight, 1) - .5) * -.5;
  });
  hero.addEventListener('pointerleave', () => { pointerX = pointerY = 0; });
  control.addEventListener('click', () => { paused = !paused; sync(); });
  reduce.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', () => { stage.removeAttribute('data-live'); sync(); });
  sync();
}
