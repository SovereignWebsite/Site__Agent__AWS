// A sequence stage: actors as cards in a field of light, messages as packets that fly between them, the camera following
// each step. Data-driven: a scene module passes { actors, steps, title } and gets a lab scene back. Follows the studio's
// scene contract (Site__Agent__Studio site/productions/lab/harness.js at 28e153e): create({ canvas, THREE, reduced }) ->
// { render(t, w, h), dispose() }, and every frame is a pure function of t (fixed-seed numbers, no clock), so scrubbing
// is exact. Written by cl-8.aws.lambda@dinis for the ephemeral compute design, 4 Dec 2026. Apache-2.0.
//
// actors: [{ id, label, sub, x, y, tone }]   tone: 'setup' | 'exec' | 'evid' | 'person' | 'aws'
// steps:  [{ from, to, label, t0, t1, kind, packet }]
//   kind: 'msg' (default) | 'self' (a pulse on one card) | 'bad' (refused: the packet breaks) | 'kill' (the card fades out)
//   packet: 'sealed' (a locked envelope) | 'signed' (an envelope with a seal) | 'key' | 'plain' (default)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const span = (t, a, b) => clamp((t - a) / (b - a));
const ease = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const TONES = { setup: '#5fb8d6', exec: '#a996ff', evid: '#ffc857', person: '#f4f1e8', aws: '#ff9f5a', bad: '#ff6b6b', good: '#7fd69a' };
const NAVY = 0x0b1420, SANS = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

function cardCanvas(a) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 224; const g = c.getContext('2d'), col = TONES[a.tone] || TONES.exec;
  g.fillStyle = 'rgba(11,20,32,0.92)'; g.strokeStyle = col; g.lineWidth = 6;
  g.beginPath(); g.roundRect(6, 6, 500, 212, 28); g.fill(); g.stroke();
  g.fillStyle = col; g.fillRect(6 + 24, 40, 10, 144);
  g.fillStyle = '#f4f1e8'; g.font = `600 46px ${SANS}`; g.textBaseline = 'middle'; g.fillText(a.label, 56, a.sub ? 82 : 112, 430);
  if (a.sub) { g.fillStyle = '#b9c3cc'; g.font = `400 30px ${SANS}`; String(a.sub).split('\n').forEach((s, i) => g.fillText(s, 56, 140 + i * 36, 430)); }
  return c;
}
function pillCanvas(text, col, n) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `600 34px ${SANS}`;
  const label = (n ? n + '  ' : '') + text, w = Math.min(1500, Math.ceil(g.measureText(label).width) + 56); c.width = w; c.height = 64;
  g.font = `600 34px ${SANS}`; g.fillStyle = 'rgba(11,20,32,0.95)'; g.strokeStyle = col; g.lineWidth = 4;
  g.beginPath(); g.roundRect(3, 3, w - 6, 58, 29); g.fill(); g.stroke(); g.fillStyle = '#f4f1e8'; g.textBaseline = 'middle'; g.fillText(label, 28, 34);
  return c;
}
function packetCanvas(kind, col) {
  const c = document.createElement('canvas'); c.width = 160; c.height = 112; const g = c.getContext('2d');
  if (kind === 'key') { g.strokeStyle = col; g.lineWidth = 10; g.beginPath(); g.arc(48, 56, 26, 0, 7); g.stroke(); g.beginPath(); g.moveTo(74, 56); g.lineTo(148, 56); g.lineTo(148, 78); g.moveTo(124, 56); g.lineTo(124, 74); g.stroke(); return c; }
  g.fillStyle = '#f4f1e8'; g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.roundRect(8, 14, 144, 88, 10); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(8, 20); g.lineTo(80, 66); g.lineTo(152, 20); g.stroke();
  if (kind === 'sealed') { g.fillStyle = col; g.fillRect(62, 58, 36, 30); g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.arc(80, 58, 12, Math.PI, 0); g.stroke(); }
  if (kind === 'signed') { g.fillStyle = col; g.beginPath(); g.arc(122, 80, 18, 0, 7); g.fill(); }
  return c;
}

export function makeScene(P) {
  return async function create({ canvas, THREE, reduced }) {
    const R = new THREE.WebGLRenderer({ canvas, antialias: true }); R.setPixelRatio(1); R.setClearColor(NAVY, 1);
    const S = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50); cam.position.z = 10;
    const trash = [], keep = (x) => { trash.push(x); return x; };
    const tex = (c) => { const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const quad = (c, h) => { const m = keep(new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthTest: false })); const g = keep(new THREE.PlaneGeometry(h * c.width / c.height, h)); const o = new THREE.Mesh(g, m); S.add(o); return o; };

    // the field: fixed-seed points drifting with t in the shader
    const r = rng(7), N = reduced ? 600 : 2400, pos = new Float32Array(N * 3), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * 80; pos[i * 3 + 1] = (r() - 0.5) * 46; pos[i * 3 + 2] = -5; ph[i] = r() * 6.283; }
    const fg = keep(new THREE.BufferGeometry()); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); fg.setAttribute('aP', new THREE.BufferAttribute(ph, 1));
    const fu = { uT: { value: 0 }, uS: { value: 1 } };
    const fm = keep(new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: fu,
      vertexShader: 'attribute float aP; uniform float uT, uS; varying float vA; void main(){ vec3 p = position; p.x += sin(uT*0.15+aP)*0.6; p.y += cos(uT*0.11+aP*1.3)*0.4; vA = 0.25+0.35*(0.5+0.5*sin(uT*0.8+aP*3.0)); gl_PointSize = 2.2*uS; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord-0.5; if (dot(d,d)>0.25) discard; gl_FragColor = vec4(0.62,0.72,0.95,vA); }' }));
    S.add(new THREE.Points(fg, fm));

    // actors
    const A = {}; for (const a of P.actors) { const o = quad(cardCanvas(a), 2.1); o.position.set(a.x, a.y, 0); A[a.id] = { a, o };
      const glow = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(TONES[a.tone] || TONES.exec), transparent: true, opacity: 0, depthTest: false }));
      const gm = new THREE.Mesh(keep(new THREE.PlaneGeometry(5.3, 2.5)), glow); gm.position.set(a.x, a.y, -0.5); S.add(gm); A[a.id].glow = glow; }

    // steps: a curve, a growing line, a packet, a label
    const steps = P.steps.map((s, i) => {
      const from = A[s.from].a, to = A[s.to || s.from].a, col = s.kind === 'bad' ? TONES.bad : (TONES[s.tone] || TONES[from.tone] || TONES.exec);
      const self = s.kind === 'self' || s.kind === 'kill' || s.from === s.to;
      const p0 = new THREE.Vector2(from.x, from.y), p1 = new THREE.Vector2(to.x, to.y), mid = p0.clone().add(p1).multiplyScalar(0.5);
      const d = p1.clone().sub(p0), nrm = new THREE.Vector2(-d.y, d.x).normalize().multiplyScalar(Math.min(3, d.length() * 0.18) * (i % 2 ? 1 : -1));
      const ctrl = mid.clone().add(nrm), curve = new THREE.QuadraticBezierCurve(p0, ctrl, p1), pts = curve.getPoints(64);
      let line = null; if (!self) { const lg = keep(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, p.y, -0.2))));
        const lm = keep(new THREE.LineBasicMaterial({ color: new THREE.Color(col), transparent: true, opacity: 0, depthTest: false })); line = new THREE.Line(lg, lm); S.add(line); }
      const pk = self ? null : quad(packetCanvas(s.packet || 'plain', col), 0.7); if (pk) pk.material.opacity = 0;
      const lab = quad(pillCanvas(s.label, col, i + 1), 0.62); lab.material.opacity = 0;
      const lp = self ? new THREE.Vector2(from.x, from.y + 1.75) : (Math.abs(to.y - from.y) < 1 ? new THREE.Vector2((from.x + to.x) / 2, Math.max(from.y, to.y) + 1.75 + (i % 2 ? 0.75 : 0)) : curve.getPoint(0.5).add(new THREE.Vector2(0, 0.3))); lab.position.set(lp.x, lp.y, 1);
      return { s, i, curve, line, pk, lab, col, self, from, to };
    });

    // the title card, for the first seconds
    const tc = document.createElement('canvas'); tc.width = 1600; tc.height = 260; { const g = tc.getContext('2d'); g.fillStyle = '#f4f1e8'; g.font = `700 92px ${SANS}`; g.textAlign = 'center'; g.fillText(P.title, 800, 110, 1560); g.fillStyle = '#ffc857'; g.font = `400 46px ${SANS}`; g.fillText(P.subtitle || '', 800, 200, 1560); }
    const title = quad(tc, 3.4);

    // camera shots: wide, or framing the two actors of the step under way
    const xs = P.actors.map((a) => a.x), ys = P.actors.map((a) => a.y);
    const wide = { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs) + 7, h: Math.max(...ys) - Math.min(...ys) + 5 };
    const shotOf = (st) => { const x0 = Math.min(st.from.x, st.to.x), x1 = Math.max(st.from.x, st.to.x), y0 = Math.min(st.from.y, st.to.y), y1 = Math.max(st.from.y, st.to.y);
      return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 + 0.4, w: Math.max(16, x1 - x0 + 9), h: Math.max(8.5, y1 - y0 + 6) }; };
    const T0 = P.titleSeconds ?? 3, END = P.seconds;

    function render(t, w, h) {
      R.setSize(w, h, false); fu.uT.value = t; fu.uS.value = h / 720;
      // which step: the one under way, or the last one done
      let cur = -1; for (const st of steps) if (t >= st.s.t0 - 0.3) cur = st.i;
      const lastEnd = steps.length ? steps[steps.length - 1].s.t1 : T0;
      let shot = wide;
      if (cur >= 0 && t < lastEnd + 0.5 && !P.stayWide) { const st = steps[cur], prev = cur > 0 ? shotOf(steps[cur - 1]) : wide, k = ease(span(t, st.s.t0 - 0.6, st.s.t0 + 0.2)), nx = shotOf(st);
        shot = { cx: mix(prev.cx, nx.cx, k), cy: mix(prev.cy, nx.cy, k), w: mix(prev.w, nx.w, k), h: mix(prev.h, nx.h, k) }; }
      if (t >= lastEnd + 0.5) { const k = ease(span(t, lastEnd + 0.5, lastEnd + 2)), b = shotOf(steps[steps.length - 1]); shot = { cx: mix(b.cx, wide.cx, k), cy: mix(b.cy, wide.cy, k), w: mix(b.w, wide.w, k), h: mix(b.h, wide.h, k) }; }
      if (t < T0) shot = wide;
      const asp = w / h; let vw = shot.w, vh = shot.h; if (vw / vh > asp) vh = vw / asp; else vw = vh * asp;
      cam.left = shot.cx - vw / 2; cam.right = shot.cx + vw / 2; cam.top = shot.cy + vh / 2; cam.bottom = shot.cy - vh / 2; cam.updateProjectionMatrix();
      // title
      const tk = 1 - span(t, T0 - 0.8, T0); title.material.opacity = tk; title.position.set(wide.cx, wide.cy, 2); title.scale.setScalar((vw * 0.82) / (3.4 * tc.width / tc.height));
      // actors: dim until first used, glow when active, fade if killed
      for (const id in A) { const { o, glow, a } = A[id]; let used = t < T0 ? 0.35 : 0.55, g = 0, killed = 0;
        for (const st of steps) { const on = st.from === a || st.to === a; if (!on) continue; if (t >= st.s.t0 - 0.3) used = 1;
          if (t >= st.s.t0 - 0.3 && t <= st.s.t1 + 0.3) g = Math.max(g, Math.sin(Math.PI * span(t, st.s.t0 - 0.3, st.s.t1 + 0.3)));
          if (st.s.kind === 'kill' && st.from === a) killed = Math.max(killed, span(t, st.s.t0, st.s.t1)); }
        o.material.opacity = used * (1 - 0.85 * killed); glow.opacity = 0.16 * g * (1 - killed); o.scale.setScalar(1 + 0.05 * g); }
      // steps
      for (const st of steps) { const { s } = st, k = span(t, s.t0, s.t1), seen = t >= s.t0 ? 1 : 0, active = t >= s.t0 - 0.3 && t <= s.t1 + 0.6;
        st.lab.material.opacity = seen * (active ? 1 : 0.0) * span(t, s.t0 - 0.3, s.t0);
        if (st.line) { const n = Math.floor(65 * ease(k)); st.line.geometry.setDrawRange(0, Math.max(0, n)); st.line.material.opacity = seen && active ? 0.95 * (1 - span(t, s.t1 + 0.2, s.t1 + 0.6)) : 0; }
        if (st.pk) { const e = ease(k), bad = s.kind === 'bad', stop = bad ? 0.82 : 1, p = st.curve.getPoint(Math.min(e, stop));
          const vis = t >= s.t0 && t <= s.t1 + 0.25 ? 1 : 0, br = bad ? span(t, mix(s.t0, s.t1, 0.82), s.t1) : 0;
          st.pk.position.set(p.x, p.y, 1.5); st.pk.material.opacity = vis * (1 - br); st.pk.rotation.z = bad ? br * 1.2 : 0; st.pk.scale.setScalar(1 + br * 0.8); }
      }
      R.render(S, cam);
    }
    return { render, dispose() { for (const x of trash) x.dispose?.(); R.dispose(); } };
  };
}
