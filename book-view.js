// The open-book view: turns the reading page into paper pages that curl over with a finger, a tap or an arrow key.
// The words on screen are always the real page text, so selecting, search marks, notes and screen readers keep working.
// Only while a page is in the air is it drawn as a picture, bent and lit with WebGL.
const root = document.documentElement, PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => t * t * (3 - 2 * t);
const make = c => { const e = document.createElement('canvas'); e.className = c || ''; e.setAttribute('aria-hidden', 'true'); return e; };
const PAPER = {
  aged:  {page: '#e6d0a6', ink: '#2b2015', faint: 'rgba(70,45,15,.62)', edge: '#f1e4c8', rule: 'rgba(90,60,25,.42)', stain: '120,72,20', grain: 1},
  white: {page: '#fbf8f0', ink: '#211d17', faint: 'rgba(50,42,30,.6)', edge: '#fffdf8', rule: 'rgba(80,70,55,.32)', stain: '120,95,55', grain: .5},
  night: {page: '#1d1a16', ink: '#cfc5b3', faint: 'rgba(207,197,179,.55)', edge: '#3a342b', rule: 'rgba(0,0,0,.55)', stain: '0,0,0', grain: .55}
};

// ---- paper grain, made once
let grainTile;
function grain() {
  if (grainTile) return grainTile;
  const n = 256, c = make(), g = c.getContext('2d'); c.width = c.height = n;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const d = g.createImageData(n, n);
  for (let i = 0; i < d.data.length; i += 4) { const v = rnd(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 50; d.data[i + 3] = Math.abs(v - .5) * 26; }
  g.putImageData(d, 0, 0);
  for (let i = 0; i < 150; i++) { const x = rnd() * n, y = rnd() * n, a = rnd() * PI, l = 4 + rnd() * 13; g.strokeStyle = rnd() > .45 ? 'rgba(75,45,15,.075)' : 'rgba(255,255,255,.13)'; g.lineWidth = .6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .6) * l * 1.6, y + Math.sin(a + .6) * l * 1.6); g.stroke(); }
  return grainTile = c;
}

export function createBook({main, stage, body, head, go, onLeaf, layer, onLayout, paint}) {
  const win = stage.querySelector('.b-window'), flow = stage.querySelector('.b-flow');
  const desk = make('b-desk'), left = make('b-paper'), right = make('b-paper'), hold = make('b-hold'), air = make('b-air');
  stage.prepend(desk); win.prepend(left, right); if (layer) flow.before(layer); win.append(hold); stage.append(air);
  let on = false, G = null, leaf = 0, leaves = 1, meta = {page: 1, total: 1, title: ''}, cloth = '#5b2028', spot = 0, landing = '', busy = null, held = null, aim = null; // aim: the verse or spot asked for, kept until the reader turns a page
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const paper = () => PAPER[root.dataset.paper] || PAPER.aged;

  // ---- the size of the book
  function measure() {
    const W = main.clientWidth, H = main.clientHeight, two = W >= 700 && W > H * 1.12;
    const m = two ? {l: 30, r: 30, t: 14, b: 24} : {l: 9, r: 16, t: 8, b: 18};
    let ph = Math.floor(H - m.t - m.b), pw = two ? Math.floor(Math.min((W - m.l - m.r) / 2, Math.max(ph * .78, 380))) : Math.floor(W - m.l - m.r);
    const px = Math.round(clamp(pw * .085, 20, 64)), pt = Math.round(clamp(ph * .06, 30, 54)), pb = Math.round(clamp(ph * .06, 32, 54));
    const bw = two ? pw * 2 : pw, x = Math.round((W - bw + (two ? 0 : m.l - m.r)) / 2), y = Math.round(m.t + (H - m.t - m.b - ph) / 2);
    return {W, H, two, pw, ph, px, pt, pb, bw, x, y, tw: pw - 2 * px, th: ph - pt - pb, dpr: Math.min(devicePixelRatio || 1, pw * ph > 420000 ? 2 : 3)};
  }
  const step = () => G.two ? 2 : 1;
  function size(c, w, h) { const W = Math.round(w * G.dpr), H = Math.round(h * G.dpr); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } c.style.width = w + 'px'; c.style.height = h + 'px'; }
  function layout() {
    G = measure();
    const s = stage.style, set = (k, v) => s.setProperty(k, v + 'px');
    set('--pw', G.pw); set('--ph', G.ph); set('--px', G.px); set('--pt', G.pt); set('--tw', G.tw); set('--th', G.th);
    Object.assign(win.style, {left: G.x + 'px', top: G.y + 'px', width: G.bw + 'px', height: G.ph + 'px'});
    // A table keeps its columns lined up, so its type shrinks to fit the page. A very wide one scrolls sideways instead.
    for (const t of body.querySelectorAll('.table')) {
      const wide = Math.max(...t.textContent.split('\n').map(l => l.length)), fit = (G.tw - 4) / (wide * .605), most = parseFloat(getComputedStyle(body).fontSize) * .68;
      t.style.fontSize = Math.max(6, Math.min(most, fit)) + 'px'; t.classList.toggle('wide', fit < 6);
    }
    // Pictures get their final size before they arrive, so the pages never reshuffle.
    for (const i of body.querySelectorAll('.pic img')) { const w = +i.getAttribute('width'), h = +i.getAttribute('height'); i.loading = 'eager'; if (!w || !h) continue; const k = Math.min(1, G.tw / w, Math.max(80, G.th - 7.5 * parseFloat(getComputedStyle(body).fontSize)) / h); i.style.width = Math.floor(w * k) + 'px'; i.style.height = Math.floor(h * k) + 'px'; }
    flow.style.transform = 'none'; if (layer) layer.style.transform = '';
    const at = win.getBoundingClientRect().left; let last = 0;
    for (const e of [...flow.children].flatMap(e => [e, ...[...e.children].slice(-3)])) for (const r of e.getClientRects()) last = Math.max(last, Math.floor((r.left - at + 1) / G.pw));
    leaves = last + 1; onLayout?.();
  }
  function place(k) { leaf = clamp(G.two ? k - k % 2 : k, 0, Math.max(0, G.two ? (leaves - 1) - (leaves - 1) % 2 : leaves - 1)); flow.style.transform = 'translate3d(' + -leaf * G.pw + 'px,0,0)'; if (layer) layer.style.transform = flow.style.transform; }
  const pageOf = r => Math.floor((r.left + 1 - win.getBoundingClientRect().left) / G.pw) + leaf;

  // ---- remembering the place by its letter in the text, so it survives a new text size or a turned phone
  function letters() { const w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT), out = []; let n, at = 0; while ((n = w.nextNode())) { out.push([n, at]); at += n.length; } return out; }
  function charPage(n, i) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, Math.min(n.length, i + 1)); const b = r.getClientRects()[0]; return b ? pageOf(b) : null; }
  function findSpot() {
    if (!leaf) return 0;
    for (const [n, at] of letters()) {
      if (!n.data.trim()) continue;
      const e = n.parentElement.getClientRects(); if (!e.length || pageOf(e[e.length - 1]) < leaf) continue;
      let a = 0, b = n.length - 1; const end = charPage(n, b); if (end != null && end < leaf) continue;
      while (a < b) { const m = (a + b) >> 1, p = charPage(n, m); if (p != null && p < leaf) a = m + 1; else b = m; }
      return at + a + 1;
    }
    return 0;
  }
  function pageOfSpot(s) { if (!s) return 0; for (const [n, at] of letters()) if (s <= at + n.length) return charPage(n, Math.max(0, s - at - 1)) ?? 0; return leaves - 1; }

  // ---- drawing paper, page edges and the cover board
  function sheet(g, side) { // side: which edge is at the spine
    const {pw, ph} = G, p = paper(), night = p === PAPER.night;
    g.fillStyle = p.page; g.fillRect(0, 0, pw, ph);
    const tint = (x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) q.addColorStop(o, c); g.fillStyle = q; g.fillRect(0, 0, pw, ph); };
    const st = a => 'rgba(' + p.stain + ',' + a * p.grain + ')';
    tint(0, 0, 0, ph, [[0, st(.17)], [.07, st(0)], [.92, st(0)], [1, st(.2)]]);
    const S = side === 'l' ? pw : 0, E = pw - S;
    tint(E, 0, S, 0, [[0, st(.12)], [.07, st(0)], [1, st(0)]]);
    g.globalAlpha = p.grain; g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, pw, ph); g.globalAlpha = 1;
    const k = night ? 1.5 : 1, ink = night ? 'rgba(0,0,0,' : 'rgba(45,25,5,';
    tint(S, 0, E, 0, [[0, ink + .46 * k + ')'], [.025, ink + .27 * k + ')'], [.075, ink + .1 * k + ')'], [.15, ink + '0)'], [1, ink + '0)']]);
    tint(S, 0, E, 0, [[0, 'rgba(255,255,255,0)'], [.12, 'rgba(255,255,255,0)'], [.27, 'rgba(255,255,255,' + (night ? .03 : .15) + ')'], [.55, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]);
  }
  function drawPaper(c, side) { size(c, G.pw, G.ph); const g = c.getContext('2d'); g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); sheet(g, side); }
  function furniture(g, i, side) {
    const p = paper(), y = G.ph - G.pb * .42; g.fillStyle = p.faint; g.textBaseline = 'middle'; g.textAlign = 'center';
    const serif = getComputedStyle(body).fontFamily;
    if (i < 0 || i >= leaves) return;
    if (i || meta.page > 1) {
      g.font = 'italic 12px ' + serif; let t = meta.title; const most = G.tw;
      if (g.measureText(t).width > most) { while (t && g.measureText(t + '…').width > most) t = t.slice(0, -1); t = t.trimEnd() + '…'; }
      g.fillText(t, G.pw / 2, G.pt * .5);
    }
    g.font = '12px ' + serif; g.fillText(String(i + 1), G.pw / 2, y);
  }
  function drawDesk() {
    size(desk, G.W, G.H); const g = desk.getContext('2d'), p = paper(), {x, y, bw, ph, two} = G; g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); g.clearRect(0, 0, G.W, G.H);
    const done = clamp((meta.page - 1 + leaf / leaves) / meta.total, 0, 1), most = two ? 17 : 9, L = two ? 3 + (most - 3) * done : 0, R = 3 + (most - 3) * (1 - done), B = two ? 11 : 8, lip = two ? 6 : 3;
    // board with its shadow
    g.save(); g.shadowColor = 'rgba(20,12,4,' + (p === PAPER.night ? .9 : .5) + ')'; g.shadowBlur = 26 * G.dpr; g.shadowOffsetY = 12 * G.dpr; g.fillStyle = cloth;
    const bx = two ? x - L - lip : -20, br = x + bw + R + lip; g.beginPath(); g.roundRect(bx, y - lip * .6, br - bx, ph + B + lip * 1.6, 3); g.fill(); g.restore();
    const sh = g.createLinearGradient(0, y + ph, 0, y + ph + B + lip); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(255,255,255,.12)'); g.fillStyle = sh; g.fillRect(bx, y + ph, br - bx, B + lip);
    // the block of pages, seen from a little below and to each side
    const side = (from, w, dir) => { for (let i = 0; i < w; i += .5) { g.fillStyle = Math.round(i * 2) % 3 === 1 ? p.rule : p.edge; const drop = B * i / w; g.fillRect(dir > 0 ? from + i : from - i - .5, y + drop * .35, .6, ph + drop * .65); } const q = g.createLinearGradient(from, 0, from + dir * w, 0); q.addColorStop(0, 'rgba(40,22,5,.34)'); q.addColorStop(.5, 'rgba(40,22,5,.05)'); q.addColorStop(1, 'rgba(40,22,5,.22)'); g.fillStyle = q; g.fillRect(dir > 0 ? from : from - w, y, w, ph + B * .6); };
    for (let i = 0; i < B; i += .5) { const f = i / B; g.fillStyle = Math.round(i * 2) % 3 === 1 ? p.rule : p.edge; g.fillRect(two ? x - L * f : -2, y + ph + i, bw + (two ? L * f : x + 2) + R * f, .6); }
    const q = g.createLinearGradient(0, y + ph, 0, y + ph + B); q.addColorStop(0, 'rgba(40,22,5,.4)'); q.addColorStop(1, 'rgba(40,22,5,.08)'); g.fillStyle = q; g.fillRect(two ? x : 0, y + ph, bw + (two ? 0 : x), B);
    side(x + bw, R, 1); if (two) side(x, L, -1);
    // On a phone only the inner edge of the left page shows.
    if (!two) { g.fillStyle = p.page; g.fillRect(-2, y, x + 2, ph); const e = g.createLinearGradient(x, 0, x - 26, 0); e.addColorStop(0, 'rgba(45,25,5,.6)'); e.addColorStop(1, 'rgba(45,25,5,.12)'); g.fillStyle = e; g.fillRect(-2, y, x + 2, ph); }
  }
  function dress() {
    const lab = (c, i, s) => { drawPaper(c, s); furniture(c.getContext('2d'), i, s); };
    if (G.two) { left.hidden = false; lab(left, leaf, 'l'); lab(right, leaf + 1, 'r'); right.style.left = G.pw + 'px'; } else { left.hidden = true; lab(right, leaf, 'r'); right.style.left = '0'; }
    drawDesk();
  }

  // ---- a picture of page i, word by word from where the browser put each one
  function snap(c, i, side) {
    size(c, G.pw, G.ph); const g = c.getContext('2d'); g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); sheet(g, side); furniture(g, i, side);
    if (i < 0 || i >= leaves) return c;
    const w = win.getBoundingClientRect(), ox = w.left + (i - leaf) * G.pw, oy = w.top, here = r => r.width > 0 && r.right > ox && r.left < ox + G.pw;
    paint?.(g, ox, oy, G.pw);
    const range = document.createRange(), clear = /^(?:transparent|rgba\(.*, 0\))$/;
    const word = (n, a, b, st, A, D) => {
      range.setStart(n, a); range.setEnd(n, b); const rs = range.getClientRects(); if (!rs.length) return;
      let t = n.data.slice(a, b); if (st.textTransform === 'uppercase') t = t.toUpperCase();
      const put = (s, r) => { if (here(r)) g.fillText(s, r.left - ox, r.top - oy + (r.height - A - D) / 2 + A); };
      if (rs.length === 1) { put(t, rs[0]); return; }
      // Split over two lines by a hyphen.
      let from = 0, prev = null;
      for (let j = 0; j <= t.length; j++) {
        let r = null; if (j < t.length) { range.setStart(n, a + j); range.setEnd(n, a + j + 1); r = [...range.getClientRects()].filter(q => q.width > 0).pop(); if (!r) continue; }
        if (prev && (!r || Math.abs(r.top - prev.top) > 3 || r.left < prev.left - 3)) { const s = t.slice(from, j); put(r && !/[-—–\/]$/.test(s) ? s + '-' : s, prev.first); from = j; prev = null; }
        if (r) prev = {top: r.top, left: r.left, first: prev?.first || r};
      }
    };
    const visit = e => {
      const rs = [...e.getClientRects()]; if (rs.length && !rs.some(here)) return;
      const st = getComputedStyle(e); if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return;
      for (const r of rs) if (here(r)) {
        const X = r.left - ox, Y = r.top - oy;
        if (!clear.test(st.backgroundColor)) { g.fillStyle = st.backgroundColor; g.beginPath(); g.roundRect(X, Y, r.width, r.height, Math.min(parseFloat(st.borderTopLeftRadius) || 0, r.height / 2)); g.fill(); }
        const bl = parseFloat(st.borderLeftWidth), bt = parseFloat(st.borderTopWidth), bb = parseFloat(st.borderBottomWidth);
        if (bl && bt) { g.strokeStyle = st.borderTopColor; g.lineWidth = bt; g.beginPath(); g.roundRect(X + bt / 2, Y + bt / 2, r.width - bt, r.height - bt, Math.min(parseFloat(st.borderTopLeftRadius) || 0, r.height / 2)); g.stroke(); }
        else if (bl) { g.fillStyle = st.borderLeftColor; g.fillRect(X, Y, bl, r.height); }
        else if (bb) { g.fillStyle = st.borderBottomColor; g.fillRect(X, Y + r.height - bb, r.width, bb); }
      }
      if (e.tagName === 'IMG') {
        const r = rs[0]; if (!r || !e.complete || !e.naturalWidth) return;
        let own = false; try { own = new URL(e.currentSrc || e.src).origin === location.origin; } catch {}
        const pad = parseFloat(st.paddingLeft) || 0, W = r.width - 2 * pad, H = r.height - 2 * pad, k = Math.min(W / e.naturalWidth, H / e.naturalHeight), iw = e.naturalWidth * k, ih = e.naturalHeight * k, X = r.left - ox + pad + (W - iw) / 2, Y = r.top - oy + pad + (H - ih) / 2;
        // A picture from another site would lock the drawing, so it stays a plain box while the page is moving.
        if (own) g.drawImage(e, X, Y, iw, ih); else { g.fillStyle = 'rgba(120,100,70,.25)'; g.fillRect(X, Y, iw, ih); }
        return;
      }
      if (e.tagName === 'svg') return;
      let ready = false, A = 0, D = 0;
      for (const n of e.childNodes) {
        if (n.nodeType === 1) { visit(n); ready = false; continue; }
        if (n.nodeType !== 3 || !n.data.trim()) continue;
        if (!ready) { g.font = st.fontStyle + ' ' + st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily; if ('letterSpacing' in g) g.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing; g.fillStyle = st.color; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const m = g.measureText('Hg'); A = m.fontBoundingBoxAscent; D = m.fontBoundingBoxDescent; ready = true; }
        for (const m of n.data.matchAll(/\S+/g)) word(n, m.index, m.index + m[0].length, st, A, D);
      }
    };
    for (const box of [head, body]) if (!box.hidden) for (const e of box === body ? body.children : [head]) visit(e);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    return c;
  }

  // ---- the page in the air
  const COLS = 44, ROWS = 14, A1 = make(), A2 = make(), A3 = make();
  let gl = null, dead = false, prog, buf, tex, loc, mesh;
  function start() {
    if (gl || dead) return gl;
    try {
      gl = air.getContext('webgl', {alpha: true, antialias: true, stencil: true, premultipliedAlpha: true}); if (!gl) throw 0;
      air.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; dead = true; finish(); });
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, `attribute vec3 p;attribute vec2 n;attribute vec2 t;uniform vec2 size,mid;uniform vec3 off;uniform float dist;varying vec2 vt,vn;varying float vz;
        void main(){vec3 q=p;q.xy+=off.xy*p.z;q.z*=off.z;float w=(dist-q.z)/dist;vec2 s=mid+(q.xy-mid)/w;vec2 c=vec2(s.x/size.x*2.-1.,1.-s.y/size.y*2.);gl_Position=vec4(c*w,-q.z/dist*w,w);vt=t;vn=n;vz=p.z;}`));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 vt,vn;varying float vz;uniform sampler2D front,back;uniform float shade,dim;
        void main(){if(shade>0.){gl_FragColor=vec4(.09*shade,.05*shade,.01*shade,shade);return;}
        bool f=gl_FrontFacing;vec3 c=f?texture2D(front,vt).rgb:texture2D(back,vec2(1.-vt.x,vt.y)).rgb;vec2 n=normalize(vn)*(f?1.:-1.);
        vec2 L=vec2(-.5,.866);float d=max(dot(n,L),0.)-.866;float g=pow(max(dot(n,normalize(vec2(-.27,.96))),0.),26.)-.36;
        float k=1.+d*.4+g*.07*step(.001,abs(n.x));gl_FragColor=vec4(c*mix(1.,k,dim),1.);}`));
      gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
      loc = Object.fromEntries(['size', 'mid', 'off', 'dist', 'front', 'back', 'shade', 'dim'].map(k => [k, gl.getUniformLocation(prog, k)]));
      const idx = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const a = r * (COLS + 1) + c, b = a + COLS + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      mesh = new Float32Array((COLS + 1) * (ROWS + 1) * 7); mesh.count = idx.length;
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, mesh.byteLength, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      for (const [k, n, o] of [['p', 3, 0], ['n', 2, 12], ['t', 2, 20]]) { const a = gl.getAttribLocation(prog, k); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 28, o); }
      tex = [0, 1].map(i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; });
      gl.uniform1i(loc.front, 0); gl.uniform1i(loc.back, 1); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } catch (e) { console.warn('Page curl is off:', e); gl = null; dead = true; }
    return gl;
  }
  // How far each strip of the page has swung over. The outer edge leads, and the corner nearest the finger leads a little more.
  const LEAD = .62;
  const swing = (s, v, t, skew) => PI * smooth(clamp(t * (1 + LEAD) - LEAD * (1 - s) + skew * (v - .5) * s * 4 * t * (1 - t), 0, 1));
  function edge(t) { let x = 0; for (let i = 0; i < COLS; i++) x += Math.cos(swing((i + .5) / COLS, .5, t, 0)); return x / COLS; }
  const timeFor = x => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (edge(m) > x) a = m; else b = m; } return (a + b) / 2; };
  function bend(t, skew) {
    const spine = G.x + (G.two ? G.pw : 0), ds = G.pw / COLS; let o = 0;
    for (let r = 0; r <= ROWS; r++) {
      const v = r / ROWS; let x = spine, z = 0;
      for (let c = 0; c <= COLS; c++) {
        const s = c / COLS, a = swing(s, v, t, skew);
        if (c) { const m = swing(s - .5 / COLS, v, t, skew); x += Math.cos(m) * ds; z += Math.sin(m) * ds; }
        mesh.set([x, G.y + v * G.ph, z, -Math.sin(a), Math.cos(a), s, v], o); o += 7;
      }
    }
  }
  function draw(t, skew) {
    bend(t, skew); gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh);
    gl.viewport(0, 0, air.width, air.height); gl.clearColor(0, 0, 0, 0); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    const up = smooth(clamp(Math.sin(PI * t) * 2.2, 0, 1)), go = () => gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
    gl.uniform2f(loc.size, G.W, G.H); gl.uniform2f(loc.mid, G.x + G.bw / 2, G.y + G.ph / 2); gl.uniform1f(loc.dist, 2.5 * Math.max(G.bw, G.ph));
    // A soft shadow: the page flattened onto the book several times, each a little farther from the light.
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.enable(gl.STENCIL_TEST); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    for (let i = 0; i < 26; i++) { gl.stencilFunc(gl.NOTEQUAL, i + 1, 255); gl.uniform3f(loc.off, 0.03 + i * .017, .01 + i * .008, 0); gl.uniform1f(loc.shade, .0165 * up + .0001); go(); }
    gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    gl.uniform3f(loc.off, 0, 0, 1); gl.uniform1f(loc.shade, 0); gl.uniform1f(loc.dim, up); go();
  }

  // ---- turning
  const pages = () => G.two ? [leaf, leaf + 1] : [null, leaf];
  // Picture the page that is about to be lifted, before the text under it changes.
  function before(dir) {
    finish(); held = null; if (!on || !G || calm.matches || document.hidden || !start()) return;
    try { const [l, r] = pages(); if (dir > 0) { snap(A1, r, 'r'); if (l != null) snap(A3, l, 'l'); } else { if (l != null) snap(A2, l, 'l'); snap(A3, r, 'r'); } held = dir; } catch (e) { console.warn(e); }
  }
  function lift(back) { // the text underneath is already the new page
    const dir = held; held = null; if (!dir) return false;
    try {
      const [l, r] = pages(); if (dir > 0) { if (l != null) snap(A2, l, 'l'); } else snap(A1, r, 'r');
      if (!G.two) { size(A2, G.pw, G.ph); const g = A2.getContext('2d'); g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); sheet(g, 'l'); }
      size(air, G.W, G.H);
      [A1, A2].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); });
      // The page on the other side keeps its old words until the turning page covers it.
      const cover = dir < 0 || G.two; hold.hidden = !cover;
      if (cover) { size(hold, G.pw, G.ph); hold.getContext('2d').drawImage(A3, 0, 0); hold.style.left = (dir < 0 && G.two ? G.pw : 0) + 'px'; }
    } catch (e) { console.warn(e); hold.hidden = true; return false; }
    busy = {dir, t: dir > 0 ? 0 : 1, skew: .3, raf: 0, back}; draw(busy.t, busy.skew); air.classList.add('on'); return true;
  }
  function finish() { if (!busy) return; const b = busy; busy = null; cancelAnimationFrame(b.raf); if (b.undo) b.back?.(); air.classList.remove('on'); hold.hidden = true; }
  function run(to, ms) {
    const b = busy, from = b.t, time = Math.max(160, ms * Math.abs(to - from));
    // Time only counts in small steps, so a phone that stutters slows the turn down instead of skipping it.
    let was = 0, spent = 0;
    const tick = now => { if (busy !== b) return; spent += was ? Math.min(34, now - was) : 0; was = now; const k = clamp(spent / time, 0, 1); b.t = from + (to - from) * (b.drag ? 1 - (1 - k) ** 2 : smooth(k)); if (k < 1) { draw(b.t, b.skew); b.raf = requestAnimationFrame(tick); } else finish(); };
    b.raf = requestAnimationFrame(tick);
  }
  function said() { spot = findSpot(); onLeaf({leaf, last: Math.min(leaves, leaf + step()), leaves, two: G.two, spot}); }
  function settle() { aim = null; dress(); said(); }
  const edgeOf = dir => dir > 0 ? leaf + step() >= leaves : leaf === 0;
  function turn(dir, drag) {
    if (!on || !G) return false; finish();
    if (edgeOf(dir)) { if (drag) return false; const n = meta.page + dir; if (n < 1 || n > meta.total) return false; landing = dir < 0 ? 'end' : ''; go(n); return true; }
    const was = leaf; before(dir); place(leaf + dir * step()); settle();
    if (!lift(() => { place(was); settle(); })) return !drag;
    busy.drag = !!drag; if (!drag) run(dir > 0 ? 1 : 0, 780);
    return true;
  }
  function show(m) {
    meta = m; layout(); leaf = 0; let k = 0;
    if (landing === 'end') k = leaves - 1; else if (m.spot) k = pageOfSpot(m.spot);
    if (m.at) k = pageOf(m.at.getClientRects()[0] || win.getBoundingClientRect());
    const end = landing === 'end'; landing = ''; place(k); settle(); if (m.at && (r => r && pageOf(r) === k)(m.at.getClientRects()[0])) aim = () => { const r = m.at.getClientRects()[0]; return r ? pageOf(r) : null; }; else if (m.spot && !m.at && !end) aim = () => pageOfSpot(m.spot);
    if (lift()) run(busy.dir > 0 ? 1 : 0, 780);
  }
  function reveal(e) { if (!on || !G) return; const r = e.getClientRects()[0]; if (!r) return; const k = pageOf(r); if (k < leaf || k >= leaf + step()) { finish(); place(k); settle(); aim = () => { const r = e.getClientRects()[0]; return r ? pageOf(r) : null; }; } }
  function refresh() { if (!on || !meta.title || !body.childNodes.length) return; finish(); held = null; const s = spot; layout(); leaf = 0; place(aim?.() ?? pageOfSpot(s)); dress(); onLeaf({leaf, last: Math.min(leaves, leaf + step()), leaves, two: G.two, spot}); }
  let later; const soon = () => { if (!on) return; clearTimeout(later); later = setTimeout(refresh, 60); };
  new ResizeObserver(() => { if (on && G && (main.clientWidth !== G.W || main.clientHeight !== G.H)) soon(); }).observe(main);
  new MutationObserver(soon).observe(root, {attributes: true, attributeFilter: ['data-size', 'data-paper']});
  new MutationObserver(l => { if (l.some(m => m.target !== body)) soon(); }).observe(flow, {childList: true, subtree: true});
  // Moving through links with a keyboard can scroll the page box sideways. Turn to that page instead.
  flow.addEventListener('focusin', e => { if (on && e.target !== body) { win.scrollLeft = win.scrollTop = 0; reveal(e.target); } });
  win.addEventListener('scroll', () => { win.scrollLeft = win.scrollTop = 0; });

  // ---- fingers and mouse
  let grab = null, slid = false;
  stage.addEventListener('pointerdown', e => {
    slid = false; grab = null; if (!on || !G || !e.isPrimary || e.button) return;
    const x = e.clientX - stage.getBoundingClientRect().left - G.x, wide = e.target.closest('.table.wide');
    // A mouse drag in the text selects words, so it only takes hold of a page near its outer edge.
    if (wide || (e.pointerType === 'mouse' && x > G.px && x < G.bw - G.px)) return;
    grab = {id: e.pointerId, x: e.clientX, y: e.clientY, live: false, moves: [], v: (e.clientY - stage.getBoundingClientRect().top - G.y) / G.ph};
  });
  addEventListener('pointermove', e => {
    if (!grab || e.pointerId !== grab.id) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
    if (!grab.live) {
      if (String(getSelection())) { grab = null; return; }
      if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { grab = null; return; } if (Math.abs(dx) < 9) return;
      slid = true; const dir = dx < 0 ? 1 : -1;
      if (edgeOf(dir)) { if (Math.abs(dx) > 34) { grab = null; turn(dir); } return; }
      if (!turn(dir, true)) { grab = null; turn(dir); return; }
      grab.live = true; grab.dir = dir; busy.skew = (grab.v > .5 ? 1 : -1) * .42;
    }
    if (!busy?.drag) { grab = null; return; }
    grab.moves.push([e.timeStamp, e.clientX]); if (grab.moves.length > 6) grab.moves.shift();
    const reach = clamp(Math.abs(dx) * (Math.sign(-dx) === grab.dir ? 1 : 0) * (G.two ? 1.3 : 2.1) / G.pw, 0, 1.96);
    busy.t = timeFor(grab.dir > 0 ? 1 - reach : -1 + reach); draw(busy.t, busy.skew);
  });
  const release = e => {
    if (!grab || e.pointerId !== grab.id) return; const g = grab; grab = null; if (!g.live || !busy) return;
    const [a, b] = [g.moves[0], g.moves[g.moves.length - 1]], speed = a && b && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) * -g.dir : 0;
    const part = g.dir > 0 ? busy.t : 1 - busy.t, yes = e.type !== 'pointercancel' && (speed > .25 || (part > .42 && speed > -.25));
    busy.undo = !yes; run((g.dir > 0) === yes ? 1 : 0, yes ? 620 : 480);
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  stage.addEventListener('click', e => {
    if (!on || !G) return; if (slid) { slid = false; e.preventDefault(); e.stopPropagation(); return; }
    if (e.target.closest('a,button,.table.wide') || String(getSelection())) return;
    const x = (e.clientX - stage.getBoundingClientRect().left - G.x) / G.bw; if (x < .3) turn(-1); else if (x > .7) turn(1);
  }, true);

  return {
    get on() { return on; }, turn, before, show, reveal, refresh,
    use(v) { on = v; root.classList.toggle('book', v); if (!v) { finish(); held = null; flow.style.transform = ''; if (layer) layer.style.transform = ''; for (const t of body.querySelectorAll('.table')) t.style.fontSize = ''; for (const i of body.querySelectorAll('.pic img')) i.style.width = i.style.height = ''; } },
    shows(r) { const q = r?.getClientRects()[0]; if (!q || !G) return false; const k = pageOf(q); return k >= leaf && k < leaf + step(); },
    cloth(c) { if (c && c !== cloth) { cloth = c; if (on && G) drawDesk(); } },
    can(dir) { return !on || !G || !edgeOf(dir) || (dir > 0 ? meta.page < meta.total : meta.page > 1); }
  };
}
