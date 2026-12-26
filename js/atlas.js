'use strict';
// Motes — the world seen from far away: a turning globe on a full page. One shader paints it: sea, coast, weather, day and
// night. Where neither of them has been there is haze and cloud. Phones without WebGL get a simpler painted globe.

var AT = K.Atlas = { D: 208, spin: 0, tilt: 0, vel: 0, idle: 0, raf: 0, on: 0, zoom: 1, vs: 0, vt: 0 };
AT.clouds = function () { // a soft cloud map that joins up all the way round
  if (AT.cl) return AT.cl; var c = AT.cl = new Uint8Array(256 * 128), f = function (x, y) { return K.fbm(x * 0.05 + 11 + K.noise(x * 0.03, y * 0.06) * 2, y * 0.085 + 5); };
  for (var y = 0; y < 128; y++) for (var x = 0; x < 256; x++) { var u = Math.max(0, (x - 200) / 56), v = f(x, y); if (u) v = v * (1 - u) + f(x - 256, y) * u; c[y * 256 + x] = K.clamp(v * 255, 0, 255); }
  return c;
};
AT.paint = function (W) { // colours of the world, and what has been seen of it
  var N = W.w * W.h, t = AT.tex || (AT.tex = new Uint8Array(N * 3)), m = AT.mask || (AT.mask = new Uint8Array(N)), a = W.agents[0].seen, b = W.agents[1].seen, P = W.patch, cols = [], i, x, y;
  for (var s = 0; s < 4; s++) { cols[s] = []; for (i = 0; i < R.TCOL.length; i++) cols[s].push(R.seasonTint(i, s)); }
  var se = []; for (y = 0; y < W.h; y++) se.push(K.seasonAt(W, y)); // snow and summer meet in a ragged edge, not along a ruled line
  for (y = 0; y < W.h; y++) { for (x = 0; x < W.w; x++) { i = y * W.w + x; var c = cols[se[K.clamp(Math.round(y + (K.noise(x * 0.11, y * 0.11) - 0.5) * 16), 0, W.h - 1)]][W.ter[i]], h = (K.hash2(x, y) - 0.5) * 10; t[i * 3] = K.clamp(c[0] + h, 0, 255); t[i * 3 + 1] = K.clamp(c[1] + h, 0, 255); t[i * 3 + 2] = K.clamp(c[2] + h, 0, 255); m[i] = a[i] || b[i] || (x >= P.x && y >= P.y && x < P.x + P.w && y < P.y + P.h) ? 1 : 0; } }
  AT.painted = Date.now();
};
AT.map = function () { // which bit of the world each pixel of the disc looks at
  var D = AT.D, r = D / 2 - 5, st = Math.sin(AT.tilt), ct = Math.cos(AT.tilt), n = D * D; if (!AT.mx) { AT.mx = new Float32Array(n); AT.my = new Int16Array(n); AT.cl2 = new Float32Array(n); AT.rim = new Float32Array(n); }
  for (var y = 0; y < D; y++) for (var x = 0; x < D; x++) { var i = y * D + x, nx = (x - D / 2 + 0.5) / r, ny = (y - D / 2 + 0.5) / r, d = nx * nx + ny * ny; if (d >= 1) { AT.my[i] = -1; AT.rim[i] = Math.sqrt(d); continue; } var nz = Math.sqrt(1 - d), Y = ny * ct - nz * st, Z = ny * st + nz * ct; AT.mx[i] = Math.atan2(nx, Z); AT.my[i] = K.clamp(AT.row(Math.asin(K.clamp(Y, -1, 1))), 0, K.GH - 1); AT.cl2[i] = Math.sqrt(Math.max(0, 1 - Y * Y)); AT.rim[i] = nz; }
  AT.mapped = AT.tilt;
};
AT.project = function (x, y) {
  var D = AT.D, r = D / 2 - 5, lon = (x / K.GW) * 6.28319 - AT.spin, lat = AT.lat(y), m = (y - K.GH / 2) / AT.MR, X = Math.cos(lat) * Math.sin(lon), Y = Math.sin(lat), Z = Math.cos(lat) * Math.cos(lon), st = Math.sin(AT.tilt), ct = Math.cos(AT.tilt);
  var f = AT.flat(), dl = ((lon % 6.28319) + 9.42478) % 6.28319 - 3.14159, nx = X * (1 - f) + dl * f, ny = (Y * ct + Z * st) * (1 - f) + (m + AT.mOf(AT.tilt)) * f;
  if (f > 0 && f < 1) for (var i = 0, k = 1 / ((1 - f) / Math.max(0.3, ct) + f); i < 4 && nx * nx + ny * ny < 0.8; i++) { var q = AT.ray(nx, ny); nx += (dl - q.l) * k; ny += (m - q.m) * k; } // halfway between ball and map, names must still sit on their towns
  return { x: D / 2 + nx * r, y: D / 2 + ny * r, z: -Y * st + Z * ct };
};
AT.face = function (x, y) { AT.spin = x / K.GW * 6.28319; AT.tilt = K.clamp(-AT.lat(y), -1.2, 1.2); AT.vs = AT.vt = 0; AT.goal = null; };
K.tint = function (W, a, soft) { return !a.idn ? (soft ? '#ffe9a0' : '#ffd25c')  : (soft ? '#c4e2d6' : '#7fc0ab'); };
AT.kinds = function (W, id) { var L = W.lands[id], n = 0, s = 0, a = W.agents[0].seen, b = W.agents[1].seen; for (var y = L.y0; y <= L.y1; y += 2) for (var x = L.x0; x <= L.x1; x += 2) { var i = y * W.w + x; if (W.land[i] === id && W.ter[i] > 1) { n++; if (a[i] || b[i]) s++; } } return n ? s / n : 0; };

// The world is a flat map wrapped round a ball. Laid on evenly, everything far north or south is squeezed into slivers, so it is laid
// on the way sea charts are: a round island is round wherever it lies. The map ends at 66 degrees, and beyond that is only ice.
AT.MR = K.GW / 6.28319; AT.mOf = function (a) { return Math.asinh(Math.tan(a)); };
AT.lat = function (y) { return Math.atan(Math.sinh((y - K.GH / 2) / AT.MR)); };
AT.row = function (a) { return K.GH / 2 + AT.MR * AT.mOf(K.clamp(a, -1.5, 1.5)); };
AT.ray = function (nx, ny) { // what a point on the disc looks at: turn away from the middle, and distance down the chart. The shader does the same sums
  var nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), st = Math.sin(AT.tilt), ct = Math.cos(AT.tilt), f = AT.flat();
  return { l: Math.atan2(nx, ny * st + nz * ct) * (1 - f) + nx * f, m: Math.atanh(K.clamp(ny * ct - nz * st, -0.9999, 0.9999)) * (1 - f) + (ny - AT.mOf(AT.tilt)) * f };
};

// ---- the shader globe
AT.VS = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';
AT.FS = ['precision highp float;',
'uniform vec2 uC; uniform float uR, uT, uPx, uSpin, uTilt, uF; uniform vec3 uSun, uSunV; uniform sampler2D uTex, uMask, uNoise;',
'float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
'float noise(vec3 x){ vec3 i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); vec2 g = texture2D(uNoise, (i.xy + vec2(37.0, 17.0) * i.z + f.xy + 0.5) / 256.0).ar; return mix(g.y, g.x, f.z); }',
'float room(float k){ return smoothstep(1.6, 5.0, uR / k); }',
'vec2 at(vec3 w){ float y = clamp(w.y, -0.9999, 0.9999); return vec2(atan(w.x, w.z) / 6.2831853, 0.5 + 0.5 * log((1.0 + y) / (1.0 - y)) / 3.1415927); }',
'vec2 crisp(vec2 uv){ vec2 p = uv * vec2(512.0, 256.0) - 0.5, i = floor(p), f = p - i; f = smoothstep(0.22, 0.78, f); return (i + f + 0.5) / vec2(512.0, 256.0); }',
'void main(){',
'  vec2 q = (gl_FragCoord.xy - uC) / uR; float r2 = dot(q, q), r = sqrt(r2), edge = 1.2 / uR;',
'  vec3 space = vec3(0.012, 0.016, 0.043);',
'  vec2 cell = floor(gl_FragCoord.xy / (26.0 * uPx)), in1 = gl_FragCoord.xy / (26.0 * uPx) - cell; float star = hash(cell);',
'  if (star > 0.6) { vec2 sp = vec2(hash(cell + 7.3), hash(cell + 19.1)) * 0.8 + 0.1; float big = (star - 0.6) * 2.5; space += vec3(0.85, 0.92, 1.0) * smoothstep(0.035 + 0.045 * big, 0.0, length(in1 - sp)) * (0.35 + 0.65 * big) * (0.75 + 0.25 * sin(uT * 1.3 + star * 900.0)); }',
'  float side = clamp(dot(q / max(r, 0.001), vec2(uSunV.x, -uSunV.y)) * 0.6 + 0.5 + uSunV.z * 0.4, 0.1, 1.0);',
'  space += (vec3(0.25, 0.52, 1.0) * exp(-max(r - 1.0, 0.0) * 34.0) * 0.6 + vec3(0.1, 0.22, 0.5) * exp(-max(r - 1.0, 0.0) * 9.0) * 0.28) * side;',
'  if (r > 1.0 + edge && uF <= 0.0) { gl_FragColor = vec4(space, 1.0); return; }',
'  vec3 n = vec3(q.x, -q.y, sqrt(max(0.0, 1.0 - r2)));',
'  float st = sin(uTilt), ct = cos(uTilt), ss = sin(uSpin), cs = cos(uSpin), Y = n.y * ct - n.z * st, Z = n.y * st + n.z * ct;',
'  if (uF > 0.0) { Y = clamp(Y, -0.9999, 0.9999); float lo = mix(atan(n.x, Z), n.x, uF), m = clamp(mix(0.5 * log((1.0 + Y) / (1.0 - Y)), n.y - 0.5 * log((1.0 + st) / (1.0 - st)), uF), -4.0, 4.0), e = exp(2.0 * m); Y = (e - 1.0) / (e + 1.0); float c = sqrt(max(0.0, 1.0 - Y * Y)); Z = c * cos(lo); n.x = c * sin(lo); }',
'  vec3 w = normalize(vec3(n.x * cs + Z * ss, Y, Z * cs - n.x * ss));',
'  vec2 uv = at(w), tile = vec2(1.0 / 512.0, 1.0 / 256.0);',
'  float n1 = noise(w * 41.0), n2 = noise(w * 41.0 + 31.7), n3 = noise(w * 97.0 + 5.1), n4 = noise(w * 223.0 + 9.4) - 0.5, r5 = room(521.0), n5 = r5 > 0.0 ? (noise(w * 521.0 + 3.3) - 0.5) * r5 : 0.0;',
'  float grain = (n3 - 0.5) * 0.5 * room(97.0) + n4 * 0.35 * room(223.0) + n5 * 0.3;',
'  vec2 bend = (vec2(n1, n2) - 0.5) * 1.5 + vec2(n4, n5) * vec2(0.6, 0.25) + vec2(n5, n4) * vec2(0.25, 0.6);',
'  vec2 cu = crisp(uv + bend * tile); vec4 tex = texture2D(uTex, cu), more = texture2D(uMask, cu);',
'  float h = texture2D(uTex, uv).a - 0.5 + (n3 - 0.5) * 0.17 + n4 * 0.12 + n5 * 0.05;',
'  float cap = smoothstep(0.492, 0.5, abs(uv.y - 0.5)); h = mix(h, 0.5, cap); vec3 land = mix(tex.rgb, vec3(0.9, 0.94, 0.97), cap);',
'  vec4 here = texture2D(uMask, uv); float relief = here.g * (1.0 - cap), shelf = here.b, day = smoothstep(-0.22, 0.34, dot(w, uSun)), aa = clamp(120.0 / uR, 0.012, 0.09);',
'  vec3 up = normalize(uSun - w * dot(uSun, w) + 0.0001);',
'  float deep = 1.0 - clamp(shelf * 1.7 + h * 0.5 + 0.25, 0.0, 1.0);',
'  float ripple = noise(w * 60.0 + vec3(uT * 0.05, 0.0, uT * 0.04));',
'  vec3 sea = mix(vec3(0.13, 0.47, 0.59), vec3(0.035, 0.15, 0.34), smoothstep(0.0, 0.85, deep)) * (0.94 + 0.12 * ripple) + n4 * 0.035 * room(223.0);',
'  sea = mix(sea, vec3(0.33, 0.72, 0.74), smoothstep(-0.2, -0.02, h) * 0.42);',
'  sea = mix(sea, vec3(0.86, 0.95, 0.96), smoothstep(0.045, 0.0, abs(h + 0.075 + 0.03 * sin(uT * 0.8 + n1 * 12.0))) * smoothstep(0.45, 0.7, n1) * 0.4 * room(60.0));',
'  vec3 eye = vec3(ct * ss, -st, ct * cs), hv = normalize(uSun + eye);',
'  sea += vec3(1.0, 0.9, 0.68) * pow(max(dot(normalize(w + (ripple - 0.5) * 0.05), hv), 0.0), 60.0) * 0.34 * day * (1.0 - uF);',
'  if (h > -aa) {',
'  float rise = relief * 1.3 + (n3 - 0.5) * (0.18 + relief * 0.7) + n4 * (0.12 + relief * 0.4) * room(223.0);',
'  vec3 wu = normalize(w + up * 0.009); float ahead = texture2D(uMask, at(wu)).g * (1.0 - cap) * 1.3 + (noise(wu * 97.0 + 5.1) - 0.5) * (0.18 + relief * 0.7) + (noise(wu * 223.0 + 9.4) - 0.5) * (0.12 + relief * 0.4) * room(223.0);',
'  land *= 1.0 + grain * 0.34 + (n1 - 0.5) * 0.16;',
'  land = mix(land, vec3(0.93, 0.95, 0.98), smoothstep(0.92, 1.12, rise) * 0.85);',
'  land *= 1.0 + clamp((rise - ahead) * 0.75, -0.42, 0.34);',
'  land = mix(land, vec3(0.17, 0.46, 0.6) * (0.95 + 0.1 * ripple), smoothstep(0.42, 0.6, more.a) * (1.0 - cap));',
'  land = mix(land, vec3(0.86, 0.78, 0.56), smoothstep(0.06, 0.01, h) * 0.45 * (1.0 - cap));',
'  }',
'  vec3 col = mix(sea, land, smoothstep(-aa, aa, h));',
'  float seen = here.r, turn = uT * 0.006;',
'  vec3 cw = w * 3.4 + vec3(turn, 0.0, -turn); cw += (vec3(noise(cw * 1.7 + 4.0), noise(cw * 1.7 + 17.0) * 0.5, noise(cw * 1.7 + 29.0)) - 0.5) * 0.85; cw.y *= 1.25;',
'  float puff = noise(cw) * 0.5 + noise(cw * 2.3 + 8.0) * 0.27 + noise(cw * 5.1 + 3.0) * 0.14 + noise(cw * 13.0 + turn * 3.0) * 0.09;',
'  float near = clamp((uR / uPx - 260.0) / 700.0, 0.0, 1.0);',
'  float open = smoothstep(0.25, 0.75, seen + (noise(w * 9.0) - 0.5) * 0.5 + (n1 - 0.5) * 0.24);',
'  vec3 dim = mix(col, vec3(dot(col, vec3(0.3, 0.5, 0.2))) * vec3(0.8, 0.95, 1.12), 0.45) * 0.72 + vec3(0.05, 0.075, 0.115); col = mix(dim, col, open);',
'  float cloud = mix(smoothstep(0.44, 0.7, puff) * 0.9, smoothstep(0.56, 0.78, puff) * 0.72 * (1.0 - near), open);',
'  col = mix(col, vec3(0.9, 0.94, 1.0) * (0.8 + smoothstep(0.45, 0.85, puff) * 0.24), cloud);',
'  vec3 night = col * vec3(0.24, 0.31, 0.5) + vec3(0.004, 0.008, 0.022), dusk = col * vec3(1.04, 0.79, 0.68);',
'  col = mix(night, mix(dusk, col, smoothstep(0.3, 0.95, day)), day);',
'  float limb = pow(1.0 - n.z, 2.6) * (1.0 - uF); col = mix(col, vec3(0.36, 0.62, 1.0) * (0.12 + day * 0.86), limb * 0.72);',
'  gl_FragColor = vec4(uF > 0.0 ? col : mix(col, space, smoothstep(1.0 - edge, 1.0 + edge, r)), 1.0);',
'}'].join('\n');
AT.grain = function () { // one picture of plain noise, laid out so that a single look-up gives two layers of it. Much lighter for a phone than working noise out dot by dot
  var a = new Uint8Array(65536), b = new Uint8Array(131072), s = 12345, i, x, y; for (i = 0; i < 65536; i++) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; a[i] = (s ^ s >>> 13) >>> 8 & 255; }
  for (y = 0; y < 256; y++) for (x = 0; x < 256; x++) { i = y * 256 + x; b[i * 2] = a[i]; b[i * 2 + 1] = a[(y + 17 & 255) * 256 + (x + 37 & 255)]; } return b;
};
AT.gpu = function (cv) { // null when the phone has no WebGL
  var o = { antialias: false, alpha: false, powerPreference: 'high-performance' }, gl = null, P = {}; try { gl = cv.getContext('webgl', o); } catch (e) { } if (!gl) return null;
  var sh = function (t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
  var tx = function (unit, wdt, fmt, data) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, P.t[unit]); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, K.GW, K.GH, 0, fmt, gl.UNSIGNED_BYTE, data); };
  var setup = function () {
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, AT.VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, AT.FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link');
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['uC', 'uR', 'uT', 'uPx', 'uSpin', 'uTilt', 'uF', 'uSun', 'uSunV', 'uTex', 'uMask', 'uNoise'].forEach(function (k) { P[k] = gl.getUniformLocation(pr, k); });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    P.t = [0, 1, 2].map(function (u) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; });
    gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, 256, 256, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, AT.grain()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    P.c = P.m = 0;
  };
  setup(); cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); P.lost = 1; }); cv.addEventListener('webglcontextrestored', function () { P.lost = 0; setup(); });
  return { draw: function (x, y, r, t, px, sun, sunV) {
    if (P.lost) return; if (P.c !== AT.verC) { P.c = AT.verC; tx(0, 4, gl.RGBA, AT.gc); } if (P.m !== AT.verM) { P.m = AT.verM; tx(1, 4, gl.RGBA, AT.gm); }
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(P.uC, x * px, cv.height - y * px); gl.uniform1f(P.uR, r * px); gl.uniform1f(P.uT, t); gl.uniform1f(P.uPx, px); gl.uniform1f(P.uSpin, AT.spin); gl.uniform1f(P.uTilt, AT.tilt); gl.uniform1f(P.uF, AT.on ? AT.flat() : 0);
    gl.uniform3f(P.uSun, sun[0], sun[1], sun[2]); gl.uniform3f(P.uSunV, sunV[0], sunV[1], sunV[2]); gl.uniform1i(P.uTex, 0); gl.uniform1i(P.uMask, 1); gl.uniform1i(P.uNoise, 2); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }, end: function () { var x = gl.getExtension('WEBGL_lose_context'); P.lost = 1; if (x) x.loseContext(); } };
};
// soft versions of the map for the shader: land with a smooth edge, land colour carried a little way out to sea, and where they have been
AT.soft = function (a, n, wrapY) { // a 5-wide blur, round the world and down it
  var w = K.GW, h = K.GH, b = new Float32Array(a.length), x, y, k, s; for (y = 0; y < h; y++) for (x = 0; x < w; x++) { s = 0; for (k = -n; k <= n; k++) s += a[y * w + (x + k & w - 1)]; b[y * w + x] = s / (2 * n + 1); }
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { s = 0; for (k = -n; k <= n; k++) s += b[Math.max(0, Math.min(h - 1, y + k)) * w + x]; a[y * w + x] = s / (2 * n + 1); } return a;
};
AT.bake = function (W, colour, all) {
  AT.paint(W); var N = K.GW * K.GH, i, w = K.GW, x, y, m = new Float32Array(N);
  var P = W.patch, A = W.agents, ex = P.x + P.w / 2, ey = P.y + P.h / 2;
  for (i = 0; i < N; i++) { x = (i % w - ex) / (P.w * 0.56); y = ((i / w | 0) - ey) / (P.h * 0.56); m[i] = A[0].seen[i] || A[1].seen[i] ? 255 : 255 * K.clamp((1.15 - x * x - y * y) * 2.5, 0, 1); } if (all) m.fill(255); AT.soft(m, 3); /* home sits in a round clearing, with a ragged edge */ AT.gm = AT.gm || new Uint8Array(N * 4); for (i = 0; i < N; i++) AT.gm[i * 4] = m[i]; AT.verM = (AT.verM || 0) + 1;
  if (!colour && AT.gc) { if (K.Crown) K.Crown.tint(W, AT.tex); return; }
  var T = K.T, L = new Float32Array(N), wd = new Float32Array(N), hi = new Float32Array(N), c = [0, 1, 2].map(function () { return new Float32Array(N); }), t = AT.tex, H = {};
  H[T.PEAK] = 1; H[T.LAVA] = 0.95; H[T.ROCK] = 0.5; H[T.ASH] = 0.35; H[T.FOREST] = H[T.JUNGLE] = 0.2; H[T.DUNE] = 0.12;
  for (i = 0; i < N; i++) { var k = W.ter[i], dry = k > 1, fresh = k === T.FRESH || k === T.STREAM; L[i] = dry ? 1 : 0; wd[i] = dry && !fresh ? 1 : 0; hi[i] = H[k] || 0; AT.gm[i * 4 + 3] = fresh ? 255 : 0; if (wd[i]) for (y = 0; y < 3; y++) c[y][i] = t[i * 3 + y]; }
  var own = wd.slice(), shelf = AT.soft(AT.soft(L.slice(), 4), 4), wide = AT.soft(L.slice(), 2); AT.soft(L, 1); AT.soft(hi, 1); AT.soft(AT.soft(wd, 2), 1); c.forEach(function (q) { AT.soft(AT.soft(q, 2), 1); }); // every spot of land keeps its own colour; the blurred one is only for under the lakes and past the shore
  AT.gc = AT.gc || new Uint8Array(N * 4);
  for (i = 0; i < N; i++) { x = wd[i] > 0.01 ? 1 / wd[i] : 0; for (y = 0; y < 3; y++) AT.gc[i * 4 + y] = own[i] ? t[i * 3 + y] * 0.8 + c[y][i] * x * 0.2 : x ? Math.min(255, c[y][i] * x) : [200, 184, 130][y]; AT.gc[i * 4 + 3] = K.clamp((L[i] * 0.7 + wide[i] * 0.3) * 255, 0, 255); AT.gm[i * 4 + 1] = hi[i] * 255; AT.gm[i * 4 + 2] = shelf[i] * 255; }
  if (K.Crown) { K.Crown.tint(W, AT.gc, 4); K.Crown.tint(W, AT.tex); } AT.verC = (AT.verC || 0) + 1;
};

// ---- the page
AT.R0 = function () { return Math.min(AT.w * 0.44, AT.room * 0.46, 330); };
// One long zoom joins the map and the globe. A step on the map is as wide as the same step on the middle of the globe, so
// the two pictures can lie exactly on top of each other while one melts into the other under the fingers.
AT.ZB = 0.8; AT.mix = 0; // the map zoom at which only the globe is left; how much of the globe is showing
AT.unit = function () { return R.TS * K.GW / 6.28319 / AT.R0(); }; // globe zoom for one step of map zoom
AT.zOf = function (z) { return z * AT.unit(); };
AT.ease = function (v, a, b) { v = K.clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
AT.far = function () { return Math.log(Math.max(1, AT.zoom)) / Math.log(AT.zOf(AT.ZB)); }; // 0 the whole world, 1 where the land takes over
AT.lim = function () { return 1.2 - 0.045 * AT.ease(AT.far(), 0.3, 1); };
AT.centre = function () { var k = AT.ease(AT.far(), 0.1, 0.85); AT.cy = (62 + AT.room / 2) * (1 - k) + AT.h / 2 * k; AT.tilt = K.clamp(AT.tilt, -AT.lim(), AT.lim()); };
AT.flat = function () { return AT.g ? AT.ease(AT.far(), 0.5, 1) : 0; }; // close to the ground the ball opens out flat, as the map is
AT.under = function (sx, sy, max) { // the exact spot under a point on the screen, as angles
  var r = AT.R0() * AT.zoom, nx = (sx - AT.cx) / r, ny = (sy - AT.cy) / r, d = nx * nx + ny * ny; if (d >= (max || 0.72)) return null;
  var q = AT.ray(nx, ny); return { s: AT.spin + q.l, t: Math.atan(Math.sinh(q.m)) };
};
AT.turn = function (dx, dy) { var r = AT.R0() * AT.zoom, f = AT.flat(), c = Math.cos(AT.tilt); AT.spin -= dx / r * ((1 - f) / Math.max(0.3, c) + f); AT.tilt = K.clamp(AT.tilt + dy / r * (1 - f + f * c), -AT.lim(), AT.lim()); }; // the ground stays under the finger
AT.zoomTo = function (z, sx, sy) { // the ground under (sx, sy) stays there
  var q = AT.under(sx, sy), w = AT.ease(AT.zoom, 1, 2.2); AT.zoom = K.clamp(z, 0.8, AT.zOf(K.Main.Z0) * 1.001); AT.centre();
  for (var n0 = 0; q && w && n0 < (w === 1 ? 4 : 1); n0++) { var p = AT.under(sx, sy); if (!p) break; AT.spin += (q.s - p.s) * w; AT.tilt = K.clamp(AT.tilt - (q.t - p.t) * w, -AT.lim(), AT.lim()); } // a few small steps, so pinching in and out does not wander off
  if (!AT.free && AT.zoom > AT.zOf(AT.ZB) * 0.8) { // coming down over haze: lean toward somewhere they know, or stop
    var c = AT.mid(), X = Math.floor(c.x), Y = Math.floor(c.y), n = K.nearTile({ w: K.GW, h: K.GH }, X, Y, 16, function (i) { return AT.mask[i]; });
    if (n && n.d > 0) { AT.spin += (n.x + 0.5 - c.x) / K.GW * 6.28319 * 0.25; AT.tilt -= (AT.lat(n.y + 0.5) - AT.lat(c.y)) * 0.25; }
    if (!n || n.d > 3) { AT.zoom = Math.min(AT.zoom, AT.zOf(AT.ZB) * 0.98); if (!n) AT.say('Only haze. Nobody has been there yet.'); }
  }
};
AT.mid = function () { return { x: (AT.spin / 6.28319 % 1 + 1) % 1 * K.GW, y: K.clamp(AT.row(-AT.tilt), 0, K.GH - 0.01) }; };
AT.pinch = function (k, x, y, dx, dy) { AT.goal = null; if (AT.zoom > AT.zOf(K.Main.Z0) * 1.002) { AT.land(); K.Main.pinchBy(k, x, y, dx, dy, K.Main.cam.pt); return; } AT.vs = AT.vt = 0; AT.touchT = performance.now(); AT.zoomTo(AT.zoom * k, x, y); if (dx || dy) AT.turn(dx, dy); if (AT.zoom >= AT.zOf(K.Main.Z0)) AT.land(); };
AT.wheel = function (f, x, y) { var b = AT.goal && AT.goal.w ? AT.goal.z : AT.zoom; AT.vs = AT.vt = 0; AT.touchT = performance.now(); AT.goal = { z: K.clamp(b * f, 0.9, AT.zOf(K.Main.Z0) * 1.03), w: 1, x: x, y: y }; };
AT.warm = function () { // everything slow is done early, while nobody is touching anything
  var W = K.W; AT.dom(); AT.bake(W, 1); AT.bakedW = W; if (!AT.on && AT.g) { $('globeGl').width = $('globeGl').height = 8; AT.g.draw(4, 4, 3, 0, 1, [0, 0, 1], [0, 0, 1]); }
};
AT.enter = function () { // rise from the land
  var W = K.W, M = K.Main; AT.dom(); if (AT.bakedW !== W) { AT.bake(W, 1); AT.bakedW = W; } AT.list(); AT.say(); U.closeOverlay(); if (U.open != null) U.closeSheet(); $('peek').hidden = true;
  var g = $('globe'); g.style.opacity = 0; g.hidden = false; AT.on = 1; AT.t0 = performance.now(); AT.last = 0; AT.free = 1; AT.size(); M.cam.vx = M.cam.vy = 0; M.cam.tz = M.cam.to = null;
  AT.from = { x: R.cam.x, y: R.cam.y, z: R.cam.z }; AT.face(R.cam.x, R.cam.y); AT.zoom = AT.zOf(Math.max(M.Z0, R.cam.z)); AT.centre();
};
AT.land = function () { // the land takes over again, exactly where the globe was
  AT.landT = performance.now();
  var M = K.Main, G = AT.goal, c = AT.mid(), f; AT.on = AT.mix = 0; AT.goal = null; R.cam.x = c.x; R.cam.y = c.y; R.cam.z = M.Z0; M.zoomAt(R.vw / 2, R.vh / 2, AT.zoom / AT.unit()); AT.hide();
  if (R.follow != null) { f = K.W.agents[R.follow]; if (Math.hypot(R.wx(f.x) - c.x, f.y - c.y) > 14) R.follow = null; }
  if (!G) return; M.touchT = performance.now();
  if (G.who != null) { M.snap(G.who); R.snapT = 0.9; } else if (G.x != null && R.follow == null && !G.w) M.cam.to = { x: G.x, y: G.y };
  if (G.m) { M.cam.tz = G.m; M.cam.ax = R.vw / 2; M.cam.ay = R.vh / 2; M.cam.slow = 1; }
};
AT.fingers = 0;
AT.hide = function () { var g = $('globe'); g.style.opacity = 0; if (!AT.fingers) { g.hidden = true; g.style.opacity = ''; } }; // a page that vanishes under a finger would drop the pinch
AT.release = function (v) { // let go: carry on a little, and never stop halfway between the two pictures
  if (!AT.on) { AT.hide(); return; } v = v || 0; AT.touchT = performance.now();
  var c = AT.mid(), ok = AT.free || AT.mix < 1 || AT.mask[Math.floor(c.y) * K.GW + Math.floor(c.x)], far = AT.far(), rest = Math.exp(0.42 * Math.log(AT.zOf(AT.ZB)));
  if (far > 0.46) { if (ok && (AT.mix <= 0.3 || v > 0.3 || v > -0.3 && AT.mix < 0.5)) AT.goal = { z: AT.zOf(K.Main.Z0 * 1.12), m: K.Main.Z0 * 1.12 }; else AT.goal = { z: v < -0.3 ? 1 : rest }; }
  else if (Math.abs(v) > 0.4 || AT.zoom < 1) AT.goal = { z: K.clamp(AT.zoom * Math.exp(K.clamp(v, -6, 6) * 0.13), 1, rest) };
};
AT.down = function (x, y, z, who) { AT.goal = { s: AT.near(x / K.GW * 6.28319), t: -AT.lat(y), z: AT.zOf(z), m: z, x: x, y: y, who: who }; AT.vs = AT.vt = 0; }; // through the air to a place
AT.back = function () { // back to where they were looking
  if (!AT.on) return; var f = AT.from, a = R.follow != null && K.W.agents[R.follow]; AT.down(a ? a.x + 0.5 : f.x, a ? a.y : f.y, Math.max(K.Main.Z0 * 1.25, f.z), a ? R.follow : null);
};
AT.dom = function () {
  if ($('globe')) return; var d = document.createElement('section'); d.id = 'globe'; d.hidden = true; d.setAttribute('aria-label', 'The world');
  d.innerHTML = '<canvas id="globeGl" aria-hidden="true"></canvas><canvas id="globeCv" aria-label="The world, seen from far away"></canvas><header><button class="btn" id="globeX">‹ Back</button><h2>The world</h2><button class="x" id="globeMe" aria-label="Find them">⌖</button></header><div id="globeFoot"><p id="globeSay"></p><div class="globeStat" id="globeStat"></div><div class="lands" id="globeLands"></div></div>';
  document.body.appendChild(d); AT.wire($('globeCv')); $('globeX').onclick = function () { AT.back(); };
  $('globeMe').onclick = function () { AT.who = ((AT.who == null ? 1 : AT.who) + 1) % 2; var a = K.W.agents[AT.who]; AT.fly(a.x, a.y); AT.say(K.nameOf(K.W, a) + ' is here. Tap again for the other one.'); };
  try { AT.g = AT.gpu($('globeGl')); } catch (e) { console.warn('globe', e && e.message); AT.g = null; } if (!AT.g) $('globeGl').hidden = true;
};
AT.say = function (t) { $('globeSay').textContent = t || 'Drag to turn it. Tap a place to go there.'; };
AT.list = function () {
  var W = K.W, A = W.agents, ids = Object.keys(W.been).map(Number).filter(function (id) { return W.lands[id]; }).sort(function (p, q) { return W.been[p].t - W.been[q].t; }), seen = 0; for (var i = 0; i < AT.mask.length; i++) seen += AT.mask[i];
  var pc = seen / AT.mask.length * 100, big;
  $('globeStat').innerHTML = '<span><b>' + (pc < 10 ? pc.toFixed(1) : Math.round(pc)) + '%</b> of the world seen</span><span><b>' + ids.length + '</b> ' + (ids.length === 1 ? 'land' : 'lands') + ' walked</span><span><b>' + Object.keys(W.lmSeen).length + '</b> wonders found</span>';
  $('globeLands').innerHTML = ids.map(function (id) {
    var L = W.lands[id], here = A.filter(function (a) { return K.landAt(W, a.x, a.y) === id; }).map(function (a) { return K.nameOf(W, a); }), wn = L.lm.filter(function (m) { return W.lmSeen[m.y * W.w + m.x]; }).map(function (m) { return K.LM[m.k][0]; }); big = L.n > 260;
    return '<button data-l="' + id + '"><b>' + (id === W.homeLand ? '🏠 Home' : K.esc(K.cap(K.landName(W, id)))) + '</b>' + (here.length ? '<i>' + K.esc(K.listText(here)) + (here.length > 1 ? ' are here' : ' is here') + '</i>' : '') + '<small>' + (id === W.homeLand ? 'Where they woke' : K.cap(id === W.isletLand ? 'the first land they ever reached' : K.LAND_DESC[L.kind]) + ', day ' + K.dayOf(W.been[id].t)) + (big ? ' · ' + Math.round(AT.kinds(W, id) * 100) + '% walked' : '') + K.farCard(W, id) + (wn.length ? ' · ' + K.esc(K.listText(wn)) : '') + '</small></button>';
  }).join('') + (ids.length === 1 && !(W.folk && W.folk.pl.length > 2) ? '<p class="muted">Under the haze are lands nobody has seen. One day they may build something that floats.</p>' : '');
  $('globeLands').querySelectorAll('button').forEach(function (b) { b.onclick = function () {
    var id = +b.dataset.l, L = W.lands[id], p = A.find(function (a) { return K.landAt(W, a.x, a.y) === id; }) || (id === W.homeLand && A[0].homes && A[0].homes[id]) || (id === W.homeLand ? W.spawn : (A[0].homes || {})[id]);
    if (!p) for (var y = L.y0; y <= L.y1 && !p; y++) for (var x = L.x0; x <= L.x1; x++) if (W.land[y * W.w + x] === id && AT.mask[y * W.w + x] && W.ter[y * W.w + x] > 1) { p = { x: x, y: y }; break; }
    AT.dive(p || L);
  }; });
};
AT.open = function () { if (!AT.on) AT.enter(); AT.goal = { z: 1 }; };
AT.close = function () { AT.on = AT.mix = 0; AT.goal = null; if ($('globe')) $('globe').hidden = true; R.cam.z = Math.max(K.Main.Z0, R.cam.z); };
AT.near = function (lon) { return AT.spin + ((lon - AT.spin) % 6.28319 + 9.42478) % 6.28319 - 3.14159; }; // the short way round
AT.fly = function (x, y, z) { AT.vs = AT.vt = 0; AT.goal = { s: AT.near(x / K.GW * 6.28319), t: K.clamp(-AT.lat(y), -1.2, 1.2), z: Math.min(AT.zOf(AT.ZB) * 0.9, z || Math.max(AT.zoom, 1.8)) }; };
AT.dive = function (p, who) { AT.down(p.x + 0.5, p.y, 2.6, who); };
AT.size = function () { var g = $('globe'), w = g.clientWidth, h = g.clientHeight; AT.w = w; AT.h = h; AT.cx = w / 2; AT.room = Math.max(120, h - 62 - $('globeFoot').offsetHeight); AT.centre(); };
AT.pick = function (sx, sy) { // the bit of the world under a point on the screen
  var q = AT.under(sx, sy, 1); return q && { x: Math.floor(((q.s / 6.28319 % 1) + 1) % 1 * K.GW), y: K.clamp(Math.floor(AT.row(q.t)), 0, K.GH - 1) };
};
AT.wire = function (cv) {
  var P = {}, st = null, pin = null, moved = 0, tr = [], count = function () { return (AT.fingers = Object.keys(P).length); };
  var two = function () { var i = Object.keys(P), a = P[i[0]], b = P[i[1]]; return { d: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  cv.addEventListener('pointerdown', function (e) { if (e.button > 0) return; try { cv.setPointerCapture(e.pointerId); } catch (x) { } P[e.pointerId] = { x: e.clientX, y: e.clientY }; var fly = Math.hypot(AT.vs, AT.vt) > 0.35; AT.goal = null; AT.vs = AT.vt = 0; tr = []; if (count() === 1) { st = { x: e.clientX, y: e.clientY, fly: fly }; moved = 0; } else { moved = 1; pin = two(); } });
  cv.addEventListener('pointermove', function (e) {
    var p = P[e.pointerId]; if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pin) { var q = two(); K.Main.pinchBy(q.d / pin.d, pin.x, pin.y, q.x - pin.x, q.y - pin.y, e.timeStamp); pin = q; return; }
    if (!AT.on) { K.Main.pan(dx, dy); return; }
    if (!moved) { if (Math.hypot(e.clientX - st.x, e.clientY - st.y) > 7) moved = 1; return; }
    AT.free = 0; AT.touchT = performance.now(); AT.turn(dx, dy); tr.push({ t: e.timeStamp, x: e.clientX, y: e.clientY }); while (tr.length > 2 && e.timeStamp - tr[0].t > 90) tr.shift();
  });
  var up = function (e) {
    if (!P[e.pointerId]) return; delete P[e.pointerId]; var n = count(), was = pin; if (n >= 2) { pin = two(); return; } pin = null; if (n) { tr = []; return; }
    if (was || !AT.on || AT.mix > 0) { K.Main.letGo(e.timeStamp); if (was || !AT.on) return; }
    if (e.type === 'pointerup' && !moved) { if (!st || !st.fly) AT.tap(e.clientX, e.clientY); }
    else if (!was && tr.length > 1 && e.timeStamp - tr[tr.length - 1].t < 60) { var a = tr[0], b = tr[tr.length - 1], s = Math.max(8, b.t - a.t) / 1000, r = AT.R0() * AT.zoom; AT.vs = K.clamp(-(b.x - a.x) / s / r / Math.max(0.45, Math.cos(AT.tilt)), -7, 7); AT.vt = K.clamp((b.y - a.y) / s / r, -5, 5); }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  cv.addEventListener('wheel', function (e) { e.preventDefault(); if (AT.on) AT.wheel(Math.exp(-K.clamp(e.deltaY * (e.deltaMode === 1 ? 30 : 1), -160, 160) * (e.ctrlKey ? 0.008 : 0.0022)), e.clientX, e.clientY); }, { passive: false });
};
AT.tap = function (sx, sy) {
  var h = (AT.hits || []).filter(function (q) { return Math.abs(q.x - sx) < Math.max(22, q.w) && Math.abs(q.y - sy) < 18; }).sort(function (p, q) { return Math.hypot(p.x - sx, p.y - sy) - Math.hypot(q.x - sx, q.y - sy); })[0];
  if (h && h.v != null) { K.FolkView.village(h.v); return; }
  if (h) { AT.dive(K.W.agents[h.i], h.i); return; }
  var p = AT.pick(sx, sy); if (!p) return; if (AT.mask[p.y * K.GW + p.x]) AT.dive(p); else AT.say('Only haze. Nobody has been there yet.');
};
AT.frame = function () {
  var W = K.W, now = performance.now(), dt = Math.min(0.1, (now - (AT.last || now)) / 1000), G = AT.goal; AT.last = now; if (!W) return;
  AT.size(); var Z0 = K.Main.Z0, busy = AT.fingers || K.Main.cam.down;
  if (!G && !busy && AT.far() > 0.46 && now - AT.touchT > 200) { AT.release(); G = AT.goal; }
  if (G) {
    G.t0 = G.t0 || now - 16; var on = AT.ease(now - G.t0, -120, 300), k = 1 - Math.exp(-dt * (G.w ? 14 : G.m ? 4.6 : 4) * (G.w ? 1 : on));
    if (G.w) AT.zoomTo(AT.zoom * Math.pow(G.z / AT.zoom, k), G.x, G.y);
    else { if (G.s != null) { var ks = 1 - Math.pow(1 - k, G.m ? 2.6 : 1); AT.spin += (G.s - AT.spin) * ks; AT.tilt += (G.t - AT.tilt) * ks; } var lz = Math.log(G.z / AT.zoom), top = dt * 3.3; AT.zoom *= Math.exp(K.clamp(lz * k, -top, top)); AT.centre(); }
    if (Math.abs(Math.log(G.z / AT.zoom)) < 0.004 && (G.s == null || Math.abs(G.s - AT.spin) < 0.002)) AT.goal = null;
    if (AT.zoom >= AT.zOf(Z0) && G.z >= AT.zOf(Z0)) { AT.goal = G; AT.land(); return; }
  }
  else if (AT.zoom >= AT.zOf(Z0)) { AT.land(); return; }
  else if (!busy) { AT.spin += AT.vs * dt; AT.tilt = K.clamp(AT.tilt + AT.vt * dt, -AT.lim(), AT.lim()); var f = Math.exp(-dt * 2.6); AT.vs *= f; AT.vt *= f; }
  var mz = AT.zoom / AT.unit(); AT.mix = AT.ease(Z0 - mz, 0, Z0 - AT.ZB); $('globe').style.opacity = AT.mix; if (AT.mix === 1 && AT.zoom < AT.zOf(AT.ZB) * 0.5) AT.free = 0;
  if (AT.mix < 1) { var mc = AT.mid(); R.cam.x = mc.x; R.cam.y = mc.y; R.cam.z = Math.max(AT.ZB, mz); } // the map underneath keeps step
  else if (R.vw && now - AT.t0 > 300 && (AT.goal ? AT.goal.m && AT.goal.x != null && !AT.goal.w : AT.far() > 0.5)) { // coming down: paint the ground there before anybody can see it
    var to = AT.goal || AT.mid(); R.cam.x = to.x; R.cam.y = to.y; R.cam.z = AT.ZB; R.ahead(W);
  }
  var ch = 1 - AT.ease(AT.far(), 0.46, 0.75); if (ch !== AT.chrome) { AT.chrome = ch; var gl = $('globe'); gl.firstElementChild.nextElementSibling.nextElementSibling.style.opacity = $('globeFoot').style.opacity = ch; gl.classList.toggle('near', ch < 0.5); }
  if (!busy && !AT.goal && AT.mix === 1 && Date.now() - AT.painted > 5000) { var cv0 = K.Crown && K.Crown.ver; if (K.Crown) K.Crown.owners(W); AT.bake(W, K.Crown && K.Crown.ver !== cv0 ? 1 : 0); }
  var r = AT.R0() * AT.zoom, dpr = Math.min(2, window.devicePixelRatio || 1), hr = K.Skip && K.Skip.on ? 12 : K.hourOf(W.t), sl = W.spawn.x / K.GW * 6.28319 + (12 - hr) / 24 * 6.28319;
  AT.slow = (AT.slow || 0) * 0.95 + dt * 50; if (AT.slow > 33 && now - AT.t0 > 1500 && (AT.q || 1) > 0.45) { AT.q = (AT.q || 1) * 0.8; AT.slow = 0; AT.t0 = now; } // a slower phone draws fewer dots
  if (AT.g) {
    var gc = $('globeGl'), px = dpr * (AT.q || 1), gw = Math.round(AT.w * px), gh = Math.round(AT.h * px); if (gc.width !== gw || gc.height !== gh) { gc.width = gw; gc.height = gh; }
    var sun = [Math.sin(sl) * 0.96, -0.28, Math.cos(sl) * 0.96], S = Math.sin(AT.spin), C = Math.cos(AT.spin), zr = sun[0] * S + sun[2] * C, st = Math.sin(AT.tilt), ct = Math.cos(AT.tilt);
    AT.g.draw(AT.cx, AT.cy, r, now / 1000 % 5000, px, sun, [sun[0] * C - sun[2] * S, sun[1] * ct + zr * st, -sun[1] * st + zr * ct]);
  }
  var cv = $('globeCv'); if (cv.width !== Math.round(AT.w * dpr) || cv.height !== Math.round(AT.h * dpr)) { cv.width = Math.round(AT.w * dpr); cv.height = Math.round(AT.h * dpr); }
  var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, AT.w, AT.h); if (!AT.g) AT.plain(W, c, r, sl - AT.spin);
  c.textAlign = 'center'; c.textBaseline = 'middle'; AT.hits = []; var u = r / (AT.D / 2 - 5), sz = Math.min(2, Math.sqrt(AT.zoom));
  var mark = function (x, y, fn) { var p = AT.project(x, y); if (p.z > 0.14 || AT.flat() === 1) { c.globalAlpha = K.clamp((p.z - 0.14) * 5, AT.flat() === 1 ? 1 : 0, 1); fn(AT.cx + (p.x - AT.D / 2) * u, AT.cy + (p.y - AT.D / 2) * u); c.globalAlpha = 1; } };
  if ((hr > 19 || hr < 6) && !(W.folk && W.folk.pl.length)) mark(W.spawn.x, W.spawn.y, function (x, y) { var g = c.createRadialGradient(x, y, 0, x, y, 16 * sz); g.addColorStop(0, 'rgba(255,190,90,.75)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(x - 40, y - 40, 80, 80); });
  for (var k2 in W.lmSeen) mark(k2 % W.w, (k2 / W.w) | 0, function (x, y) { c.fillStyle = '#ffe9a0'; c.strokeStyle = 'rgba(40,24,6,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 4, y); c.lineTo(x, y + 5); c.lineTo(x - 4, y); c.closePath(); c.fill(); c.stroke(); });
  var used = [], names = [], label = function (txt, x, y, col, size) { if (c.globalAlpha < 0.6) return 0; /* nothing written past the edge of the world */ c.font = '700 ' + size + 'px "Pixelify Sans", monospace'; var hw = c.measureText(txt).width / 2; if (used.some(function (q) { return Math.abs(q[0] - x) < q[2] + hw + 3 && Math.abs(q[1] - y) < 15; })) return 0; used.push([x, y, hw]); names.push([txt, x, y, col, size]); return hw; }; var write = function (txt, x, y, col, size) { c.font = '700 ' + size + 'px "Pixelify Sans", monospace'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(4,10,24,.8)'; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y); };
  var A = W.agents, close = Math.abs(R.wx(A[0].x) - R.wx(A[1].x)) + Math.abs(A[0].y - A[1].y) < 40 / u * K.GH / 60;
  A.forEach(function (a) { mark(a.x + 0.5, a.y + 0.4, function (x, y) { var pu = 5 + Math.sin(now / 300 + a.idn) * 0.8, X = x + (close ? a.idn * 14 - 7 : 0); c.fillStyle = 'rgba(4,10,24,.85)'; c.beginPath(); c.arc(X, y, pu + 2, 0, 7); c.fill(); c.fillStyle = K.tint(W, a); c.beginPath(); c.arc(X, y, pu, 0, 7); c.fill(); var hw = label(K.nameOf(W, a), X + (close ? (a.idn ? 22 : -26) : 0), y - 17, K.tint(W, a, 1), 14); AT.hits.push({ i: a.idn, x: X, y: y - 8, w: hw || 16 }); }); });
  if (K.FolkView) K.FolkView.globe(W, mark, c, label, u);
  if (!(W.folk && W.folk.pl.length)) mark(W.spawn.x, W.spawn.y, function (x, y) { label('home', x, y + 20, '#ffe9c0', 13); });
  for (var id in W.been) if (W.been[id].n && W.lands[id]) { var L = W.lands[id]; mark(L.x, L.y, function (x, y) { label(W.been[id].n, x, y + 27, '#ffffff', 13); }); }
  names.forEach(function (q) { write.apply(null, q); }); // names go on top of every dot, road and light
};
AT.plain = function (W, c, r, sunL) { // the simpler globe, painted dot by dot
  var D = AT.D, cl = AT.clouds(), off = AT.off || (AT.off = R.mk(D, D, function () { })), o = off.getContext('2d'), img = AT.img || (AT.img = o.createImageData(D, D)), d = img.data, tex = AT.tex, mk = AT.mask, sx = AT.spin / 6.28319 * K.GW, drift = Date.now() / 900; if (AT.mapped !== AT.tilt || !AT.mx) AT.map();
  for (var i = 0; i < D * D; i++) {
    var q = i * 4, ty = AT.my[i]; if (ty < 0) { var g = AT.rim[i]; d[q] = 90; d[q + 1] = 140; d[q + 2] = 240; d[q + 3] = g < 1.05 ? (1.05 - g) / 0.05 * 120 : 0; continue; }
    var tx = Math.floor(AT.mx[i] / 6.28319 * K.GW + sx) & 511, j = ty * K.GW + tx, cc = cl[(ty >> 1) * 256 + ((tx + drift) >> 1 & 255)], th = mk[j] ? (cc > 165 ? (cc - 165) / 230 : 0) : K.clamp((cc - 95) / 60, 0.25, 0.92);
    var li = K.clamp(AT.cl2[i] * Math.cos(AT.mx[i] - sunL) * 2.6 + 0.62, 0.3, 1), ed = 0.62 + 0.38 * Math.min(1, AT.rim[i] * 1.9);
    d[q] = (tex[j * 3] * (1 - th) + 235 * th) * li * ed; d[q + 1] = (tex[j * 3 + 1] * (1 - th) + 240 * th) * li * ed; d[q + 2] = (tex[j * 3 + 2] * (1 - th) + 250 * th) * (0.18 + li * 0.82) * ed; d[q + 3] = 255;
  }
  o.putImageData(img, 0, 0); for (var s = 0; s < 120; s++) { c.fillStyle = 'rgba(255,255,255,' + (0.2 + K.hash2(s, 3) * 0.5) + ')'; c.fillRect(K.hash2(s, 1) * AT.w, K.hash2(s, 2) * AT.h, 1.5, 1.5); }
  var S = r * D / (D / 2 - 5); c.drawImage(off, AT.cx - S / 2, AT.cy - S / 2, S, S);
};
// the title page: the whole world turning, with nothing hidden yet
AT.title = function (W) {
  var cv = $('introGl'), g = null; try { g = AT.gpu(cv); } catch (e) { } if (!g) { cv.hidden = true; return; }
  AT.bake(W, 1, 1); var t0 = performance.now(), n = 0;
  var f = function () {
    if ($('intro').hidden) { g.end(); AT.spin = AT.tilt = 0; return; } requestAnimationFrame(f); if (document.hidden || n++ % 2) return;
    var w = cv.clientWidth, px = Math.min(1.5, window.devicePixelRatio || 1), t = (performance.now() - t0) / 1000; if (cv.width !== Math.round(w * px)) cv.width = cv.height = Math.round(w * px);
    AT.spin = W.spawn.x / K.GW * 6.28319 - 0.5 + t * 0.06; AT.tilt = 0.32; var l = AT.spin - 0.75, C = Math.cos(AT.spin), S = Math.sin(AT.spin), sun = [Math.sin(l) * 0.94, -0.34, Math.cos(l) * 0.94], zr = sun[0] * S + sun[2] * C, st = Math.sin(AT.tilt), ct = Math.cos(AT.tilt);
    g.draw(w / 2, w / 2, w * 0.4, t, px, sun, [sun[0] * C - sun[2] * S, sun[1] * ct + zr * st, -sun[1] * st + zr * ct]);
  }; f();
};
U.m_world = function () { AT.open(); };
