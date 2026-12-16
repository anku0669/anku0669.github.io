// Animated ink landscapes. The background remains a plain image without WebGL2.
const vert = `#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2(gl_VertexID==1 ? 2. : 0., gl_VertexID==2 ? 2. : 0.);
  gl_Position=vec4(p*2.-1.,0.,1.);
  uv=vec2(p.x,1.-p.y);
}`;
const frag = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform sampler2D a, b;
uniform vec2 pointer, crop, anchor;
uniform float t, progress, scroll, direction;
uniform int first, second;

float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 u=fract(p), c=floor(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(c),hash(c+vec2(1,0)),u.x),
             mix(hash(c+vec2(0,1)),hash(c+1.),u.x),u.y);
}
float band(float p,float radius){
  return 1.-smoothstep(0.,radius,abs(p));
}
vec2 wind(vec2 p, int scene) {
  if(scene==0){
    float end=smoothstep(.745,.95,p.x);
    float mask=end*band(p.y-.43+.115*(p.x-.76),.105);
    p.y+=mask*(.019*sin(p.x*36.-t*3.5)+.008*cos(p.x*71.-t*5.));
    p.x+=mask*.005*sin(t*2.+p.x*43.);
    p.x+=.0045*band(p.x-.787,.071)*band(p.y-.596,.12)*sin(62.*p.y-t*2.7);
  }else if(scene==1){
    p.x+=.003*band(p.x-.81,.026)*band(p.y-.535,.21)*sin(31.*p.y-t*2.6);
    p.y+=.009*band(p.x-.717,.049)*band(p.y-.69,.04)*sin(t*4.+67.*p.x);
  }else{
    p.x+=.004*band(p.y-.69,.16)*smoothstep(.86,1.,p.x)*sin(t*2.6+p.y*21.);
  }
  return p;
}
void main(){
  vec2 p=anchor+(uv-anchor)*crop*(.965-.123*scroll);
  float depth=smoothstep(.15,.97,p.y);
  p+=crop*(.004+.011*depth)*pointer;
  p.y+=.004*crop.y*sin(t*.54)+scroll*.065*crop.y;
  vec3 color;
  if(progress<=0.){
    color=texture(a,wind(p,first)).rgb;
  }else{
    // A rough wet edge with fine horizontal bristles and a vermilion underprint.
    float x=direction>0.?1.-uv.x:uv.x;
    float f=noise(uv*vec2(4.,6.))*.20+noise(uv*vec2(7.,48.))*.095+
      noise(uv*vec2(20.,230.))*.035+hash(floor(gl_FragCoord.xy))*.017;
    float d=progress*1.72-.18-x-.12*(uv.y-.5)-f;
    float edge=1.-smoothstep(.0,.23,abs(d));
    vec2 push=vec2(direction*edge*.047,(f-.15)*edge*.06);
    vec3 ink=texture(a,wind(p+push,first)).rgb;
    vec3 fresh=texture(b,wind(p-push,second)).rgb;
    color=mix(ink,fresh,smoothstep(-.046,.046,d));
    color=mix(color,vec3(.66,.076,.024),.66*band(d+.018,.041));
  }
  float mist=band(p.y-.72,.22)*smoothstep(.3,.6,p.x)*(1.-smoothstep(.64,.72,p.x));
  color+=.075*mist*noise(vec2(p.x*11.+t*.25,p.y*67.+sin(t*.25)));
  pixel=vec4(color,1.);
}`;
export function landscape(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u = {};
  for (const key of [
    'a',
    'b',
    't',
    'pointer',
    'crop',
    'anchor',
    'direction',
    'progress',
    'scroll',
    'first',
    'second',
  ])
    u[key] = gl.getUniformLocation(program, key);
  gl.uniform1i(u.a, 0);
  gl.uniform1i(u.b, 1);
  const textures = new Map();
  function bind(image, unit) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    if (!textures.has(image)) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      textures.set(image, tex);
    }
    gl.bindTexture(gl.TEXTURE_2D, textures.get(image));
  }
  return ({ images, index, target, direction, progress, time, px, py, scroll, compact }) => {
    const img = images[index];
    bind(img, 0);
    bind(images[target], 1);
    const ratio = (canvas.width * img.naturalHeight) / (canvas.height * img.naturalWidth);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.crop, Math.min(1, ratio), Math.min(1, 1 / ratio));
    gl.uniform2f(u.anchor, compact ? 0.87 : 0.724, 0.5);
    gl.uniform2f(u.pointer, px, py);
    gl.uniform1f(u.t, time);
    gl.uniform1f(u.scroll, scroll);
    gl.uniform1f(u.progress, progress);
    gl.uniform1f(u.direction, direction);
    gl.uniform1i(u.first, index);
    gl.uniform1i(u.second, target);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
