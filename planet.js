// The globe. One full-screen shader does all of it: for each pixel, is it on the ball, which way does that spot face,
// is the sun on it. The land itself is baked once into a cube texture (colour, with height in the alpha channel), so
// coastlines stay smooth however close you go.
import { height, moisture, fbm } from './world.js';

const N = 256;
const FACE = [(s, t) => [1, -t, -s], (s, t) => [-1, -t, s], (s, t) => [s, 1, t], (s, t) => [s, -1, -t], (s, t) => [s, -t, 1], (s, t) => [-s, -t, -1]];
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const step01 = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

function colour(seed, p, h) {
  const m = moisture(seed, p), lat = Math.abs(p[1]), speck = fbm(p, seed + 7, 26, 2) - 0.5;
  let c = mix([186, 172, 98], [96, 150, 72], step01(0.4, 0.52, m));          // dry grass to green
  c = mix(c, [52, 108, 62], step01(0.53, 0.62, m));                            // forest floor
  c = mix(c, [212, 176, 112], step01(0.42, 0.34, m) * step01(0.55, 0.25, lat)); // desert
  c = mix([222, 204, 146], c, step01(0.012, 0.05, h));                         // beach
  c = mix(c, [128, 116, 104], step01(0.3, 0.42, h));                           // rock
  c = mix(c, [238, 242, 248], Math.max(step01(0.46, 0.58, h), step01(0.8, 0.9, lat + (m - 0.5) * 0.12)));
  return [c[0] + speck * 36, c[1] + speck * 36, c[2] + speck * 28];
}

export function bake(seed) {
  return FACE.map(face => {
    const data = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const v = face(2 * (i + 0.5) / N - 1, 2 * (j + 0.5) / N - 1), l = Math.hypot(...v), p = [v[0] / l, v[1] / l, v[2] / l];
      const h = height(seed, p), c = colour(seed, p, h), k = (j * N + i) * 4;
      data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = Math.max(0, Math.min(255, 128 + h * 210));
    }
    return data;
  });
}

const VS = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';
const FS = `precision highp float;
uniform vec2 uC; uniform float uR, uT, uPx; uniform mat3 uM; uniform vec3 uSun; uniform samplerCube uTex;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  vec2 q = (gl_FragCoord.xy - uC) / uR;
  float r2 = dot(q, q), r = sqrt(r2), edge = 1.5 / uR;
  vec3 space = vec3(0.012, 0.016, 0.043);
  vec2 sp = floor(gl_FragCoord.xy / (2.0 * uPx));
  float star = hash(vec3(sp, 7.0));
  if (star > 0.996) space += vec3(0.55 + 0.45 * sin(uT * 1.7 + star * 900.0)) * (star - 0.996) * 210.0;
  vec3 sunV = uSun * uM;
  float rim = exp(-max(r - 1.0, 0.0) * 22.0), side = clamp(dot(q / max(r, 0.001), sunV.xy) * 0.6 + 0.5 + sunV.z * 0.4, 0.08, 1.0);
  space += vec3(0.22, 0.46, 0.95) * rim * side * 0.75;
  if (r > 1.0 + edge) { gl_FragColor = vec4(space, 1.0); return; }
  vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r2)));
  vec3 w = normalize(uM * n);
  vec4 tex = textureCube(uTex, w);
  float zoom = clamp((uR / uPx - 500.0) / 1800.0, 0.0, 1.0);
  float fine = noise(w * 190.0) * 0.6 + noise(w * 520.0) * 0.4 - 0.5;
  float h = tex.a - 0.502 + fine * 0.012 * zoom;
  float day = smoothstep(-0.05, 0.3, dot(w.xz, uSun.xz) / (length(w.xz) * length(uSun.xz) + 0.000001) * 0.95 + 0.75);   // the same short night the people live by
  vec3 col;
  if (h > 0.0) {
    col = tex.rgb * (1.0 + fine * 0.17 * zoom + (noise(w * 55.0) - 0.5) * 0.16);
    float tuft = smoothstep(0.66, 0.8, noise(w * 900.0)) * zoom * step(0.03, h);
    col = mix(col, col * 0.9, tuft);
    vec3 e = normalize(uSun - w * dot(uSun, w) + 0.0001);
    col *= 1.0 + clamp((tex.a - textureCube(uTex, normalize(w + e * 0.006)).a) * 7.0, -0.3, 0.35);   // slopes face the sun or not
    col = mix(col, vec3(0.9, 0.84, 0.62), smoothstep(0.01, 0.0, h) * 0.7);
  } else {
    float deep = clamp(-h * 5.0, 0.0, 1.0);
    col = mix(vec3(0.17, 0.62, 0.68), vec3(0.025, 0.13, 0.32), sqrt(deep));
    float wave = noise(w * 130.0 + vec3(uT * 0.35, 0.0, uT * 0.22)) * noise(w * 310.0 - vec3(0.0, uT * 0.5, 0.0));
    col += wave * 0.14;
    float swell = 0.017 + 0.009 * sin(uT * 1.1 + noise(w * 40.0) * 6.28);                    // surf: a bright edge, and a line rolling in
    float foam = smoothstep(0.007, 0.001, -h) * (0.16 + 0.42 * smoothstep(0.35, 0.75, noise(w * 260.0 + uT * 0.5))) + smoothstep(0.005, 0.0, abs(-h - swell)) * 0.22 * smoothstep(0.35, 0.75, noise(w * 150.0 - uT * 0.25));
    col = mix(col, vec3(0.93, 0.98, 1.0), foam);
    vec3 half_ = normalize(uSun + uM * vec3(0.0, 0.0, 1.0));
    col += vec3(1.0, 0.9, 0.65) * pow(max(dot(normalize(w + (wave - 0.2) * 0.12), half_), 0.0), 90.0) * 0.8 * day;
  }
  float cloud = smoothstep(0.54, 0.78, noise(w * 4.0 + vec3(uT * 0.012, 0.0, 0.0)) * 0.6 + noise(w * 11.0 - vec3(0.0, 0.0, uT * 0.02)) * 0.4) * (1.0 - clamp((uR / uPx - 260.0) / 500.0, 0.0, 1.0));
  col = mix(col, vec3(0.96, 0.97, 1.0), cloud * 0.8);
  vec3 night = col * mix(vec3(0.16, 0.22, 0.42), vec3(0.4, 0.48, 0.72), zoom);   // up close you can still see by night
  vec3 dusk = col * vec3(1.18, 0.72, 0.55);
  col = mix(night, mix(dusk, col, smoothstep(0.35, 0.9, day)), day);
  col = mix(col, vec3(0.3, 0.55, 0.95) * (0.25 + day * 0.8), pow(1.0 - n.z, 3.0) * 0.75);
  gl_FragColor = vec4(mix(col, space, smoothstep(1.0 - edge, 1.0 + edge, r)), 1.0);
}`;

export function makePlanet(canvas, seed) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let U, tex, baked = bake(seed);
  function setup() {
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = {}; for (const k of ['uC', 'uR', 'uT', 'uM', 'uSun', 'uPx', 'uTex']) U[k] = gl.getUniformLocation(pr, k);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    upload();
  }
  const upload = () => baked.forEach((d, f) => gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d));
  setup();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', setup);
  return {
    reseed(s) { baked = bake(s); upload(); },
    // m: columns are the camera's right, up and toward-you directions in world space
    draw(cx, cy, R, m, sun, t, px) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uC, cx * px, canvas.height - cy * px); gl.uniform1f(U.uR, R * px); gl.uniform1f(U.uT, t); gl.uniform1f(U.uPx, px);
      gl.uniformMatrix3fv(U.uM, false, m); gl.uniform3f(U.uSun, sun[0], sun[1], sun[2]); gl.uniform1i(U.uTex, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
