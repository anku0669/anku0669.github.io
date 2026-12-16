// A sequence of machined plates along a closed space curve. All geometry is local.
const TAU = Math.PI * 2;
const { cos, sin, hypot } = Math;
const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
const unit = (v) => {
  const l = hypot(...v);
  return v.map((x) => x / l);
};
function mesh(kind) {
  const points = [],
    triangles = [];
  const count = [156, 195, 154][kind],
    steps = 8;
  const shape = (t) => {
    if (kind === 1)
      return [0.56 * (sin(t) + 2 * sin(2 * t)), 0.56 * (cos(t) - 2 * cos(2 * t)), -0.68 * sin(3 * t)];
    if (kind === 2) return [1.26 * cos(t), 1.26 * sin(t), 0.62 * cos(3 * t)];
    const radius = 1.22 - 0.106 * cos(3 * t + 0.3);
    return [radius * cos(t), radius * sin(t), 0.55 * sin(2 * t - 0.6)];
  };
  for (let i = 0; i < count; i++) {
    const t = (TAU * i) / count;
    const center = shape(t);
    const next = shape(t + 0.0001);
    const direction = unit(next.map((v, k) => v - center[k]));
    const right = unit(cross(direction, [0, 0, 1]));
    const up = cross(right, direction);
    const spin = [t * 1.5 + 0.65 + 0.18 * sin(t * 3), t * 1.5, t * 2 + 0.55][kind];
    const X = right.map((x, k) => cos(spin) * x + sin(spin) * up[k]);
    const Y = up.map((y, k) => cos(spin) * y - sin(spin) * right[k]);
    const a = [0.63, 0.39, 0.59][kind],
      b = [0.365, 0.31, 0.33][kind],
      r = [0.13, 0.29, 0.065][kind];
    const thick = [0.0145, 0.015, 0.014][kind],
      edge = 0.006;
    const start = points.length / 8;
    const N = steps * 4;
    const seams = kind === 1 ? [7, 8, 58, 103, 104, 131, 168] : [7, 8, 74, 75, 107, 134];
    const distance = Math.min(...seams.map((v) => Math.abs(v - i)));
    const color = distance === 0 ? 1 : 0.49 / (distance * distance);
    // Offset rounded rectangles from the front face, over the bevel and onto the back.
    const insetMax = Math.min(0.12, r - 0.001);
    const rings = [
      [-thick, insetMax, -1, 0],
      [-thick, edge, -1, 0],
      [-thick + 0.002, 0.002, -0.71, 0.71],
      [-thick + edge, 0, 0, 1],
      [thick - edge, 0, 0, 1],
      [thick - 0.002, 0.002, 0.71, 0.71],
      [thick, edge, 1, 0],
      [thick, insetMax, 1, 0],
    ];
    for (let h = 0; h < rings.length; h++) {
      const [z, inset, nz, nr] = rings[h];
      for (let j = 0; j < N; j++) {
        const q = Math.floor(j / steps);
        const ang = ((q + (j % steps) / (steps - 1)) * Math.PI) / 2;
        const u = cos(ang),
          v = sin(ang);
        const x = (q === 0 || q === 3 ? a - r : r - a) + (r - inset) * u;
        const y = (q < 2 ? b - r : r - b) + (r - inset) * v;
        for (let k = 0; k < 3; k++) points.push(center[k] + x * X[k] + y * Y[k] + z * direction[k]);
        for (let k = 0; k < 3; k++) points.push(nz * direction[k] + nr * (u * X[k] + v * Y[k]));
        points.push(h === 0 || h === 7 ? 0.03 : h === 1 || h === 6 ? 0.43 : 1, color);
        if (h) {
          const m = start + h * N + j,
            n = start + h * N + ((j + 1) % N);
          triangles.push(m - N, n - N, m, m, n - N, n);
        }
      }
    }
    for (let j = 2; j < N; j++) {
      const end = start + (rings.length - 1) * N;
      triangles.push(start, start + j, start + j - 1, end, end + j - 1, end + j);
    }
  }
  return { vertices: new Float32Array(points), indices: new Uint16Array(triangles) };
}

const vertex = `#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 surface;
uniform vec4 angle;
out vec3 n, world;
out vec2 detail;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 rotate(vec3 p){
  p.xy=rot(angle.z)*p.xy;
  p.yz=rot(angle.x)*p.yz;
  p.xz=rot(angle.y)*p.xz;
  p.xy=rot(.48)*p.xy;
  return p;
}
void main(){
  world=rotate(pos);
  n=rotate(normal);
  detail=surface;
  float w=1.-world.z*.066;
  gl_Position=vec4(world.xy*angle.w, -world.z*.25, w);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 n, world;
in vec2 detail;
out vec4 frag;
float stripe(float value, float width){return exp2(-value*value/(width*width));}
void main(){
  vec3 norm=normalize(n), V=normalize(vec3(0,0,15.)-world);
  vec3 R = reflect(-V,norm);
  float rim=pow(1.-abs(dot(norm,V)),3.);
  float key=clamp(dot(norm,normalize(vec3(-.63,1.,.48))),0.,1.);
  float panel=R.y-.36*R.x;
  float spec=.6*stripe(panel-.64,.155)+.7*stripe(panel-.69,.025);
  spec+=.68*stripe(R.x+.84,.095)*smoothstep(-.6,.5,R.y);
  spec+=.75*stripe(R.x-.76,.07)*smoothstep(-.7,.35,R.y);
  spec+=.36*stripe(panel+.83,.105);
  float depth=smoothstep(-1.85,.9,world.z);
  float ao=(.27+.73*depth)*detail.x;
  vec3 c=vec3(.944,.97,1.)*(.058+.24*key+.34*rim+spec*1.23)*ao;
  c+=vec3(1.,.27,.047)*(.65*stripe(R.x-.43,.044)*smoothstep(.1,.95,-R.y)+.6*stripe(panel+.48,.18)*smoothstep(.4,1.,R.x))*ao;
  c+=vec3(1.,.29,.015)*detail.y*(.85+rim+.3*key);
  if(detail.y>.5) c=vec3(1.,.29,.025)*(.63+detail.x*.71)+vec3(.7,.23,.12)*rim;
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  c+=(grain-.5)*(.045+.13*c);
  frag=vec4(c,1.);
}`;
export function sculpture(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const angle = gl.getUniformLocation(program, 'angle');
  const vertexBuffer = gl.createBuffer(),
    indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, i === 2 ? 2 : 3, gl.FLOAT, false, 32, 12 * i);
  }
  gl.enable(gl.DEPTH_TEST);
  let current = -1,
    size;
  return (kind, x, y, z, scale = 1) => {
    if (current !== kind) {
      const { vertices, indices } = mesh(kind);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      size = indices.length;
      current = kind;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(angle, x, y, z, scale * [0.462, 0.435, 0.466][kind]);
    gl.drawElements(gl.TRIANGLES, size, gl.UNSIGNED_SHORT, 0);
  };
}
