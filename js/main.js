(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)); document.documentElement.classList.add('js');

  // ----- header -----
  const top = $('.top'), btn = $('.menu-btn'), nav = $('#menu');
  const menu = o => { nav.classList.toggle('open', o); btn.setAttribute('aria-expanded', o); btn.textContent = o ? 'Close' : 'Menu'; };
  btn.addEventListener('click', () => menu(!nav.classList.contains('open'))); nav.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); btn.focus(); } });

  // ----- dots: every picture on this page is a set of [x, y, size, r, g, b] points that spring into place -----
  class Dots {
    constructor(canvas) {
      this.c = canvas; this.gl = canvas.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false}); this.n = 0; this.mx = this.my = -1e4; this.on = true; this.busy = 0;
      const gl = this.gl; if (!gl) return;
      const pr = gl.createProgram(), sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); };
      sh(gl.VERTEX_SHADER, 'attribute vec3 p; attribute vec3 k; uniform vec2 s; uniform float q; varying vec3 v; void main(){ v = k; gl_Position = vec4(p.x/s.x*2.-1., 1.-p.y/s.y*2., 0., 1.); gl_PointSize = p.z*q + 1.; }');
      sh(gl.FRAGMENT_SHADER, 'precision mediump float; varying vec3 v; void main(){ float a = 1. - smoothstep(.36, .5, length(gl_PointCoord - .5)); if (a < .01) discard; gl_FragColor = vec4(v * a, a); }');
      gl.linkProgram(pr); gl.useProgram(pr); this.u = {s: gl.getUniformLocation(pr, 's'), q: gl.getUniformLocation(pr, 'q')}; this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      for (const [n, o] of [['p', 0], ['k', 12]]) { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, o); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      new IntersectionObserver(es => { this.on = es[0].isIntersecting; this.wake(); }).observe(canvas);
      const box = canvas.parentElement;
      box.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = canvas.getBoundingClientRect(); this.mx = e.clientX - r.left; this.my = e.clientY - r.top; this.wake(); });
      box.addEventListener('pointerleave', () => { this.mx = this.my = -1e4; this.wake(); });
      this.frame = this.frame.bind(this);
    }
    size() { this.w = this.c.clientWidth; this.h = this.c.clientHeight; this.q = Math.min(devicePixelRatio || 1, 2); this.c.width = this.w * this.q; this.c.height = this.h * this.q; const gl = this.gl; gl.viewport(0, 0, this.c.width, this.c.height); gl.uniform2f(this.u.s, this.w, this.h); gl.uniform1f(this.u.q, this.q); }
    // pts: flat array, 6 numbers per dot. Extra dots shrink away, missing ones split off from existing dots.
    to(pts, how) {
      const m = pts.length / 6, n = Math.max(m, this.n), old = this.d, on = this.n;
      this.t = pts; this.m = m;
      if (n > on) { const d = new Float32Array(n * 6), v = new Float32Array(n * 2); if (old) { d.set(old); v.set(this.v); }
        for (let i = on; i < n; i++) { const o = i * 6, f = on ? (Math.random() * on | 0) * 6 : -1; if (f >= 0) for (let j = 0; j < 6; j++) d[o + j] = old[f + j]; else { const a = Math.random() * 6.283, r = Math.max(this.w, this.h) * (.2 + Math.random() * .6); d[o] = pts[o] + Math.cos(a) * r; d[o + 1] = pts[o + 1] + Math.sin(a) * r; d[o + 3] = 1; d[o + 4] = .76; d[o + 5] = .05; } d[o + 2] = on ? 0 : 2; }
        this.d = d; this.v = v; this.n = n; this.k = Float32Array.from({length: n}, () => .55 + Math.random() * .9); }
      if (how === 'now') { for (let i = 0; i < this.n * 6; i++) this.d[i] = i < pts.length ? pts[i] : 0; this.v.fill(0); this.draw(); return; }
      this.wake();
    }
    wake() { this.busy = performance.now() + 1500; if (!this.run && this.on && this.t && !reduced) { this.run = true; this.last = performance.now(); requestAnimationFrame(this.frame); } }
    frame(now) {
      if (!this.on || now > this.busy) { this.run = false; return; } requestAnimationFrame(this.frame);
      const dt = clamp((now - this.last) / 1000, .001, .033), {d, v, t, k, n, m, mx, my} = this, R = Math.min(120, this.w * .12), ease = 1 - Math.exp(-dt * 7); this.last = now; let move = 0;
      for (let i = 0; i < n; i++) {
        const o = i * 6, live = i < m, x = d[o], y = d[o + 1], tx = live ? t[o] : x, ty = live ? t[o + 1] : y, dx = x - mx, dy = y - my, L = Math.hypot(dx, dy), s = 46 * k[i];
        let ax = (tx - x) * s - v[i * 2] * 9.5, ay = (ty - y) * s - v[i * 2 + 1] * 9.5, hot = 0;
        if (L < R) { const f = 1 - L / R; hot = f; ax += dx / (L + .1) * f * 5200; ay += dy / (L + .1) * f * 5200; }
        v[i * 2] += ax * dt; v[i * 2 + 1] += ay * dt; d[o] += v[i * 2] * dt; d[o + 1] += v[i * 2 + 1] * dt;
        const far = clamp(Math.hypot(tx - x, ty - y) / 46, 0, 1), z = live ? t[o + 2] : 0; d[o + 2] += (z - d[o + 2]) * ease;
        // dots glow yellow while they are away from home
        for (let j = 0; j < 3; j++) { const c0 = live ? t[o + 3 + j] : 0; d[o + 3 + j] += (c0 + ([1, .76, .05][j] - c0) * far - d[o + 3 + j]) * ease; }
        if (Math.abs(v[i * 2]) + Math.abs(v[i * 2 + 1]) > 2) move++;
      }
      if (move > 3) this.busy = now + 500; this.draw();
    }
    draw() { const gl = this.gl; gl.bufferData(gl.ARRAY_BUFFER, this.d, gl.DYNAMIC_DRAW); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, this.n); }
  }

  // ----- turning things into dots -----
  const INK = [.94, .93, .91], SKY = [.62, .62, .62];
  const pad = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c.getContext('2d', {willReadFrequently: true}); };
  function words(lines, x, y, w, maxH) {                     // big type on a dot grid
    const probe = pad(10, 10); probe.canvas.style.fontStretch = 'condensed'; const f = s => `850 ${s}px Archivo`; const set = (c, s) => { c.font = f(s); if ('fontStretch' in c) c.fontStretch = 'extra-condensed'; };
    set(probe, 100); const widest = Math.max(...lines.map(l => probe.measureText(l).width)); let s = Math.min(100 * w / widest, maxH / lines.length / .8);
    const c = pad(w + 20, s * lines.length), out = []; set(c, s); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; lines.forEach((l, i) => c.fillText(l, 0, s * (.76 + i * .8)));
    const g = Math.max(4.2, s / 25), im = c.getImageData(0, 0, c.canvas.width, c.canvas.height), W = im.width;
    const cap = c.measureText('H').actualBoundingBoxAscent, rows = Math.round(cap / g);      // rows line up with the flat tops of the letters
    lines.forEach((_, l) => { const base = s * (.76 + l * .8); for (let r = 0; r < rows; r++) { const j = base - cap + (r + .5) * cap / rows; for (let i = g / 2; i < W; i += g) if (im.data[((j | 0) * W + (i | 0)) * 4 + 3] > 130) out.push(x + i, y + j, g * .74, ...INK); } });
    return {pts: out, h: s * (.8 * lines.length)};
  }

  // ----- hero name -----
  const hero = new Dots($('#heroDots'));
  function layoutHero(first) {
    hero.size(); const w = hero.w, h = hero.h, p = parseFloat(getComputedStyle($('.hero')).paddingLeft), small = w <= 820, foot = $('.role').getBoundingClientRect().top - $('.hero').getBoundingClientRect().top;
    let name;
    if (small) name = words(['SHAKIL', 'UR REHMAN'], p, 76, w - p * 2, h * .27);
    else name = words(['SHAKIL', 'UR REHMAN'], p, 84, w * .5, foot - 104);
    hero.to(name.pts, first && !reduced ? '' : 'now');
  }
  function start() {
    if (!hero.gl) { document.body.classList.add('no-dots'); return; }
    layoutHero(true); let t, W = innerWidth, H = innerHeight;
    addEventListener('resize', () => { if (innerWidth === W && Math.abs(innerHeight - H) < 120) return; W = innerWidth; H = innerHeight; clearTimeout(t); t = setTimeout(layoutHero, 150); });
  }
  Promise.race([Promise.all([document.fonts.load('850 60px Archivo'), document.fonts.ready]), new Promise(r => setTimeout(r, 2500))]).then(start, start);

  // ----- horizontal work: page scroll drives the track on wide screens, plain swiping elsewhere -----
  const work = $('.run'), track = $('#track'), cards = $$('.card'), bar = $('#bar'), nowEl = $('#now'), wide = matchMedia('(min-width: 821px) and (min-height: 560px) and (hover: hover)'); let travel = 0; const runTop = () => work.getBoundingClientRect().top + scrollY;
  function layoutWork() {
    const pin = wide.matches && !reduced; work.classList.toggle('pinned', pin); track.style.transform = ''; work.style.height = ''; travel = 0;
    if (pin) { travel = Math.max(0, track.scrollWidth - innerWidth); work.style.height = innerHeight + travel + 'px'; track.scrollLeft = 0; }
  }
  let shown = 0; const progress = p => { bar.style.transform = `scaleX(${.12 + p * .88})`; const n = 1 + Math.round(p * (cards.length - 1)); if (n !== shown) nowEl.textContent = shown = n; };
  track.addEventListener('scroll', () => { if (!travel) progress(clamp(track.scrollLeft / (track.scrollWidth - track.clientWidth || 1), 0, 1)); }, {passive: true});
  // keyboard focus on a card that is off screen moves the page to it
  cards.forEach(c => c.addEventListener('focusin', () => { if (travel && c.querySelector(':focus-visible')) scrollTo({top: runTop() + clamp(c.offsetLeft - 60, 0, travel), behavior: 'instant'}); }));
  layoutWork(); addEventListener('resize', layoutWork); document.fonts.ready.then(layoutWork);

  let lastY = scrollY;
  function scroll() {
    const y = scrollY, vh = innerHeight; top.classList.toggle('solid', y > vh * .7); if (Math.abs(y - lastY) > 6) { top.classList.toggle('hide', y > lastY && y > 200 && !nav.classList.contains('open')); lastY = y; }
    if (travel) { const p = clamp((y - runTop()) / travel, 0, 1); track.style.transform = `translate3d(${-p * travel}px,0,0)`; progress(p); }
  }
  let tick = false; addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; scroll(); }); } }, {passive: true}); scroll();

  // ----- smooth wheel: a mouse wheel moves in steps, so the page glides to where the wheel points instead of jumping -----
  if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let goal = 0, pos = 0, gliding = false, last = 0;
    const max = () => document.documentElement.scrollHeight - innerHeight;
    const glide = now => {
      if (!gliding) return; const dt = clamp((now - last) / 1000, .001, .05); last = now;
      if (Math.abs(scrollY - pos) > 3) { gliding = false; return; }                 // something else moved the page: let it
      pos += (goal - pos) * (1 - Math.exp(-dt * 8)); if (Math.abs(goal - pos) < .4) { pos = goal; gliding = false; }
      scrollTo({top: pos, behavior: 'instant'}); scroll(); if (gliding) requestAnimationFrame(glide);
    };
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault();
      if (!gliding) { goal = pos = scrollY; }
      goal = clamp(goal + e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), 0, max());
      if (!gliding) { gliding = true; last = performance.now(); requestAnimationFrame(glide); }
    }, {passive: false});
    for (const n of ['keydown', 'pointerdown', 'resize']) addEventListener(n, () => { gliding = false; });
  }
  // cards must not open and close under the cursor while the row is moving
  let still; addEventListener('scroll', () => { if (!travel) return; track.classList.add('moving'); clearTimeout(still); still = setTimeout(() => track.classList.remove('moving'), 130); }, {passive: true});

  // ----- round "Visit" cursor on the project cards -----
  const puck = $('#puck'); track.addEventListener('pointermove', e => { const over = e.pointerType !== 'touch' && !!e.target.closest('.card a'); puck.classList.toggle('on', over); puck.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; });
  track.addEventListener('pointerleave', () => puck.classList.remove('on')); addEventListener('scroll', () => { if (!track.matches(':hover')) puck.classList.remove('on'); }, {passive: true});

  // ----- about: photo > scan into a depth map > 3D relief > three panels > relit photo -----
  const about = $('#about');
  if (!reduced && window.PORTRAIT) { const im = new Image(); im.onload = () => scene(im); im.src = window.PORTRAIT; }
  function scene(im) {
    const cv = $('#scene'), gl = cv.getContext('webgl', {alpha: false, antialias: true}); if (!gl) return;
    const pr = gl.createProgram(), sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); };
    const F = 1500;                                          // camera distance in px
    sh(gl.VERTEX_SHADER, `attribute vec2 a; uniform sampler2D t; uniform mat3 rot; uniform vec3 pos; uniform vec2 view; uniform float size, lift, line; varying vec2 uv;
      void main(){ uv = a; float d = line > .5 ? 0. : texture2D(t, vec2(.5 + clamp(a.x, .002, .998) * .5, a.y)).r;
        vec3 p = rot * vec3((a - .5) * size, d * lift * size) + pos; float w = (${F}. - p.z) / ${F}.; vec2 c = (p.xy - view * .5) + view * .5 * w;
        gl_Position = vec4(c.x / view.x * 2. - w, w - c.y / view.y * 2., -p.z / 3000. * w, w); }`);
    sh(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 uv; uniform sampler2D t; uniform float scan, glow, grid, light, fade, line, bars, mixd; uniform vec3 lamp;
      float D(vec2 p){ return texture2D(t, vec2(.5 + clamp(p.x, .002, .998) * .5, p.y)).r; }
      void main(){ vec3 bg = vec3(.039, .039, .047);
        if (line > .5) { gl_FragColor = vec4(mix(bg, vec3(.62), fade), 1.); return; }
        float ph = texture2D(t, vec2(min(uv.x, .998) * .5, uv.y)).r, d = D(uv); vec3 c = vec3(ph) * vec3(1., .985, .96), dep = pow(d, 1.25) * vec3(1., .985, .95) * (.75 + .35 * uv.y);
        float s = max(step(uv.y, scan), mixd); c = mix(c, dep, s);
        float gx = 0., gy = 0.; for (int i = 1; i < 5; i++) { float e = float(i) * .007; gx += (D(uv - vec2(e, 0.)) - D(uv + vec2(e, 0.))) / float(i); gy += (D(uv - vec2(0., e)) - D(uv + vec2(0., e))) / float(i); }
        vec3 n = normalize(vec3(gx, gy, .17));
        vec3 l = lamp - vec3(uv, d * .5); float dist = length(l), lit = max(dot(n, l / dist), 0.) / (.6 + dist * dist * 1.9); c = mix(c, min(vec3(ph) * (.12 + 1.25 * lit), vec3(.96)) + vec3(1., .93, .8) * lit * d * .035, light);
        vec2 g = abs(fract(uv * 46.) - .5); float m = smoothstep(.40, .47, max(g.x, g.y)); c = mix(c, c * .72 + m * (.045 + ph * .55 + d * .1), grid);
        float b = 0.; b += step(abs(uv.y - .17 - uv.x * .02), .0035) * step(.12, uv.x) * step(uv.x, .8); b += step(abs(uv.y - .27), .0035) * step(.2, uv.x) * step(uv.x, .72); b += step(abs(uv.y - .55), .0035) * step(.1, uv.x) * step(uv.x, .85); c = mix(c, vec3(1., .76, .05), b * bars);
        float k = abs(uv.y - scan); c += vec3(1., .82, .35) * (exp(-k * 420.) * 1.1 + exp(-k * 46.) * .16) * glow;
        gl_FragColor = vec4(mix(bg, bg + c * (1. - bg), fade), 1.); }`);
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS) || !gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return; gl.useProgram(pr);
    const u = {}; for (const n of ['rot', 'pos', 'view', 'size', 'lift', 'scan', 'glow', 'grid', 'light', 'fade', 'line', 'bars', 'mixd', 'lamp']) u[n] = gl.getUniformLocation(pr, n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, im);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const N = 150, vert = []; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) vert.push(x / N, y / N);
    const L = .055, q = -.035, r = 1.035, corners = [[q, q, 1, 1], [r, q, -1, 1], [q, r, 1, -1], [r, r, -1, -1]]; for (const [x, y, i, k] of corners) vert.push(x, y, x + i * L, y, x, y, x, y + k * L);
    const idx = new Uint16Array(N * N * 6); for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = y * (N + 1) + x; idx.set([a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2], k); k += 6; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vert), gl.STATIC_DRAW); const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearColor(.039, .039, .047, 1);

    about.classList.add('live'); layoutWork();
    let w, h, was = 0, on = false, cx = 0, cy = 0, tx = 0, ty = 0, mx = .5, my = .35, seen = false, cur = -1;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u.view, w, h); }; new ResizeObserver(size).observe(cv); size();
    about.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); tx = (e.clientX - b.left) / w - .5; ty = (e.clientY - b.top) / h - .5; seen = e.pointerType !== 'touch'; });
    const S = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
    const beats = $$('[data-beat]'), stats = $('#stats'), ws = $$('#lead .w'), scanTag = $('#scanTag'), tags = $$('.step-tag'), lightTag = $('#lightTag');
    const mat = (rx, ry) => { const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx); return [a, b * d, -b * c, 0, c, d, b, -a * d, a * c]; };   // columns
    const project = (p, x, y) => { const m = p.m, X = (x - .5) * p.s, Y = (y - .5) * p.s, z = m[2] * X + m[5] * Y + p.z, k = F / (F - z); return [w / 2 + (m[0] * X + m[3] * Y + p.x - w / 2) * k, h / 2 + (m[1] * X + m[4] * Y + p.y - h / 2) * k]; };
    const put = (el, xy, o) => { el.style.opacity = o; el.style.transform = `translate(${xy[0]}px, ${xy[1]}px)`; };
    function panel(p) {
      gl.uniformMatrix3fv(u.rot, false, p.m); gl.uniform3f(u.pos, p.x, p.y, p.z); gl.uniform1f(u.size, p.s); gl.uniform1f(u.lift, p.lift); gl.uniform1f(u.scan, p.scan); gl.uniform1f(u.glow, p.glow); gl.uniform1f(u.grid, p.grid); gl.uniform1f(u.light, p.light); gl.uniform1f(u.fade, p.fade); gl.uniform1f(u.bars, p.bars); gl.uniform1f(u.mixd, p.mixd); gl.uniform1f(u.line, 0);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); if (p.frame > .01) { gl.uniform1f(u.line, 1); gl.uniform1f(u.fade, p.frame); gl.drawArrays(gl.LINES, (N + 1) ** 2, 16); }
    }
    function render(now) {
      if (!on) return; requestAnimationFrame(render); if (document.hidden) return;
      const box = about.getBoundingClientRect(), goal = clamp(-box.top / (box.height - h), 0, 1) * 9.4; dt = clamp((now - was) / 1000, .001, .05); was = now; cur = cur < 0 ? goal : cur + (goal - cur) * (1 - Math.exp(-dt * 14)); const t = cur, small = w <= 820;
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      const shrink = S(0, .9, t), scan = clamp((t - 1.3) / 1.7, 0, 1), relief = S(3.3, 4.1, t) * (1 - S(8, 8.7, t)), split = S(4, 4.8, t) * (1 - S(7.7, 8.4, t)), lamp = S(8.3, 8.8, t);
      const base = small ? Math.min(w * .62, h * .36) : Math.min(h * .47, w * .25), big = small ? Math.min(w * 1.05, h * .62) : h, mid = small ? h * .3 : h * (.58 - .06 * lamp);
      const X = mix(small ? w / 2 : w - big * .47, small ? w / 2 : w * (.5 + .045 * split), shrink), Y = mix(small ? h * .4 : h / 2, mid, shrink), s = mix(big, base, shrink) * (1 + lamp * (small ? .12 : .3)), sway = Math.sin(now * .0006) * .03;
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const ry = (cx * .3 + sway) * shrink, rx = -cy * .16 * shrink, sc = small ? .62 : .66, list = [];
      // middle panel is the depth map, front left the relief, back right the plain photo
      const spread = [{x: -1, z: .5, r: .42}, {x: .02, z: 0, r: .42}, {x: .94, z: -.55, r: .3}];
      if (seen) { mx += (clamp((cx * w + w / 2 - (X - s / 2)) / s, -.3, 1.3) - mx) * .12; my += (clamp((cy * h + h / 2 - (Y - s / 2)) / s, -.3, 1.3) - my) * .12; } else { mx = .5 + Math.cos(now * .0009) * .5; my = .36 + Math.sin(now * .0013) * .25; }
      gl.uniform3f(u.lamp, mx, my, .62);
      for (let i = 0; i < 3; i++) {
        if (i !== 1 && split < .004 && !(i === 0)) continue; if (i === 1 && split < .004) continue;
        const q = spread[i], one = i === 0, ps = s * mix(1, sc, split);
        list.push({m: mat(rx + .06 * split, ry + q.r * split + .34 * relief * (1 - split)), x: X + q.x * s * (small ? .4 : .46) * split, y: Y + (one ? .04 : 0) * s * split, z: q.z * s * split - (one ? 0 : 1 + i) * (1 - split), s: ps,
          lift: one ? relief * .34 : 0, scan: one ? (t < 1.3 ? -1 : t > 3.3 ? mix(1.02, -.02, S(3.3, 4, t)) : scan * 1.04 - .02) : -1, glow: one ? (t > 1.3 && t < 3.05 ? 1 : t >= 3.3 && t < 4 ? .8 : 0) : 0, mixd: i === 1 ? 1 : 0, bars: i === 1 ? split : 0,
          grid: one ? relief * (1 - S(7, 7.7, t)) : 0, light: one ? Math.max(lamp, 0) : 0, fade: one ? 1 : split, frame: one ? S(.7, 1, t) * (1 - lamp) : split});
      }
      list.sort((a, b) => a.z - b.z).forEach(panel); const front = list.find(p => p.lift || p.scan !== -1) || list[list.length - 1];
      const at = project(front, 1.06, clamp(scan, 0, 1)); put(scanTag, small ? [w / 2 + s * .5 - 104, Y - s * .5 - 40] : [at[0] + 8, at[1] - 9], S(1.25, 1.35, t) * (1 - S(3.05, 3.25, t))); scanTag.textContent = `Scan ${String(Math.round(scan * 100)).padStart(3, '0')}%`;
      const by = [...list].sort((a, b) => a.x - b.x); tags.forEach((el, i) => { const p = by[i] || front, a = project(p, 0, -.2), now = t > 4.8 && t < 7.7 ? (t < 5.75 ? 0 : t < 6.75 ? 1 : 2) : -1; put(el, [small ? 20 + i * (w - 40) / 3 : a[0], small ? Y - s * .52 : Y - s * .52], split * (now === i ? 1 : .55)); el.style.color = now === i ? 'var(--sun)' : ''; });
      put(lightTag, [X - 60, Y + s * .56], seen ? lamp : 0);
      beats.forEach((b, i) => { const a = i ? 3.75 + i : .75, z = i ? 4.72 + i : 3.35, o = S(a, a + .22, t) * (1 - S(z - .2, z, t)), y = (1 - S(a, a + .25, t)) * 46 - S(z - .25, z, t) * 60; b.style.opacity = o; b.style.visibility = o > .01 ? 'visible' : 'hidden'; b.style.transform = `translateY(${y}px)`; });
      const so = S(8.55, 8.85, t); stats.style.opacity = so; stats.style.visibility = so > .01 ? 'visible' : 'hidden';
      const lit = (t - 1.25) / 1.6; ws.forEach((el, i) => el.classList.toggle('on', lit > i / ws.length));
    }
    new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !on) { on = true; requestAnimationFrame(render); } on = v; }).observe(about);
    cv.addEventListener('webglcontextlost', () => about.classList.remove('live'));
  }

  // ----- site names: screenshot follows the cursor -----
  const peek = $('#peek'); let px = 0, py = 0;
  $$('#names a').forEach(a => { a.addEventListener('pointerenter', () => { peek.src = a.dataset.img; peek.classList.add('on'); }); a.addEventListener('pointerleave', () => peek.classList.remove('on')); });
  $('#names').addEventListener('pointermove', e => { px = clamp(e.clientX + 28, 0, innerWidth - peek.offsetWidth - 16); py = clamp(e.clientY + 24, 10, innerHeight - peek.offsetHeight - 10); peek.style.transform = `translate(${px}px, ${py}px)`; });

  // ----- reviews -----
  const qs = $$('#quotes figure'), pause = $('#pause'); let qi = 0, stopped = reduced, hold = false;
  const dash = $$('.dash'); dash[0].classList.add('on');
  const quote = i => { qs[qi].classList.remove('on'); dash[qi].classList.remove('on'); qi = (i + qs.length) % qs.length; qs[qi].classList.add('on'); dash[qi].classList.add('on'); };
  const setPause = p => { stopped = p; pause.setAttribute('aria-pressed', p); pause.textContent = p ? 'Play' : 'Pause'; }; setPause(stopped);
  pause.addEventListener('click', () => setPause(!stopped)); dash.forEach((d, i) => d.addEventListener('click', () => { quote(i); setPause(true); }));
  $('#quotes').addEventListener('pointerenter', () => { hold = true; }); $('#quotes').addEventListener('pointerleave', () => { hold = false; });
  setInterval(() => { if (!stopped && !hold && !document.hidden) quote(qi + 1); }, 6000);
})();
