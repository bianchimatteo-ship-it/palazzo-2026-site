// The flag that crosses the screen between the opening and the Home (a classic script, asked for by boot-guard.js with the lowest priority). The cloth is real: art/blender/bandiera.py simulated it and computed the light on its folds; here the shape
// and that light (src/art/bandiera.bin) become a picture at the size of the screen, with the three colours, the weave of the fabric and its seams. It enters from the right, covers everything, and going away it uncovers the Home that is already there.
//   window.__bootFlag.ready()            true when it can start at once
//   window.__bootFlag.failed()           true when it never will
//   window.__bootFlag.play(options)      { covered(): called once, when nothing of what is under can be seen; done(ok): called once at the end, in every case } → stop()
// Without WebGL, on a weak device or when the pictures come too slowly it says so and leaves: who called it goes on with a plain fade. Nothing of the game waits for it.
(function () {
  'use strict';
  var FILE = './src/art/bandiera.bin', LAST = 1420, WIDE = 1.62, data = null, gl = null, canvas = null, kit = null, failed = false, build = '';
  try { build = new URL(document.currentScript.src).searchParams.get('v') || ''; } catch (e) { /* no stamp */ }
  function read(buffer) {
    var v = new DataView(buffer); if (v.getUint32(0) !== 0x50464c31) throw new Error('bandiera.bin');
    var cols = v.getUint16(4, true), rows = v.getUint16(6, true), shots = v.getUint16(8, true), fps = v.getUint16(10, true), unit = v.getFloat32(12, true) / 1000, n = cols * rows, at = 16, now = new Float32Array(n * 3), shape = new Float32Array(shots * n * 3), i, f;
    for (i = 0; i < n * 3; i++, at += 2) now[i] = v.getInt16(at, true);
    shape.set(now); for (f = 1; f < shots; f++) { for (i = 0; i < n * 3; i++, at++) now[i] += v.getInt8(at); shape.set(now, f * n * 3); }
    return { cols: cols, rows: rows, shots: shots, fps: fps, n: n, unit: unit, shape: shape, light: new Uint8Array(buffer, at, shots * n) };
  }
  var VERTEX = 'attribute vec3 p;attribute vec3 q;attribute float a;attribute float b;attribute vec2 uv;attribute vec3 na;attribute vec3 nb;attribute float shade;uniform float mixing,travel,wide,aspect,ghost;varying vec2 w;varying float l;varying vec3 n;varying float sh;varying float depth;' +
    'void main(){vec3 c=mix(p,q,mixing);w=uv;l=mix(a,b,mixing);n=normalize(mix(na,nb,mixing));sh=shade;depth=c.y;' +
    // the cloth is 3 x 2 metres; its height is a little more than the screen, its length WIDE screens. The upper corner leads and the lower one follows, as when a flag is drawn away by a hand
    'float x=c.x/3.3*wide*2.0-1.0+travel*2.0+(uv.y*uv.y)*0.26;float y=c.z*1.34;float k=1.0+c.y*0.55;gl_Position=vec4(x*k+ghost*0.05,y*k-ghost*0.05,0.5+c.y*0.4,1.0);}';
  var PIXEL = '#extension GL_OES_standard_derivatives : enable\nprecision highp float;varying vec2 w;varying float l;varying vec3 n;varying float sh;varying float depth;uniform vec2 threads;uniform float ghost;' +
    'void main(){if(ghost>0.5){gl_FragColor=vec4(0.0,0.0,0.0,0.42*sh);return;}' +
    'float u=w.x*3.0,s=0.0035;vec3 green=vec3(0.008,0.245,0.085),white=vec3(0.760,0.742,0.690),red=vec3(0.520,0.012,0.022);vec3 c=mix(mix(green,white,smoothstep(1.0-s,1.0+s,u)),red,smoothstep(2.0-s,2.0+s,u));' +
    'float seam=min(abs(u-1.0),abs(u-2.0));float stitch=smoothstep(0.020,0.008,seam);' +
    'float edge=min(min(w.x*1.5,(1.0-w.x)*1.5),min(w.y,1.0-w.y));float hem=smoothstep(0.034,0.026,edge);' +
    // the weave: warp and weft one over the other, until they are too fine to be seen; then only the irregularity of the yarn
    'vec2 t=w*threads;vec2 f=fwidth(t);float fine=clamp(1.25-max(f.x,f.y)*2.6,0.0,1.0);vec2 g=abs(fract(t)-0.5)*2.0;float over=step(0.5,fract((floor(t.x)+floor(t.y))*0.5));float yarn=mix(1.0-g.x*g.x*0.75,1.0-g.y*g.y*0.75,over);' +
    'float slub=sin(w.y*611.0+sin(w.x*37.0)*3.0)*sin(w.y*173.0)*0.5+sin(w.x*797.0+sin(w.y*41.0)*3.0)*sin(w.x*211.0)*0.5;' +
    'float light=pow(l,1.85)*1.85;vec3 col=c*light;col*=mix(1.0,0.70+0.42*yarn,fine);col*=1.0+slub*0.045;col*=1.0-0.16*hem-0.14*stitch;' +
    'vec3 m=normalize(n);float facing=abs(m.y);float sheen=pow(clamp(dot(normalize(vec3(-0.55,-0.72,0.55)),m*sign(-m.y)),0.0,1.0),14.0);float rim=pow(1.0-facing,3.0);' +
    'col+=(c*0.55+0.05)*sheen*0.42*l;col+=c*rim*0.16*l;col+=c*c*0.10*smoothstep(0.0,0.5,l);' +
    'col=col*(1.0+col*0.12)/(1.0+col*0.42);gl_FragColor=vec4(pow(col,vec3(0.4545)),1.0);}';
  function shader(kind, text) { var s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; }
  function prepare() {
    canvas = document.createElement('canvas'); canvas.className = 'boot-flag'; canvas.setAttribute('aria-hidden', 'true');
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
    if (!gl || !gl.getExtension('OES_standard_derivatives')) throw new Error('webgl');
    var program = gl.createProgram(); gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, PIXEL)); gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('programma'); gl.useProgram(program);
    var d = data, n = d.n, c = d.cols, r = d.rows, f, i, x, y, all = new Float32Array(d.shots * n * 7), uv = new Float32Array(n * 2), index = [], S = d.shape;
    // everything is on the graphic card before the start: during the crossing only a few numbers change
    for (f = 0; f < d.shots; f++) for (y = 0; y < r; y++) for (x = 0; x < c; x++) {
      i = y * c + x; var o = (f * n + i) * 7, e = f * n * 3, L = e + (y * c + Math.max(0, x - 1)) * 3, R = e + (y * c + Math.min(c - 1, x + 1)) * 3, U = e + (Math.max(0, y - 1) * c + x) * 3, D = e + (Math.min(r - 1, y + 1) * c + x) * 3;
      var ax = S[R] - S[L], ay = S[R + 1] - S[L + 1], az = S[R + 2] - S[L + 2], bx = S[U] - S[D], by = S[U + 1] - S[D + 1], bz = S[U + 2] - S[D + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, k = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      all[o] = S[e + i * 3] * d.unit; all[o + 1] = S[e + i * 3 + 1] * d.unit; all[o + 2] = S[e + i * 3 + 2] * d.unit; all[o + 3] = d.light[f * n + i] / 235; all[o + 4] = nx / k; all[o + 5] = ny / k; all[o + 6] = nz / k;
    }
    for (y = 0; y < r; y++) for (x = 0; x < c; x++) { uv[(y * c + x) * 2] = x / (c - 1); uv[(y * c + x) * 2 + 1] = y / (r - 1); }
    for (y = 0; y < r - 1; y++) for (x = 0; x < c - 1; x++) { i = y * c + x; index.push(i, i + c, i + 1, i + 1, i + c, i + c + 1); }
    var place = {}; ['p', 'q', 'a', 'b', 'uv', 'na', 'nb', 'shade'].forEach(function (name) { place[name] = gl.getAttribLocation(program, name); }); var set = {}; ['mixing', 'travel', 'wide', 'aspect', 'threads', 'ghost'].forEach(function (name) { set[name] = gl.getUniformLocation(program, name); });
    kit = { place: place, set: set, count: index.length, shapes: gl.createBuffer(), uv: gl.createBuffer(), index: gl.createBuffer() };
    gl.bindBuffer(gl.ARRAY_BUFFER, kit.uv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); gl.enableVertexAttribArray(place.uv); gl.vertexAttribPointer(place.uv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, kit.index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, kit.shapes); gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW); ['p', 'q', 'a', 'b', 'na', 'nb'].forEach(function (name) { gl.enableVertexAttribArray(place[name]); });
    if (place.shade >= 0) { gl.disableVertexAttribArray(place.shade); gl.vertexAttrib1f(place.shade, 1); }
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
  }
  function draw(t) {   // t: 0 → 1, the crossing
    var d = data, P = kit.place, u = kit.set, at = t * (LAST / 1000) * d.fps, f = Math.min(d.shots - 2, Math.floor(at)), size = 28, base = f * d.n * size, next = base + d.n * size;
    gl.bindBuffer(gl.ARRAY_BUFFER, kit.shapes); gl.vertexAttribPointer(P.p, 3, gl.FLOAT, false, size, base); gl.vertexAttribPointer(P.a, 1, gl.FLOAT, false, size, base + 12); gl.vertexAttribPointer(P.na, 3, gl.FLOAT, false, size, base + 16); gl.vertexAttribPointer(P.q, 3, gl.FLOAT, false, size, next); gl.vertexAttribPointer(P.b, 1, gl.FLOAT, false, size, next + 12); gl.vertexAttribPointer(P.nb, 3, gl.FLOAT, false, size, next + 16);
    gl.uniform1f(u.mixing, Math.min(1, at - f)); gl.uniform1f(u.wide, WIDE); gl.uniform1f(u.travel, travel(t)); gl.uniform2f(u.threads, 620 * Math.min(1.6, Math.max(.5, canvas.width / canvas.height)), 560);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1f(u.ghost, 0); gl.drawElements(gl.TRIANGLES, kit.count, gl.UNSIGNED_SHORT, 0);
  }
  // it arrives quickly, slows while it covers the screen, and is drawn away
  function travel(t) { var s = t + .06 * Math.sin(t * Math.PI * 2) + .06 * Math.sin(t * Math.PI); return 1.04 + (-(WIDE + .06) - 1.04) * s; }
  function load() {
    var weak = (navigator.deviceMemory && navigator.deviceMemory < 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 3); if (weak) { failed = true; return; }
    fetch(FILE + (build ? '?v=' + build : ''), { priority: 'low' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (b) { data = read(b); prepare(); }).catch(function () { failed = true; data = kit = null; });
  }
  function play(options) {
    var start = 0, over = false, covered = false, times = [], last = 0, ratio = Math.min(window.devicePixelRatio || 1, 2);
    function end(ok) { if (over) return; over = true; if (!covered && ok) { covered = true; options.covered(); } canvas.remove(); try { var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } catch (e) { /* freed with the page */ } data = kit = null; failed = true; options.done(ok); }
    function step(now) {
      if (over) return; if (!start) start = now; var t = (now - start) / LAST; if (last) times.push(now - last); last = now;
      if (times.length === 6 && times.reduce(function (a, b) { return a + b; }, 0) / 6 > 55 && !covered) return end(false);   // too slow to be a movement
      if (t >= 1) return end(true); try { draw(t); } catch (e) { return end(false); } if (!covered && t >= .5) { covered = true; options.covered(); } requestAnimationFrame(step);
    }
    canvas.width = Math.round(innerWidth * ratio); canvas.height = Math.round(innerHeight * ratio); var most = Math.sqrt(2600000 / (canvas.width * canvas.height)); if (most < 1) { canvas.width = Math.round(canvas.width * most); canvas.height = Math.round(canvas.height * most); }
    canvas.addEventListener('webglcontextlost', function () { end(false); }); gl.viewport(0, 0, canvas.width, canvas.height); try { draw(0); } catch (e) { end(false); return end; } document.body.appendChild(canvas); requestAnimationFrame(step); return end;
  }
  window.__bootFlag = { ready: function () { return Boolean(kit) && !failed; }, failed: function () { return failed; }, play: play, _draw: function (t, w, h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); draw(t); return canvas; } };
  load();
})();
