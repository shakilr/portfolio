(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  // ----- mobile menu -----
  const btn = document.querySelector('.menu-btn'), nav = document.getElementById('menu');
  const setMenu = open => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu'; };
  btn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); } });

  // ----- fade in -----
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -40px'});
  document.querySelectorAll('.fade-in').forEach(el => io.observe(el));

  // ----- scroll effects -----
  const marquee = document.getElementById('marquee'), rows = [...marquee.querySelectorAll('.marquee-row')];
  rows.forEach(r => { r.innerHTML += r.innerHTML; });            // tile twice so the row never runs out
  const text = document.getElementById('aboutText'), chars = [...text.querySelectorAll('.char')];
  const cards = [...document.querySelectorAll('.project-card')];
  const stacked = matchMedia('(min-width: 900px) and (min-height: 640px)');
  function onScroll() {
    const vh = innerHeight, r = marquee.getBoundingClientRect();
    if (r.bottom > -200 && r.top < vh + 200) {
      const x = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))) * Math.min(700, innerWidth * .7);
      rows[0].style.transform = `translate3d(${x - 800}px,0,0)`;
      rows[1].style.transform = `translate3d(${-x - 100}px,0,0)`;
    }
    const t = text.getBoundingClientRect(), p = (vh * .85 - t.top) / (t.height + vh * .35);
    chars.forEach((c, i) => { c.style.opacity = Math.min(1, Math.max(.2, .2 + .8 * (p * 1.15 - i / chars.length) / .12)); });
    cards.forEach((c, i) => {
      const next = cards[i + 1];
      if (!next || !stacked.matches) { c.style.transform = ''; return; }
      const gap = next.getBoundingClientRect().top - c.getBoundingClientRect().top, k = Math.min(1, Math.max(0, 1 - gap / c.offsetHeight));
      c.style.transform = `scale(${1 - k * .035 * (cards.length - 1 - i)})`;
    });
  }
  if (!reduced) {
    let queued = false;
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } };
    addEventListener('scroll', queue, {passive: true}); addEventListener('resize', queue); onScroll();
  }

  // ----- project popup: every [data-project] button is followed by a <template class="project-details"> -----
  const dlg = document.getElementById('projectDialog'), items = [...document.querySelectorAll('[data-project]')];
  const slot = dlg.querySelector('.dialog-content');
  let current = 0;
  function show(i) {
    current = (i + items.length) % items.length;
    slot.replaceChildren(items[current].parentElement.querySelector('template.project-details').content.cloneNode(true));
    dlg.querySelector('.dialog-count').textContent = `${current + 1} / ${items.length}`;
    dlg.scrollTop = 0;
  }
  const popupReady = typeof dlg.showModal === 'function';
  items.forEach((b, i) => b.addEventListener('click', () => { if (!popupReady) return; show(i); dlg.showModal(); document.body.style.overflow = 'hidden'; }));
  dlg.addEventListener('close', () => { document.body.style.overflow = ''; items[current].focus({preventScroll: true}); });
  dlg.addEventListener('click', e => {
    if (e.target === dlg || e.target.closest('.dialog-close')) dlg.close();
    else if (e.target.closest('.dialog-prev')) show(current - 1);
    else if (e.target.closest('.dialog-next')) show(current + 1);
  });
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(current - 1); if (e.key === 'ArrowRight') show(current + 1); });

  // ----- living artwork: the illustration on an elastic sheet, with moving eyes, mouth, head, thumb and mug -----
  // All positions are pixels of the original illustration; the cut-out adds 60 px on the left and 25 px on top.
  const wrap = document.getElementById('portrait'), img = document.getElementById('portraitImg'), canvas = document.getElementById('portraitGl');
  if (!window.FIGURE || reduced) { canvas.remove(); return; }       // the still picture stays
  const W = 1150, H = 770, A = H / W, OX = 60, OY = 25, TAU = Math.PI * 2;
  const art = document.createElement('canvas'); art.width = W; art.height = H;
  const c = art.getContext('2d', {willReadFrequently: false});
  const pic = {};
  Promise.all(Object.keys(FIGURE).map(k => new Promise((ok, no) => { const i = new Image(); i.onload = () => { pic[k] = i; ok(); }; i.onerror = no; i.src = FIGURE[k]; }))).then(run, () => canvas.remove());

  function run() {
  // ---- which pixels are him ----
  const hm = document.createElement('canvas'); hm.width = 115; hm.height = 77; const hc = hm.getContext('2d'); hc.drawImage(pic.laugh, 0, 0, 115, 77); const hit = hc.getImageData(0, 0, 115, 77).data;
  const toArt = (u, v) => [u * W - OX, v * W - OY];
  const onMe = (u, v) => u >= 0 && v >= 0 && u < 1 && v < A && hit[((v * W / 10 | 0) * 115 + (u * W / 10 | 0)) * 4 + 3] > 90;

  // ---- drawing ----
  const TILT = .2356, C2 = Math.cos(2 * TILT), S2 = Math.sin(2 * TILT), K = .93;
  const flip = ([x, y]) => { x -= 522; y -= 234; return [660 + K * (-C2 * x - S2 * y), 269 + K * (-S2 * x + C2 * y)]; };   // left eye to right eye
  const same = p => p;
  const LID = [[474, 238], [482, 214], [497, 203], [520, 200], [538, 207], [551, 214], [558, 232], [556, 256], [545, 263], [520, 264], [490, 257], [478, 248]];
  const RID = [[622, 246], [645, 242], [672, 246], [688, 256], [698, 274], [697, 300], [686, 304], [660, 296], [636, 288], [618, 274], [619, 252]];
  const WHITE = [[490, 232], [503, 219], [516, 214], [530, 214.5], [541, 221], [548, 232], [552, 252.5], [538, 252.5], [522, 250.5], [508, 244.5], [494, 239.5]];
  const poly = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y)); p.closePath(); return p; };
  const EYES = [{m: same, area: poly(LID), white: poly(WHITE), c: [522, 235]}, {m: flip, area: poly(RID), white: poly(WHITE.map(flip)), c: flip([522, 235])}];
  const patch = (name, area) => { c.save(); c.clip(area); c.drawImage(pic[name], 455, 190); c.restore(); };
  const curve = (m, a, b, d) => { const [x0, y0] = m(a), [x1, y1] = m(b), [x2, y2] = m(d); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); };
  function star(x, y, s, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? s * .48 : s, a = r + i * TAU / 10 - TAU / 4; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
  function heart(x, y, s) { c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.7, y - s * .1, x - s * .9, y - s * 1.35, x, y - s * .45); c.bezierCurveTo(x + s * .9, y - s * 1.35, x + s * 1.7, y - s * .1, x, y + s); c.closePath(); }
  function eye(e, lid, gx, gy, p, now) {
    const [x, y] = e.c;
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#0a0506';
    if (p.mark) {
      patch('skin', e.area); const b = 1 + Math.sin(now * .009) * .08; c.lineWidth = 4;
      if (p.mark === 'heart') { heart(x, y, 21 * b); c.fillStyle = '#e3171b'; c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x - 10, y - 9, 5, 3, -.6, 0, TAU); c.fill(); }
      else if (p.mark === 'star') { star(x, y, 27 * b, Math.sin(now * .004) * .25); c.fillStyle = '#ffc20e'; c.stroke(); c.fill(); }
      else { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 25, 0, TAU); c.fill(); c.stroke(); c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 56; i++) { const a = i * .28 + now * .008, r = i * .37; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke(); }
      return;
    }
    if (lid < .28) {
      if (p.happy) patch('closed', e.area);
      else { patch('skin', e.area); c.lineWidth = 6.5; curve(e.m, [484, 240], [518, 266], [553, 252]); c.stroke(); c.lineWidth = 3; curve(e.m, [486, 243], [482, 247], [478, 247]); c.stroke(); }
      return;
    }
    c.save(); c.clip(e.white);
    const s = p.pupil, ix = x + gx * 14, iy = y + 1 + gy * 9, g = c.createRadialGradient(ix, iy + 5, 2, ix, iy, 17);
    g.addColorStop(0, '#8a4a14'); g.addColorStop(1, '#3a1606'); c.fillStyle = g; c.beginPath(); c.arc(ix, iy, 16.5, 0, TAU); c.fill(); c.lineWidth = 3; c.stroke();
    c.fillStyle = '#080304'; c.beginPath(); c.arc(ix, iy, 9 * s, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ix - 5, iy - 6, 4.6, 0, TAU); c.fill(); c.fillStyle = '#ffe2b0'; c.beginPath(); c.arc(ix + 7, iy - 1, 2, 0, TAU); c.fill();
    c.restore();
    if (lid < .86) {                                        // half shut: skin comes down with a lash line
      const y1 = 262 - (lid - .28) / .58 * 58;
      c.save(); const top = new Path2D(), a = e.m([476, 238]), b = e.m([516, y1]), d = e.m([558, 252]), u = e.m([562, 196]), w = e.m([470, 196]);
      top.moveTo(...a); top.quadraticCurveTo(...b, ...d); top.lineTo(...u); top.lineTo(...w); top.closePath(); c.clip(top); patch('skin', e.area); c.restore();
      c.lineWidth = 6.5; curve(e.m, [482, 238], [516, y1], [555, 252]); c.stroke();
    }
  }
  const INK = '#12060a', RED = '#5a0a0e', TONGUE = '#f2686a', LIP = '#e57f5c', LIP2 = '#d96f4c';
  // Lower face, built from separate parts of the artwork: bare skin, moustache, lips, chin tuft. The jaw (gape) moves them together:
  // 0 = lips closed, 1 = the full laugh. Heights below are measured along the tilted face axis from FX, FY.
  const FX = 557, FY = 378, JAW = 30, RAMP = 92, GAPE = {laugh: 1, yawn: 1.2, o: .72, grin: .42, grit: .4, tongue: .4};
  const mix = (a, b, k) => a + (b - a) * k;
  const LAUGH = poly([[490, 336], [500, 332], [530, 336], [560, 340], [600, 351], [625, 363], [627, 372], [613, 397], [591, 421], [566, 435], [545, 439], [519, 431], [504, 411], [495, 376]]);
  const lens = (w, y0, ctl0, ctl1, y1 = y0) => { c.beginPath(); c.moveTo(-w, y0); c.quadraticCurveTo(0, ctl0, w, y1); c.quadraticCurveTo(0, ctl1, -w, y0); c.closePath(); };
  // t = under the moustache, b = above the chin tuft
  function closedLips(t, b, w, curl, skew = 0) {
    const m = mix(t, b, .4), e = m - curl * 15;
    c.fillStyle = LIP; c.beginPath(); c.moveTo(-w * .8, e + 3); c.quadraticCurveTo(0, b + 9, w * .8, e + 3 - skew); c.quadraticCurveTo(0, m + curl * 13, -w * .8, e + 3); c.fill();
    c.fillStyle = LIP2; c.beginPath(); c.moveTo(-w * .86, e); c.quadraticCurveTo(-w * .3, t - 1, 0, t + 4); c.quadraticCurveTo(w * .3, t - 1, w * .86, e - skew); c.quadraticCurveTo(0, m + curl * 13, -w * .86, e); c.fill();
    c.fillStyle = 'rgba(255,214,188,.75)'; c.beginPath(); c.ellipse(-6, b - 2, w * .26, 2.6, .05, 0, TAU); c.fill();
    c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.moveTo(-w, e - 1); c.quadraticCurveTo(0, m + curl * 13, w, e - 1 - skew); c.stroke();
    c.lineWidth = 3.4; c.beginPath(); c.moveTo(-w - 5, e - 7); c.quadraticCurveTo(-w - 4, e, -w + 3, e + 5); c.moveTo(w + 5, e - 7 - skew); c.quadraticCurveTo(w + 4, e - skew, w - 3, e + 5 - skew); c.stroke();
    c.strokeStyle = 'rgba(150,62,30,.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-w * .36, b + 6); c.quadraticCurveTo(0, b + 11, w * .36, b + 6); c.stroke();
  }
  function inside(shape, tongueY, teeth) {                  // dark mouth, tongue and upper teeth
    c.fillStyle = RED; c.fill(shape); c.save(); c.clip(shape);
    c.fillStyle = TONGUE; c.beginPath(); c.ellipse(0, tongueY, 34, 24, 0, 0, TAU); c.fill(); c.strokeStyle = '#c63f45'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, tongueY - 22); c.lineTo(0, tongueY); c.stroke();
    if (teeth) { c.fillStyle = '#fff'; c.fill(teeth); } c.restore(); c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke(shape);
  }
  const MOUTH = {
    smile: (t, b) => closedLips(t, b, 60, 1.45), smug: (t, b) => closedLips(t, b, 50, .55, 13), flat: (t, b) => closedLips(t, b, 44, .02), sad: (t, b) => closedLips(t, b + 2, 42, -.85),
    kiss(t, b) { const y = (t + b) / 2 + 2; c.fillStyle = LIP; c.strokeStyle = INK; c.lineWidth = 3.6; c.beginPath(); c.moveTo(0, t + 3); c.bezierCurveTo(10, t - 5, 24, t + 5, 21, y); c.bezierCurveTo(20, b + 8, -20, b + 8, -21, y); c.bezierCurveTo(-24, t + 5, -10, t - 5, 0, t + 3); c.fill(); c.stroke(); c.fillStyle = RED; c.beginPath(); c.ellipse(0, y, 7.5, 5, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,214,188,.75)'; c.beginPath(); c.ellipse(-7, y + 10, 6, 2.4, 0, 0, TAU); c.fill(); },
    o(t, b, w = 27) { const y = (t + b) / 2, h = Math.max(4, (b - t) / 2); c.fillStyle = LIP; c.beginPath(); c.ellipse(0, y, w + 8, h + 2, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(150,62,30,.8)'; c.lineWidth = 2.6; c.stroke(); const s = new Path2D(); s.ellipse(0, y, w, Math.max(2, h - 7), 0, 0, TAU); inside(s, b + 2); c.fillStyle = 'rgba(255,214,188,.8)'; c.beginPath(); c.ellipse(-8, b - 4, 9, 2.4, .05, 0, TAU); c.fill(); },
    yawn: (t, b) => MOUTH.o(t, b, 40),
    grin(t, b) {
      const w = 62, e = t - 6; c.fillStyle = LIP; lens(w * .84, e + 14, b + 17, t + 8); c.fill();
      const s = new Path2D(`M${-w} ${e}Q0 ${t + 12} ${w} ${e}C${w * .72} ${b + 1} ${-w * .72} ${b + 1} ${-w} ${e}Z`); c.fillStyle = '#fff'; c.fill(s); c.save(); c.clip(s);
      c.strokeStyle = 'rgba(70,30,30,.34)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-w, mix(t, b, .3)); c.quadraticCurveTo(0, mix(t, b, .92), w, mix(t, b, .3)); for (let x = -42; x < 50; x += 14) { c.moveTo(x, t - 8); c.lineTo(x * .95, b); } c.stroke(); c.restore();
      c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke(s); c.lineWidth = 3.4; c.beginPath(); c.moveTo(-w - 6, e - 6); c.quadraticCurveTo(-w - 5, e + 3, -w + 2, e + 8); c.moveTo(w + 6, e - 6); c.quadraticCurveTo(w + 5, e + 3, w - 2, e + 8); c.stroke();
    },
    grit(t, b) {
      const w = 46, s = new Path2D(`M${-w} ${t + 10}Q${-w + 4} ${t} ${-w + 14} ${t + 1}Q0 ${t + 5} ${w - 14} ${t + 1}Q${w - 4} ${t} ${w} ${t + 10}Q${w + 1} ${b - 3} ${w - 12} ${b - 2}Q0 ${b - 6} ${-w + 12} ${b - 2}Q${-w - 1} ${b - 3} ${-w} ${t + 10}Z`);
      c.strokeStyle = LIP; c.lineWidth = 12; c.stroke(s); c.fillStyle = '#fff'; c.fill(s); c.save(); c.clip(s); c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-w, (t + b) / 2); c.lineTo(w, (t + b) / 2); for (let x = -36; x < 46; x += 14.4) { c.moveTo(x, t); c.lineTo(x, b); } c.stroke(); c.restore(); c.strokeStyle = INK; c.lineWidth = 4.4; c.stroke(s);
    },
    tongue(t, b) {
      const w = 54, e = t - 4, s = new Path2D(`M${-w} ${e}Q0 ${t + 12} ${w} ${e}C${w * .7} ${b - 2} ${-w * .7} ${b - 2} ${-w} ${e}Z`); c.fillStyle = LIP; lens(w * .8, e + 12, b + 14, t + 8); c.fill(); inside(s, b, new Path2D(`M${-w} ${e - 8}H${w}V${e + 2}Q0 ${t + 21} ${-w} ${e + 2}Z`));
      c.fillStyle = TONGUE; c.beginPath(); c.moveTo(-19, mix(t, b, .55)); c.lineTo(-20, b + 16); c.quadraticCurveTo(-18, b + 36, 0, b + 36); c.quadraticCurveTo(18, b + 36, 20, b + 16); c.lineTo(19, mix(t, b, .55)); c.fill(); c.lineWidth = 4.4; c.stroke(); c.strokeStyle = '#c63f45'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, mix(t, b, .7)); c.lineTo(0, b + 17); c.stroke();
    }
  };
  const curl = {smile: 1.9, smug: 1.3, grin: 1.8, tongue: 1.5, laugh: .9, flat: .2, kiss: -.2, o: -.5, yawn: -.7, sad: -1, grit: .1};
  function lowerFace(p) {
    const g = p.gape, q = 1 - JAW / RAMP * (1 - g), full = p.mouth === 'laugh' && g > .985;
    if (full) return;                                       // the artwork as it is
    const pre = y => y < 59 ? -33 + (y + 33) / q : y + JAW * (1 - g);        // undo what the mesh will do
    const drop = (1 - Math.min(1, g)) * 15, top = -31 + drop, soul = mix(12, 52, g), bottom = soul - 5;
    c.drawImage(pic.mouth, 466, 292);
    c.save(); c.translate(FX, FY); c.rotate(TILT); c.lineCap = c.lineJoin = 'round';
    // chin tuft, always right under the lower lip
    c.save(); c.translate(-10, pre(soul)); c.scale(1.04, 1 / q); c.rotate(-TILT); c.drawImage(pic.soul, 490 - 541, 414 - 430); c.restore();
    c.save(); c.translate(0, pre(top)); c.scale(1, 1 / q);
    if (p.mouth === 'laugh') { const h = (bottom - top) / 88; c.translate(0, 0); c.scale(mix(.86, 1, g), Math.max(.05, h)); c.translate(0, 34); c.rotate(-TILT); c.translate(-FX, -FY); c.clip(LAUGH); c.drawImage(pic.laugh, -OX, -OY); }
    else MOUTH[p.mouth](0, bottom - top);
    c.restore();
    // moustache rides on the upper lip and lifts at the ends with a smile
    const k = p.lift;
    c.save(); c.translate(6, pre(-46 + drop)); c.scale(mix(.96, 1, Math.min(1, g)), (1 / q) * mix(.94, 1, g)); c.rotate(-TILT);
    for (const s of [-1, 1]) {                              // two halves, each turning around the middle
      c.save(); c.rotate(TILT); c.beginPath(); c.rect(s < 0 ? -140 : -.6, -90, s < 0 ? 140.6 : 140, 190); c.clip(); c.rotate(-s * (k - .9) * .13); c.rotate(-TILT); c.drawImage(pic.tache, 470 - 574, 296 - 334); c.restore();
    }
    c.restore(); c.restore();
  }
  // eyebrows: 1 = the frown of the artwork, 0 = relaxed, below 0 = worried
  function brows(p) {
    const inner = lim((p.frown - .8) / .2, 0, 1); if (inner) { c.globalAlpha = inner; c.drawImage(pic.browIn, 540, 205); c.globalAlpha = 1; }
    for (const [n, x, y, cx, cy, a] of [['browL', 470, 150, 528, 188, -.27], ['browR', 604, 196, 660, 224, .2]]) {
      const f = 1 - p.frown; c.save(); c.translate(cx, cy - p.brow * 13 - f * (n === 'browR' ? 5 : 1)); c.rotate(a * f); c.drawImage(pic[n], x - cx, y - cy); c.restore();
    }
  }

  function paintArt(p, x) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.drawImage(pic.laugh, 0, 0); c.translate(OX, OY);
    lowerFace(p); brows(p);
    if (p.blush > .05) for (const [bx, by] of [[480, 290], [672, 335]]) { const g = c.createRadialGradient(bx, by, 0, bx, by, 34); g.addColorStop(0, `rgba(240,60,50,${.55 * p.blush})`); g.addColorStop(1, 'rgba(240,60,50,0)'); c.fillStyle = g; c.fillRect(bx - 34, by - 34, 68, 68); }
    eye(EYES[0], p.lidL, p.gx + p.near + p.cross, p.gy, p, x.now); eye(EYES[1], p.lidR, p.gx - p.near - p.cross, p.gy, p, x.now);
    c.lineCap = c.lineJoin = 'round';
    if (p.tear > .1) for (const [tx, ty, k] of [[492, 262, 0], [690, 306, .5]]) { const t = (x.now * .001 + k) % 1; c.globalAlpha = 1 - t * .7; c.fillStyle = '#7fd0ff'; c.strokeStyle = '#0b1f4b'; c.lineWidth = 3; const y = ty + t * 110; c.beginPath(); c.moveTo(tx, y - 16); c.bezierCurveTo(tx + 14, y + 4, tx + 9, y + 14, tx, y + 14); c.bezierCurveTo(tx - 9, y + 14, tx - 14, y + 4, tx, y - 16); c.fill(); c.stroke(); c.globalAlpha = 1; }
    if (x.gum) { const r = 8 + x.gum * 66, gy = 385 + r * .3; const g = c.createRadialGradient(552 - r * .3, gy - r * .35, 0, 552, gy, r * 1.2); g.addColorStop(0, '#ffc0df'); g.addColorStop(1, '#f0559f'); c.fillStyle = g; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(552, gy, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(552 - r * .4, gy - r * .45, r * .2, r * .11, -.7, 0, TAU); c.fill(); }
    if (x.pop) { c.fillStyle = '#f56bac'; c.strokeStyle = INK; c.lineWidth = 4; star(553, 392, 62, .3); c.stroke(); c.fill(); }
    c.fillStyle = '#0b1f4b'; c.strokeStyle = '#fff6d0'; c.lineWidth = 9;
    const say = (s, size, px, py, a) => { c.globalAlpha = a; c.font = `900 ${size}px Kanit, sans-serif`; c.strokeText(s, px, py); c.fillText(s, px, py); c.globalAlpha = 1; };
    if (x.zzz) for (let i = 0; i < 3; i++) { const t = (x.now * .00035 + i / 3) % 1; say('Z', 34 + t * 50, 800 + t * 110, 250 - t * 190, Math.sin(t * Math.PI)); }
    if (x.notes) for (let i = 0; i < 2; i++) { const t = (x.now * .0006 + i / 2) % 1; say(i ? '\u266B' : '\u266A', 70, 790 + t * 110 + Math.sin(t * 10) * 14, 350 - t * 250, Math.sin(t * Math.PI)); }
    if (x.fly) { const [fx, fy] = x.fly, w = Math.sin(x.now * .09) * .35; c.save(); c.translate(fx, fy); c.strokeStyle = INK; c.lineWidth = 2; for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(-.5 + w); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(16, -4, 16, 8, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); } c.fillStyle = INK; c.beginPath(); c.ellipse(0, 4, 8, 12, 0, 0, TAU); c.arc(0, -9, 6, 0, TAU); c.fill(); c.restore(); }
  }

  // ---- faces and scenes: only what differs from the resting face ----
  const REST = {gx: 0, gy: 0, lidL: 1, lidR: 1, pupil: 1, cross: 0, near: 0, gape: 1, tilt: 0, nod: 0, thumb: 0, mug: 0, blush: 0, frown: .12, brow: 0, lift: 1, mouth: 'smile', happy: false, mark: null, tear: 0};
  const FACE = {
rest: {}, smile: {}, wink: {lidR: 0, happy: true, tilt: .03, mouth: 'laugh', frown: 1}, laugh: {mouth: 'laugh', lidL: 0, lidR: 0, happy: true, nod: -.6, blush: .7, brow: .5, frown: 0}, open: {mouth: 'laugh', brow: .5},
    grin: {mouth: 'grin', brow: .3}, smug: {mouth: 'smug', lidL: .62, lidR: .62, tilt: -.03, frown: .7}, deadpan: {mouth: 'flat', lidL: .55, lidR: .55, frown: .3}, shock: {mouth: 'o', pupil: .6, nod: -1, brow: 1.1, frown: -.15}, scared: {mouth: 'grit', pupil: .45, nod: -.6, brow: .9, frown: -.6}, ouch: {mouth: 'grit', lidL: 0, lidR: 0, happy: true, frown: 1},
    angry: {mouth: 'grit', lidL: .7, lidR: .7, blush: 1, nod: .5, frown: 1.35, brow: -.2}, cry: {mouth: 'sad', tear: 1, lidL: .75, lidR: .75, nod: .6, frown: -.8, brow: .3}, kiss: {mouth: 'kiss', lidR: 0, happy: true, blush: .8, tilt: .05}, tongue: {mouth: 'tongue', lidL: 0, happy: true, tilt: -.05, brow: .4}, cross: {cross: .95, gy: .8, brow: .4, frown: -.1},
    hearts: {mark: 'heart', blush: .8, nod: -.5, mouth: 'laugh', brow: .5}, stars: {mark: 'star', nod: -.5, mouth: 'laugh', brow: .7}, dizzy: {mark: 'spiral', mouth: 'o', frown: -.4}, drowsy: {mouth: 'flat', lidL: .45, lidR: .45, nod: .5}, sleep: {lidL: 0, lidR: 0, nod: 1.6, tilt: .06, frown: 0}, yawn: {mouth: 'yawn', lidL: 0, lidR: 0, nod: -1.2, brow: .9, frown: -.2},
    whistle: {mouth: 'kiss', brow: .5}, gum: {mouth: 'flat', brow: .3}, sneeze1: {mouth: 'yawn', lidL: .4, lidR: .4, nod: -1.8, brow: 1, frown: -.4}, sneeze2: {mouth: 'grit', lidL: 0, lidR: 0, happy: true, nod: 2.4, frown: 1}, up: {thumb: 1, lidR: 0, happy: true, mouth: 'laugh', frown: 1}, down: {thumb: -.4, mouth: 'laugh', frown: 1}, cheers: {mug: 1, tilt: .04, lidL: 0, lidR: 0, happy: true, mouth: 'laugh', brow: .4}, toMug: {mug: .2, gx: 1, gy: .9}
  };
  const look = (gx, gy, more) => Object.assign({gx, gy}, more);
  const spin = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [look(-Math.cos(i * Math.PI / 8), -Math.sin(i * Math.PI / 8), {mouth: 'flat'}), i === 0 ? 260 : 75]);
  const SCENES = {
    thumbs: [['up', 260], ['down', 200], ['up', 260], ['down', 200], ['up', 700], ['rest', 300]], cheers: [['toMug', 700], ['cheers', 420], ['toMug', 260], ['cheers', 800], ['rest', 300]],
    shifty: [[look(-1, .1, {mouth: 'smug'}), 520], [look(1, .1, {mouth: 'smug'}), 620], [look(-1, .1, {mouth: 'smug'}), 420], ['grin', 700]], roll: [...spin, ['deadpan', 800]],
    whistle: [['whistle', 2600, {notes: 1}], ['smug', 600]], gum: [['gum', 1800, {gum: 1}], ['shock', 260, {pop: 1, jolt: [553, 390, 0, -.5, .14]}], ['deadpan', 900], ['laugh', 900]],
    doze: [['yawn', 1200], ['drowsy', 800], ['sleep', 4400, {zzz: 1}], ['shock', 700, {jolt: [570, 250, 0, -.5, .2]}], ['grin', 600]], sneeze: [['sneeze1', 900], ['sneeze2', 320, {jolt: [560, 330, 0, .9, .2]}], ['dizzy', 800], ['grin', 600]],
    wow: [['stars', 1300], ['grin', 600]], happy: [['grin', 500], ['laugh', 1700], ['grin', 500]], fly: [['smile', 3400, {fly: 1}], ['cross', 1100, {fly: 2}], ['whistle', 420, {fly: 2}], ['laugh', 900, {fly: 3}]]
  };
  const ORDER = ['thumbs', 'happy', 'fly', 'cheers', 'gum', 'shifty', 'happy', 'doze', 'whistle', 'roll', 'sneeze', 'wow'];
  const HOVER = {thumb: 'up', mug: 'cheers', mouth: 'open'}, TAP = {hair: 'grin', brow: 'angry', eyeL: 'ouch', eyeR: 'ouch', mouth: 'tongue', cheek: 'laugh', body: 'laugh', thumb: '*thumbs', mug: '*cheers', nose: '*sneeze'};
  const NOSE = [573, 292];
  function zoneAt(u, v) {
    const [x, y] = toArt(u, v), d = (a, b) => Math.hypot(x - a, y - b);
    if (x < 400 && y > 240 && y < 620) return 'thumb'; if (x > 745 && y > 425 && y < 690) return 'mug';
    if (d(522, 235) < 40) return 'eyeL'; if (d(660, 270) < 40) return 'eyeR'; if (d(...NOSE) < 38) return 'nose'; if (d(556, 378) < 62) return 'mouth';
    if (y > 510) return 'body'; if (y < 130 || x > 715 && y < 240) return 'hair'; return y - (x - 520) * .24 < 205 ? 'brow' : 'cheek';
  }

  // ---- state ----
  const pose = Object.assign({}, REST, {gape: 0}), now0 = performance.now();
  let mood = null, moodUntil = 0, scene = null, sceneI = 0, sceneT = 0, line = [...ORDER], idleAt = now0 + 1800, pu = .5, pv = .25, active = false, zone = null, zoneT = 0, brush = null, pulls = [], blinkAt = now0 + 1400, scrollUntil = 0, gum = 0;
  let jawV = 0;
  let jolt = () => {}, rub = () => {}, grab = () => {};
  const setMood = (f, ms) => { mood = f; moodUntil = performance.now() + ms; };
  const enter = () => { sceneT = performance.now(); const x = scene[sceneI][2]; if (x && x.jolt) jolt(...x.jolt); };
  const startScene = n => { scene = SCENES[n]; sceneI = 0; mood = null; enter(); };
  const rest = () => { scene = null; idleAt = performance.now() + 4500 + Math.random() * 4500; };

  function update(now, dt) {
    if (scene) { if (now - sceneT > scene[sceneI][1]) { if (++sceneI >= scene.length) rest(); else enter(); } }
    else if (!brush && !mood && now > idleAt) { if (!line.length) line = [...ORDER]; startScene(line.shift()); }
    if (mood && now > moodUntil) { mood = null; idleAt = now + 5000; }
    let face = 'rest', extra = {};
    if (brush) { const L = Math.hypot(brush.px, brush.py); face = L > .09 ? 'scared' : L > .035 ? 'ouch' : 'shock'; }
    else if (mood) face = mood;
    else if (scene) { face = scene[sceneI][0]; extra = scene[sceneI][2] || {}; }
    else if (zone && now - zoneT > 220 && HOVER[zone]) face = HOVER[zone];
    const f = typeof face === 'string' ? FACE[face] : face, x = {now};

    let gx = 0, gy = 0, near = 0;                            // where the eyes point
    const aim = (ax, ay, reach) => { const L = Math.hypot(ax, ay), m = Math.min(1, L / reach); if (L) { gx = ax / L * m; gy = ay / L * m; } };
    if (extra.fly) {
      const k = Math.min(1, (now - sceneT) / scene[sceneI][1]), z = 1 - k ** 3;
      x.fly = extra.fly === 1 ? [NOSE[0] + Math.cos(k * 11) * 330 * z, NOSE[1] - 10 + Math.sin(k * 15) * 200 * z] : extra.fly === 2 ? [NOSE[0], NOSE[1] - 8] : [NOSE[0] + k * 560, NOSE[1] - k * 420];
      aim(x.fly[0] - 590, x.fly[1] - 250, 170);
    } else if (now < scrollUntil) gy = 1;
    else if (active) {
      const [ax, ay] = toArt(pu, pv), dx = ax - 590, dy = ay - 252, L = Math.hypot(dx, dy);
      // the closer the cursor, the more precisely the eyes sit on it, turning inward when it is between them
      gx = dx / Math.hypot(L, 95); gy = dy / Math.hypot(L, 95);
      near = Math.max(0, 1 - Math.abs(dx) / 90) * Math.max(0, 1 - Math.abs(dy) / 150) * .55;
    }
    const to = Object.assign({}, REST, {gx, gy, near}, f);
    to.lift = curl[to.mouth];
    if (now > blinkAt) { if (now > blinkAt + 150) blinkAt = now + 1800 + Math.random() * 3400; else if (!to.mark && to.lidL > .3 && to.lidR > .3) to.lidL = to.lidR = 0; }
    const slow = 1 - Math.exp(-dt * 14), quick = 1 - Math.exp(-dt * 36);
    for (const k in to) if (typeof to[k] === 'number' && k !== 'gape') pose[k] += (to[k] - pose[k]) * (k.startsWith('lid') ? quick : slow);
    // the jaw is a spring: it shuts first, the mouth changes while the lips meet, then it opens to the new size
    let want = GAPE[to.mouth] || 0;
    if (to.mouth !== pose.mouth) { if (pose.gape < .14 || (GAPE[pose.mouth] || 0) < .14) { pose.mouth = to.mouth; } else want = 0; }
    else if (to.mouth === 'laugh') want += Math.sin(now * (face === 'laugh' ? .028 : .0052)) * (face === 'laugh' ? .13 : .035);
    for (let i = 0; i < 4; i++) { jawV += ((want - pose.gape) * 480 - jawV * 31) * dt / 4; pose.gape += jawV * dt / 4; }
    pose.gape = lim(pose.gape, 0, 1.35);
    pose.mark = to.mark; pose.happy = to.happy;
    gum = extra.gum ? gum + (1 - gum) * (1 - Math.exp(-dt * 1.4)) : 0;
    x.gum = gum; x.zzz = extra.zzz; x.notes = extra.notes; x.pop = extra.pop;
    paintArt(pose, x);
  }

  // ---- input ----
  const uvOf = e => { const r = wrap.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]; };
  let lx = 0, ly = 0; const lim = (x, a, b) => Math.min(b, Math.max(a, x));
  addEventListener('pointermove', e => {
    const [u, v] = uvOf(e), over = e.target.closest && e.target.closest('#portrait') && onMe(u, v), dx = lim(e.clientX - lx, -60, 60), dy = lim(e.clientY - ly, -60, 60); lx = e.clientX; ly = e.clientY;
    pu = u; pv = v; active = true;
    if (scene && !brush && Math.hypot(dx, dy) > 2) rest(); else if (!scene) idleAt = Math.max(idleAt, performance.now() + 4000);
    const z = over && e.pointerType !== 'touch' ? zoneAt(u, v) : null; if (z !== zone) { zone = z; zoneT = performance.now(); }
    wrap.style.cursor = brush ? 'grabbing' : over ? 'grab' : '';
    if (brush) { let x = u - brush.u, y = v - brush.v; const L = Math.hypot(x, y), m = .15; if (L) { const q = m * (1 - Math.exp(-L / m)) / L; x *= q; y *= q; } brush.px = x; brush.py = y; }
    else if (over && e.pointerType !== 'touch') rub(u, v, dx * .00006, dy * .00006);
  });
  wrap.addEventListener('pointerdown', e => {
    const [u, v] = uvOf(e); if (!onMe(u, v)) return;
    pu = u; pv = v; active = true; scene = null; mood = null; brush = {u, v, px: 0, py: 0, t: performance.now(), list: []}; grab(brush);
    if (e.pointerType !== 'touch') { wrap.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  function drop(e) {
    if (!brush) return;
    const now = performance.now(), b = brush, L = Math.hypot(b.px, b.py), z = zoneAt(b.u, b.v); brush = null; wrap.style.cursor = '';
    if (e.type === 'pointercancel') { rest(); return; }       // that was a scroll, not a tap
    if (L < .015) { if (now - b.t < 450) { const [ax, ay] = toArt(b.u, b.v); jolt(ax, ay, 0, .3, .07); const t = TAP[z]; t[0] === '*' ? startScene(t.slice(1)) : setMood(t, 1200); } return; }
    pulls = pulls.filter(t => now - t < 14000); pulls.push(now);
    setMood(pulls.length >= 7 ? 'cry' : pulls.length >= 4 ? 'angry' : L > .075 ? 'dizzy' : 'laugh', 1100 + L * 3500);
  }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  document.documentElement.addEventListener('pointerleave', () => { active = false; zone = null; });
  addEventListener('scroll', () => { scrollUntil = performance.now() + 450; }, {passive: true});
  document.querySelectorAll('.hero .btn').forEach(b => { b.addEventListener('pointerenter', () => { scene = null; setMood('hearts', 1e7); }); b.addEventListener('pointerleave', () => setMood('grin', 700)); });
  const cat = document.getElementById('cat');
  cat.addEventListener('pointerdown', () => { cat.classList.remove('hop'); void cat.offsetWidth; cat.classList.add('hop'); scene = null; setMood('stars', 1300); });

  // ---- sheet: a mesh with a damped wave equation, plus head, thumb and mug moves ----
  const MX = .2, MT = .2, MB = .1, NX = 70, SPAN = (1 + MX * 2) / NX, NY = Math.round((A + MT + MB) / SPAN), SX = NX + 1, SY = NY + 1, count = SX * SY, VH = NY * SPAN;
  function sheet() {
    const gl = canvas.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: true}); if (!gl) return null;
    const VS = `attribute vec2 a; attribute vec3 d; varying vec2 uv; varying float s;
      void main(){ uv = vec2(a.x, a.y / ${A.toFixed(6)}); s = d.z; vec2 p = a + d.xy; gl_Position = vec4((p.x + ${MX.toFixed(3)}) / ${(1 + MX * 2).toFixed(3)} * 2. - 1., 1. - (p.y + ${MT.toFixed(3)}) / ${VH.toFixed(6)} * 2., 0., 1.); }`;
    const FS = `precision mediump float; varying vec2 uv; varying float s; uniform sampler2D t;
      void main(){ if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) discard; vec4 c = texture2D(t, uv); gl_FragColor = vec4(c.rgb * s, c.a); }`;
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const F = n => new Float32Array(n), at = F(count * 2), dyn = F(count * 3), idx = new Uint16Array(NX * NY * 6), ux = F(count), uy = F(count), vx = F(count), vy = F(count), px = F(count), py = F(count);
    const head = F(count), thumb = F(count), mug = F(count), chest = F(count), jaw = F(count), smooth = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    for (let k = 0; k < count; k++) {
      const u = at[k * 2] = -MX + (k % SX) * SPAN, v = at[k * 2 + 1] = -MT + (k / SX | 0) * SPAN, [x, y] = toArt(u, v);
      head[k] = 1 - smooth(1, 1.32, Math.hypot((x - 590) / 215, (y - 250) / (y > 250 ? 265 : 300)));
      thumb[k] = (1 - smooth(90, 230, Math.hypot(x - 300, (y - 400) * .72))) * (1 - smooth(385, 430, x));
      mug[k] = (1 - smooth(120, 260, Math.hypot(x - 890, y - 555))) * smooth(700, 760, x);
      chest[k] = smooth(430, 640, y);
      const cx = x - 545, ty = y - cx * .24, side = (1 - smooth(125, 200, Math.abs(cx))) * smooth(378, 425, x);
      jaw[k] = lim((ty - 345) / RAMP, 0, 1) * (1 - smooth(512, 610, ty)) * side;
    }
    for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * SX + i; idx.set([a, a + SX, a + 1, a + 1, a + SX, a + SX + 1], k); k += 6; }
    const attr = (name, size, data, mode) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, mode); const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); };
    attr('a', 2, at, gl.STATIC_DRAW); attr('d', 3, dyn, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const w0 = 2.4 * TAU, c2 = (.05 / SPAN * w0) ** 2, DAMP = .28 * w0, VISC = .2 * Math.sqrt(c2);
    function step(dt) {
      for (let j = 1; j < NY; j++) for (let i = 1; i < NX; i++) {
        const k = j * SX + i, l = k - 1, r = k + 1, t = k - SX, b = k + SX;
        vx[k] += (c2 * (ux[l] + ux[r] + ux[t] + ux[b] - 4 * ux[k]) - w0 * w0 * ux[k] - DAMP * vx[k] + VISC * (vx[l] + vx[r] + vx[t] + vx[b] - 4 * vx[k])) * dt;
        vy[k] += (c2 * (uy[l] + uy[r] + uy[t] + uy[b] - 4 * uy[k]) - w0 * w0 * uy[k] - DAMP * vy[k] + VISC * (vy[l] + vy[r] + vy[t] + vy[b] - 4 * vy[k])) * dt;
      }
      if (brush) for (const [k, w, x0, y0] of brush.list) { vx[k] += ((x0 + brush.px * w - ux[k]) * 3000 * w - vx[k] * 90 * w) * dt; vy[k] += ((y0 + brush.py * w - uy[k]) * 3000 * w - vy[k] * 90 * w) * dt; }
      for (let k = 0; k < count; k++) { ux[k] += vx[k] * dt; uy[k] += vy[k] * dt; }
    }
    const near = (u, v, rad, fn) => { for (let k = 0; k < count; k++) { const x = at[k * 2] - u, y = at[k * 2 + 1] - v, w = Math.exp(-(x * x + y * y) / (rad * rad)); if (w > .02) fn(k, w); } };
    rub = (u, v, dx, dy) => near(u, v, .06, (k, w) => { vx[k] += dx * w; vy[k] += dy * w; });
    jolt = (x, y, dx, dy, rad) => near((x + OX) / W, (y + OY) / W, rad, (k, w) => { vx[k] += dx * w; vy[k] += dy * w; });
    grab = b => near(b.u, b.v, .15, (k, w) => b.list.push([k, w, ux[k], uy[k]]));
    canvas.addEventListener('webglcontextlost', () => { img.style.opacity = 1; canvas.style.display = 'none'; });
    let left = 0; const turn = (a, x, y, cx, cy) => [Math.cos(a) * (x - cx) - Math.sin(a) * (y - cy) + cx - x, Math.sin(a) * (x - cx) + Math.cos(a) * (y - cy) + cy - y];
    return (now, dt) => {
      left += dt; let n = 0; while (left >= 1 / 240 && n < 10) { step(1 / 240); left -= 1 / 240; n++; } if (n === 10) left = 0;
      const shut = 1 - pose.gape, breath = Math.sin(now * .0018), tilt = pose.tilt + pose.gx * .018 + Math.sin(now * .0011) * .01, hx = pose.gx * 7, hy = pose.gy * 5 + pose.nod * 9 + breath * 2 + shut * 5, ta = -pose.thumb * .13 + Math.sin(now * .0015) * .008, my = -pose.mug * 26 + Math.sin(now * .0014) * 2.5;
      for (let k = 0; k < count; k++) {
        const x = at[k * 2] * W - OX, y = at[k * 2 + 1] * W - OY; let dx = 0, dy = chest[k] * breath * -1.6;
        if (jaw[k]) { dy -= shut * JAW * jaw[k]; dx += shut * JAW * .235 * jaw[k]; }
        if (head[k]) { const [a, b] = turn(tilt, x, y, 575, 500); dx += (a + hx) * head[k]; dy += (b + hy) * head[k]; }
        if (thumb[k]) { const [a, b] = turn(ta, x, y, 150, 610); dx += a * thumb[k]; dy += (b - pose.thumb * 10) * thumb[k]; }
        if (mug[k]) { const [a, b] = turn(-pose.mug * .07, x, y, 960, 690); dx += a * mug[k]; dy += (b + my) * mug[k]; }
        px[k] = ux[k] + dx / W; py[k] = uy[k] + dy / W;
      }
      for (let k = 0, o = 0; k < count; k++) { const i = k % SX, j = k / SX | 0, mid = i > 0 && i < NX && j > 0 && j < NY; dyn[o++] = px[k]; dyn[o++] = py[k]; dyn[o++] = mid ? lim(1 - (ux[k + 1] - ux[k - 1] + uy[k + SX] - uy[k - SX]) * 1.2, .9, 1.1) : 1; }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    };
  }
  const paint = sheet();
  if (!paint) { canvas.remove(); art.className = 'portrait-flat'; art.setAttribute('aria-hidden', 'true'); img.after(art); }      // no WebGL: same faces, no stretch
  else {
    Object.assign(canvas.style, {left: -MX * 100 + '%', width: (1 + MX * 2) * 100 + '%', top: -MT / A * 100 + '%', height: VH / A * 100 + '%'});
    new ResizeObserver(() => { const q = Math.min(devicePixelRatio || 1, 2), gl = canvas.getContext('webgl'); canvas.width = canvas.clientWidth * q; canvas.height = canvas.clientHeight * q; gl.viewport(0, 0, canvas.width, canvas.height); }).observe(canvas);
  }
  let visible = true, last = performance.now();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(wrap);
  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    const dt = lim((now - last) / 1000, 0, .04); last = now;
    if (!visible || dlg.open) return;
    update(now, dt); if (paint) paint(now, dt);
    img.style.opacity = 0;                                   // stays in the page for its alt text
  });
  }
})();
