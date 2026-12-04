// Token gate: a Google sign-in becomes one hour of AWS credentials.
// 0 to 1.5 s: from the wide shot (browser window left, far ring of AWS doors right) the camera lands on the window and
// the sign-in button is pressed. 1.5 to 5 s: a card drops in, "ID token (JWT)", with sub, aud and exp as placeholder bars,
// and is stamped "signed by Google". 5 to 8 s: a gate draws itself, "STS · AssumeRoleWithWebIdentity", and the card
// flies to it. 8 to 11 s: inside the gate a lock checks two fields in turn (aud = this site, sub = you), each tumbler turns
// and the lock opens. 11 to 14 s: a second card comes back, "credentials", values never shown, with a ring timer at 60:00
// ticking down in real time. 14 to 15 s: the camera pulls out; a thin solid amber path now joins window and AWS.
// A lab scene (see ../harness.js for the contract). Every frame is a pure function of t; nothing random. Apache-2.0.
export const meta = {
  id: 'dd-token-gate',
  title: 'Your Google sign-in is the key',
  beat: 'Google signs an ID token for the page; AWS STS checks two of its fields against the trust policy, this site and you, and hands back credentials that last one hour.',
  seconds: 15,
  sources: [
    { title: 'Google Identity Services: overview', url: 'https://developers.google.com/identity/gsi/web/guides/overview' },
    { title: 'OpenID Connect Core 1.0', url: 'https://openid.net/specs/openid-connect-core-1_0.html' },
    { title: 'AWS STS API reference: AssumeRoleWithWebIdentity', url: 'https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRoleWithWebIdentity.html' },
    { title: 'Site__Platform__AWS fact sheet, block a (app.js:156-163; bootstrap.yaml:24-34)', url: 'https://github.com/SovereignWebsite/Site__Platform__AWS' },
  ],
};

// Everything a later film may change. Labels are labels: no field ever carries a value.
export const params = {
  badge: 'LIVE',
  signIn: 'Sign in with Google',
  tokenTitle: 'ID token (JWT)',
  tokenNote: 'signed by Google',
  tokenFields: [{ label: 'sub', bar: 2.6 }, { label: 'aud', bar: 2.2 }, { label: 'exp', bar: 1.4 }],
  gateLabel: 'STS · AssumeRoleWithWebIdentity',
  // checked in this order; field names the token row each tumbler reads; the first tumbler sits at the bottom of the lock
  tumblers: [{ field: 'aud', label: 'aud = this site' }, { field: 'sub', label: 'sub = you' }],
  credTitle: 'credentials',
  credFields: [{ label: 'AccessKeyId', bar: 1.5 }, { label: 'SecretAccessKey', bar: 2.0 }, { label: 'SessionToken', bar: 2.0 }],
  credNote: 'lasts 1 hour',
  timerSeconds: 3600, // what the ring starts at (60:00)
  timerBurn: 0, // 0 = real time (the ring ticks down a few seconds); above 0, seconds burned by the scene's end as a time-lapse
  textFloor: 24, // px at 1280x720: any text smaller than this on screen is dropped (faded out), never shrunk
  awsLabel: 'AWS',
  protocol: 'OpenID Connect, on OAuth 2.0',
  times: { zoomIn: 0.3, click: 1.15, drop: 1.5, rows: 2.4, signed: 3.9, gate: 5.6, fly: 5.6, land: 7.4, check: [8.5, 9.5], open: 10.4,
    consume: 10.8, emerge: 11.1, timer: 11.8, home: 13.0, homed: 13.9, out: 14.0, still: 12.6 },
};

const INK = 0xf4f1e8, AMBER = 0xffc857, NAVY = 0x0b1420;
const SANS = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif', MONO = '"JetBrains Mono", ui-monospace, "DejaVu Sans Mono", monospace';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const span = (t, a, b) => clamp((t - a) / (b - a));
const ease = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const outBack = (x) => { x = clamp(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const rgb = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

// Shapes as point lists.
const rrect = (cx, cy, w, h, r) => { const p = [], k = 6, x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  const arc = (ax, ay, a0) => { for (let i = 0; i <= k; i++) { const a = a0 + (i / k) * Math.PI / 2; p.push([ax + r * Math.cos(a), ay + r * Math.sin(a)]); } };
  arc(x1 - r, y1 - r, 0); arc(x0 + r, y1 - r, Math.PI / 2); arc(x0 + r, y0 + r, Math.PI); arc(x1 - r, y0 + r, 1.5 * Math.PI); return p; };
const circle = (cx, cy, r, n = 48, a0 = 0, dir = 1, open = false) => { const p = []; const m = open ? n + 1 : n; for (let i = 0; i < m; i++) { const a = a0 + dir * (i / n) * Math.PI * 2; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };

// Where things stand. Landscape: window left, gate, ring right. Portrait: the same, top to bottom. Shots are boxes
// (centre x, centre y, width, height) the camera fits into the frame above the caption band.
const LAYOUT = {
  L: { win: [-11, 0], gate: [3.5, 0], ring: [12.5, 0], dock: [-3.4, 0.3], cred: [-4.75, 0.3], credHome: [-11, -0.4], credScale: 0.74, bump: [0, 1.1],
    pathA: [[-0.4, 0], [-7.5, 0]], pathB: [[7.4, 0], [9.25, 0]], door: Math.PI,
    shots: { wide: [0.4, 0.2, 30.6, 7.2], win: [-11, 0, 7.6, 5.6], travel: [-3.5, 0.25, 22.4, 6.2], gate: [0.8, -0.05, 13.8, 6.8], cred: [-2.8, 0.15, 12.8, 4.8] } },
  P: { win: [0, 8.6], gate: [0, -1.2], ring: [0, -9.6], dock: [0, 4.1], cred: [0, 4.5], credHome: [0, 8.2], credScale: 0.74, bump: [1.0, 0],
    pathA: [[0, 2.05], [0, 6.1]], pathB: [[0, -3.7], [0, -6.35]], door: Math.PI / 2,
    shots: { wide: [0, -0.75, 8.6, 24.4], win: [0, 8.6, 7.6, 5.6], travel: [0, 3.7, 8.4, 15.4], gate: [0, 0.7, 8.4, 10.5], cred: [0, 3.9, 6.6, 6.4] } },
};
const FOCUS = { wide: { win: 1, token: 1, gate: 1, ring: 1, cred: 1, path: 1 }, win: { win: 1, token: 1 }, travel: { win: 1, token: 1, gate: 1, cred: 1, path: 1 },
  gate: { gate: 1, token: 1 }, cred: { cred: 1 } };
const TAGS = ['win', 'token', 'gate', 'ring', 'cred', 'path'];

export async function create({ canvas, THREE, reduced }) {
  const P = params, T = P.times;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(1); renderer.autoClear = false; renderer.setClearColor(NAVY, 1);
  const world = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50); cam.position.z = 10;
  const ui = new THREE.Scene(), uiCam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10); uiCam.position.z = 5;
  const trash = [], items = [], keep = (x) => { trash.push(x); return x; };
  const UW = { value: 0.02 }; let order = 0;

  // One stroke: a ribbon whose half-width is a uniform, so lines stay the same weight on screen as the camera moves.
  const strokeMat = (color, k = 1) => keep(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uC: { value: new THREE.Vector3(...rgb(color)) }, uA: { value: 1 }, uW: UW, uK: { value: k }, uDraw: { value: 1 } },
    vertexShader: 'attribute vec2 aN; attribute float aD; uniform float uW, uK; varying float vD; void main(){ vD = aD; vec3 p = position + vec3(aN * uW * uK, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 uC; uniform float uA, uDraw; varying float vD; void main(){ if (vD > uDraw + 1e-4) discard; gl_FragColor = vec4(uC, uA); }' }));
  const strokeGeo = (pts, closed) => { const n = pts.length, pos = [], nr = [], dd = [], idx = [], L = [0];
    for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = L[n - 1] + (closed ? Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) : 0) || 1;
    const nrm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    const vert = (i, d) => { const p = pts[i], pr = closed ? pts[(i - 1 + n) % n] : (i > 0 ? pts[i - 1] : null), nx = closed ? pts[(i + 1) % n] : (i < n - 1 ? pts[i + 1] : null);
      const t1 = pr ? nrm(p[0] - pr[0], p[1] - pr[1]) : null, t2 = nx ? nrm(nx[0] - p[0], nx[1] - p[1]) : null;
      let tg = t1 && t2 ? nrm(t1[0] + t2[0], t1[1] + t2[1]) : (t1 || t2); if (t1 && t2 && Math.hypot(t1[0] + t2[0], t1[1] + t2[1]) < 1e-3) tg = t1;
      const base = t1 || t2, m = Math.min(3, 1 / Math.max(0.33, (-tg[1]) * (-base[1]) + tg[0] * base[0]));
      pos.push(p[0], p[1], 0, p[0], p[1], 0); nr.push(-tg[1] * m, tg[0] * m, tg[1] * m, -tg[0] * m); dd.push(d, d); };
    for (let i = 0; i < n; i++) vert(i, L[i] / total); if (closed) vert(0, 1);
    const m = closed ? n + 1 : n; for (let i = 0; i < m - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(nr, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dd, 1)); g.setIndex(idx); return g; };
  const reg = (mesh, tag, a, layer, setter, orient) => { mesh.renderOrder = layer * 1000 + order++; mesh.frustumCulled = false; const it = { mesh, tag, a, g: null, orient, set: setter }; items.push(it); return it; };
  const stroke = (parent, pts, { closed = true, color = INK, tag, a = 1, layer = 1, k = 1, orient } = {}) => { const mat = strokeMat(color, k), mesh = new THREE.Mesh(strokeGeo(pts, closed), mat); parent.add(mesh);
    return reg(mesh, tag, a, layer, (o) => { mat.uniforms.uA.value = o; }, orient); };
  const fillMat = (color) => keep(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Vector3(...rgb(color)) }, uA: { value: 1 } },
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uC; uniform float uA; void main(){ gl_FragColor = vec4(uC, uA); }' }));
  const fill = (parent, pts, { color = NAVY, tag, a = 1, layer = 1, orient } = {}) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), mat = fillMat(color), mesh = new THREE.Mesh(keep(new THREE.ShapeGeometry(s)), mat); parent.add(mesh);
    return reg(mesh, tag, a, layer, (o) => { mat.uniforms.uA.value = o; }, orient); };
  // Hatched placeholder bar (design.md section 5): never a value, only a mono x-height bar with fine diagonal hatching.
  const hatchMat = () => keep(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Vector3(...rgb(INK)) }, uA: { value: 1 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec2 vP; void main(){ float d = fract((vP.x + vP.y) / 0.085); float l = 1.0 - smoothstep(0.22, 0.34, d); gl_FragColor = vec4(uC, uA * (0.06 + 0.2 * l)); }' }));
  const bar = (parent, x, y, w, h, opts) => { const mat = hatchMat(), mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h).translate(x + w / 2, y, 0)), mat); parent.add(mesh);
    const a = reg(mesh, opts.tag, 1, opts.layer, (o) => { mat.uniforms.uA.value = o; }, opts.orient), b = stroke(parent, rrect(x + w / 2, y, w, h, 0.04), { ...opts, a: 0.35, k: 0.6 }); return [a, b]; };
  // Text drawn once into a canvas at 128 px per em, placed by its anchor.
  const measure = document.createElement('canvas').getContext('2d');
  const textWidth = (str, em, { mono = false, weight = 400 } = {}) => { measure.font = `${weight} 128px ${mono ? MONO : SANS}`; return measure.measureText(str).width / 128 * em; };
  const textTex = (str, { mono = false, weight = 400, color = '#f4f1e8' } = {}, fixedW) => { const px = 128; measure.font = `${weight} ${px}px ${mono ? MONO : SANS}`;
    const tw = fixedW || measure.measureText(str).width, c = document.createElement('canvas'); c.width = Math.ceil(tw + px * 0.3); c.height = Math.ceil(px * 1.4);
    const x = c.getContext('2d'), draw = (s) => { x.clearRect(0, 0, c.width, c.height); x.font = `${weight} ${px}px ${mono ? MONO : SANS}`; x.fillStyle = color; x.textBaseline = 'middle'; x.textAlign = fixedW ? 'center' : 'left'; x.fillText(s, fixedW ? c.width / 2 : px * 0.15, c.height * 0.53); };
    draw(str); const tx = keep(new THREE.CanvasTexture(c)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.generateMipmaps = true; return { tx, c, tw, draw }; };
  const text = (parent, str, em, x, y, { align = 'left', tag, a = 1, layer = 1, orient, fixed, ...o } = {}) => {
    const fw = fixed ? textWidth('0'.repeat(fixed), 1, o) * 128 : 0, { tx, c, tw, draw } = textTex(str, o, fw), s = em / 128, w = c.width * s, h = c.height * s;
    const ox = align === 'left' ? w / 2 - 0.15 * em : align === 'right' ? -w / 2 + 0.15 * em : 0;
    const mat = keep(new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h).translate(ox, 0, 0)), mat); mesh.position.set(x, y, 0); parent.add(mesh);
    const it = reg(mesh, tag, a, layer, (op) => { mat.opacity = op; }, orient); it.em = em; it.width = tw * s; it.redraw = (s2) => { draw(s2); tx.needsUpdate = true; }; return it; };
  const group = (parent = world) => { const g = new THREE.Group(); parent.add(g); return g; };
  const setG = (list, g) => { for (const it of [list].flat(3)) if (it) it.g = g; };

  // Ground: navy gradient and a faint dot grid that moves at 0.6 of the blocks (parallax), drawn in screen space.
  const bgU = { uRes: { value: new THREE.Vector2(1280, 720) }, uC: { value: new THREE.Vector2() }, uPPU: { value: 40 } };
  const bgScene = new THREE.Scene(), bgCam = new THREE.Camera();
  bgScene.add(new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), keep(new THREE.ShaderMaterial({ uniforms: bgU, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform vec2 uRes, uC; uniform float uPPU;
      void main(){ vec2 q = gl_FragCoord.xy / uRes - 0.5; q.x *= uRes.x / uRes.y; float r = length(q * vec2(0.8, 1.0));
        vec3 c = mix(vec3(0.071, 0.149, 0.227), vec3(0.043, 0.078, 0.125), smoothstep(0.05, 0.85, r));
        vec2 g = (gl_FragCoord.xy - uRes * 0.5) / uPPU + uC; vec2 f = abs(fract(g) - 0.5) * uPPU; float d = length(f);
        float s = clamp(uRes.y / 720.0, 0.8, 2.0); c = mix(c, vec3(0.957, 0.945, 0.91), 0.13 * (1.0 - smoothstep(0.9 * s, 1.8 * s, d)));
        gl_FragColor = vec4(c, 1.0); }` }))));

  // The browser window.
  const gWin = group(); const winO = { tag: 'win' };
  const win = { frame: stroke(gWin, rrect(0, 0, 7, 5, 0.16), winO), lit: fill(gWin, rrect(0, 0, 7, 5, 0.16), { ...winO, color: AMBER, a: 0, layer: 0 }) };
  stroke(gWin, [[-3.5, 1.9], [3.5, 1.9]], { ...winO, closed: false });
  for (let i = 0; i < 3; i++) stroke(gWin, circle(-3.1 + i * 0.32, 2.2, 0.085, 16), { ...winO, a: 0.7 });
  stroke(gWin, rrect(0.7, 2.2, 4.6, 0.34, 0.08), { ...winO, a: 0.5 }); bar(gWin, -1.3, 2.2, 2.2, 0.14, winO);
  stroke(gWin, [[-2.6, 1.2], [0.6, 1.2]], { ...winO, closed: false, a: 0.35 }); stroke(gWin, [[-2.6, 0.85], [-0.6, 0.85]], { ...winO, closed: false, a: 0.35 });
  const btn = { fill: fill(gWin, rrect(0, -0.35, 3.9, 0.78, 0.14), { ...winO, color: AMBER, a: 0 }), frame: stroke(gWin, rrect(0, -0.35, 3.9, 0.78, 0.14), winO),
    label: text(gWin, P.signIn, 0.36, 0, -0.35, { ...winO, align: 'center' }) };
  const gPulse = group(gWin); gPulse.position.set(0, -0.35, 0); const pulse = stroke(gPulse, circle(0, 0, 1, 64), { ...winO, color: AMBER, a: 0, layer: 0 });

  // The ring of AWS doors. The door facing the window opens at the end (one per layout).
  const gRing = group(); const ringO = { tag: 'ring' }, R = 2.8, doors = [];
  stroke(gRing, circle(0, 0, R, 96), { ...ringO, a: 0.25, layer: 0 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = R * Math.cos(a), y = R * Math.sin(a);
    fill(gRing, rrect(x, y, 0.62, 0.9, 0.08), { ...ringO, color: NAVY, layer: 1 }); doors.push({ a, lit: fill(gRing, rrect(x, y, 0.62, 0.9, 0.08), { ...ringO, color: AMBER, a: 0, layer: 1 }), frame: stroke(gRing, rrect(x, y, 0.62, 0.9, 0.08), ringO) }); }
  text(gRing, P.awsLabel, 0.8, 0, 0, { ...ringO, align: 'center', weight: 600 });
  const wedge = {}; for (const o of ['L', 'P']) { const a = LAYOUT[o].door, c = Math.cos(a), s = Math.sin(a), px = -s, py = c, x0 = (R + 0.48) * c, y0 = (R + 0.48) * s, x1 = (R + 1.5) * c, y1 = (R + 1.5) * s;
    wedge[o] = fill(gRing, [[x0 + px * 0.3, y0 + py * 0.3], [x1 + px * 0.75, y1 + py * 0.75], [x1 - px * 0.75, y1 - py * 0.75], [x0 - px * 0.3, y0 - py * 0.3]], { ...ringO, color: AMBER, a: 0, layer: 0, orient: o }); }

  // The gate, with its lock and two tumblers. The first tumbler checked sits at the bottom, so neither check crosses the other.
  const gGate = group(); const gateO = { tag: 'gate' }, LOCK = [-1.9, -0.45], TY = [-0.55, 0.55];
  const gate = { frame: stroke(gGate, rrect(0, 0, 7.8, 5, 0.16), gateO), label: text(gGate, P.gateLabel, 0.34, 0, 2.85, { ...gateO, align: 'center', mono: true }) };
  const gLock = group(gGate); gLock.position.set(LOCK[0], LOCK[1], 0);
  const lock = { lit: fill(gLock, rrect(0, 0, 2.2, 2.6, 0.2), { ...gateO, color: AMBER, a: 0 }), body: stroke(gLock, rrect(0, 0, 2.2, 2.6, 0.2), gateO) };
  const gShackle = group(gLock); const shPts = [[-0.58, 1.3]]; for (let i = 0; i <= 16; i++) { const a = Math.PI - (i / 16) * Math.PI; shPts.push([0.58 * Math.cos(a), 1.75 + 0.58 * Math.sin(a)]); } shPts.push([0.58, 1.3]);
  lock.shackle = stroke(gShackle, shPts, { ...gateO, closed: false, layer: 0 });
  const tum = P.tumblers.map((tb, i) => { const g = group(gLock); g.position.set(0, TY[i], 0); const r = group(g);
    const o = { lit: fill(g, circle(0, 0, 0.42, 40), { ...gateO, color: AMBER, a: 0 }), ring: stroke(g, circle(0, 0, 0.42, 40), gateO), slot: stroke(r, [[0, -0.27], [0, 0.27]], { ...gateO, closed: false, k: 1.6 }),
      pin: stroke(r, circle(0, 0.27, 0.06, 12), gateO), label: text(gGate, tb.label, 0.34, LOCK[0] + 1.5, LOCK[1] + TY[i], { ...gateO, mono: true }), rot: r, field: tb.field };
    const tx = LOCK[0] + 1.5 + o.label.width + 0.35, ty = LOCK[1] + TY[i]; o.tick = stroke(gGate, [[tx - 0.17, ty + 0.01], [tx - 0.04, ty - 0.13], [tx + 0.2, ty + 0.17]], { ...gateO, closed: false, color: AMBER, k: 1.5, a: 0 }); return o; });

  // The ID token card.
  const gTok = group(); const tokO = { tag: 'token', layer: 3 }, TW = 4.8, TH = 3.2, ROWY = [0.05, -0.55, -1.15];
  fill(gTok, rrect(0, 0, TW, TH, 0.16), { ...tokO, color: NAVY }); const tokFrame = stroke(gTok, rrect(0, 0, TW, TH, 0.16), tokO);
  text(gTok, P.tokenTitle, 0.42, -2.1, 1.1, { ...tokO, weight: 600 });
  const tokNote = text(gTok, P.tokenNote, 0.34, -2.1, 0.6, { ...tokO, a: 0.75 });
  const gSeal = group(gTok); gSeal.position.set(1.8, 1.0, 0);
  const seal = [fill(gSeal, circle(0, 0, 0.3, 36), { ...tokO, color: AMBER, a: 0.12 }), stroke(gSeal, circle(0, 0, 0.3, 36), tokO), stroke(gSeal, [[-0.13, 0.0], [-0.03, -0.11], [0.15, 0.12]], { ...tokO, closed: false, k: 1.4 })];
  const tokRows = P.tokenFields.map((f, i) => { const g = group(gTok); return { g, f, y: ROWY[i], items: [text(g, f.label, 0.36, -2.1, ROWY[i], { ...tokO, mono: true }), bar(g, -1.1, ROWY[i], f.bar, 0.2, tokO)] }; });

  // The credentials card: rows and a ring timer, side by side in landscape, stacked in portrait.
  const makeCred = (o) => { const g = group(), co = { tag: 'cred', layer: 4, orient: o }, land = o === 'L', W = land ? 8.5 : 5.8, H = land ? 3.2 : 5.4;
    const x0 = -W / 2 + 0.35, top = H / 2 - 0.5, list = [fill(g, rrect(0, 0, W, H, 0.16), { ...co, color: NAVY }), stroke(g, rrect(0, 0, W, H, 0.16), co), text(g, P.credTitle, 0.42, x0, top, { ...co, weight: 600 })];
    list.push(text(g, P.credNote, 0.34, x0 + textWidth(P.credTitle, 0.42, { weight: 600 }) + 0.35, top - 0.01, { ...co, a: 0.75 }));
    const colW = Math.max(...P.credFields.map((f) => textWidth(f.label, 0.32, { mono: true })));
    P.credFields.forEach((f, i) => { const y = top - 0.8 - i * 0.66; list.push(text(g, f.label, 0.32, x0, y, { ...co, mono: true }), bar(g, x0 + colW + 0.3, y, f.bar, 0.18, co)); });
    const tc = land ? [W / 2 - 0.35 - 1.15, -0.1] : [0, -H / 2 + 0.2 + 1.15];
    list.push(stroke(g, circle(tc[0], tc[1], 1.15, 96), { ...co, a: 0.22, k: 2.4 }));
    const arc = stroke(g, circle(tc[0], tc[1], 1.15, 120, Math.PI / 2, -1, true), { ...co, closed: false, color: AMBER, k: 2.4 });
    const digits = text(g, '60:00', 0.6, tc[0], tc[1], { ...co, align: 'center', mono: true, weight: 600, fixed: 5 });
    setG(list, null); return { g, arc, digits, all: [...list, arc, digits], last: '' }; };
  const cred = { L: makeCred('L'), P: makeCred('P') };

  // The path that is left behind: window to gate, gate to the ring's door.
  const path = {}; for (const o of ['L', 'P']) { const Lo = LAYOUT[o]; path[o] = [stroke(world, Lo.pathA, { tag: 'path', closed: false, color: AMBER, k: 1.1, layer: 0, orient: o }), stroke(world, Lo.pathB, { tag: 'path', closed: false, color: AMBER, k: 1.1, layer: 0, orient: o })]; }

  // The connector from a token row to the tumbler that reads it (drawn on, one at a time).
  const conn = {}; for (const o of ['L', 'P']) { const Lo = LAYOUT[o]; conn[o] = P.tumblers.map((tb, i) => { const ri = P.tokenFields.findIndex((f) => f.label === tb.field), row = tokRows[Math.max(0, ri)];
    const ty = Lo.gate[1] + LOCK[1] + TY[i], tl = [Lo.gate[0] + LOCK[0] - 0.46, ty]; let pts;
    if (o === 'L') pts = [[Lo.dock[0] - 1.1 + row.f.bar + 0.12, Lo.dock[1] + row.y], tl];
    else { const sx = Lo.dock[0] - TW / 2 + 0.2, sy = Lo.dock[1] + row.y, vx = Lo.dock[0] - TW / 2 - 0.45 - 0.25 * i; pts = [[sx, sy], [vx, sy], [vx, ty], tl]; }
    return stroke(world, pts, { tag: 'gate', closed: false, a: 0.7, layer: 2, orient: o, k: 0.9 }); }); }

  // The frame: badge top left, the protocol line during the gate. Built in pixels at 720p, scaled to the frame.
  const gUi = group(ui); const uiO = { tag: 'ui', layer: 9 };
  const bw = textWidth(P.badge, 26, { weight: 600 }) + 34; fill(gUi, rrect(bw / 2, -21, bw, 42, 21), { ...uiO, color: AMBER }); text(gUi, P.badge, 26, bw / 2, -21, { ...uiO, align: 'center', weight: 600, color: '#0b1420' });
  const proto = text(gGate, P.protocol, 0.36, 0, -2.95, { tag: 'gate', align: 'center', a: 0 }); // under the gate, above the caption band

  // Groups whose alpha moves as a whole.
  const GA = { tok: { a: 0 }, gate: { a: 0 }, credL: { a: 0 }, credP: { a: 0 } };
  for (const it of items) { if (it.tag === 'token') it.g = GA.tok; if (it.tag === 'gate' && !it.orient) it.g = GA.gate; }
  setG(cred.L.all, GA.credL); setG(cred.P.all, GA.credP);

  const fitPPU = (b, w, h) => Math.min((w * 0.9) / b[2], (h * 0.7) / b[3]); // content sits between 8% and 78% of the height: the bottom 20% is for captions
  const MOVES = [[T.zoomIn, T.zoomIn + 0.8, 'wide', 'win'], [5.2, 6.0, 'win', 'travel'], [7.5, 8.3, 'travel', 'gate'], [11.0, 11.8, 'gate', 'cred'], [T.home, T.home + 0.9, 'cred', 'travel'], [T.out, T.out + 0.8, 'travel', 'wide']];
  let W = 0, H = 0;

  function render(t0, w, h) {
    const t = reduced ? T.still : t0, o = w >= h ? 'L' : 'P', Lo = LAYOUT[o];
    if (w !== W || h !== H) { W = w; H = h; renderer.setSize(w, h, false); }
    // Camera: which move we are in, eased; focus weights ride the same ease.
    let from = 'wide', to = 'wide', k = 0; for (const [a, b, f, g] of MOVES) { if (t >= a) { from = f; to = g; k = ease(span(t, a, b)); } }
    const A = Lo.shots[from], B = Lo.shots[to], pa = fitPPU(A, w, h), pb = fitPPU(B, w, h), ppu = Math.exp(mix(Math.log(pa), Math.log(pb), k));
    const cx = mix(A[0], B[0], k), cy = mix(A[1], B[1], k) - (0.07 * h) / ppu;
    cam.left = -w / 2 / ppu; cam.right = w / 2 / ppu; cam.top = h / 2 / ppu; cam.bottom = -h / 2 / ppu; cam.position.set(cx, cy, 10); cam.updateProjectionMatrix();
    UW.value = (Math.max(1.1, 1.25 * Math.min(w, h) / 720)) / ppu;
    const pWide = fitPPU(Lo.shots.wide, w, h); bgU.uRes.value.set(w, h); bgU.uPPU.value = 1.1 * pWide * Math.pow(ppu / pWide, 0.6); bgU.uC.value.set(cx * 0.6 / 1.1, cy * 0.6 / 1.1);
    const tagA = { ui: 1 }; for (const tg of TAGS) { const wv = mix(FOCUS[from][tg] || 0, FOCUS[to][tg] || 0, k); tagA[tg] = 0.25 + 0.75 * wv; }
    if (o === 'P') tagA.ring = mix(FOCUS[from].ring || 0, FOCUS[to].ring || 0, k); // portrait: the ring would sit in the caption band, so it only shows in the wide shot

    // Placement.
    gWin.position.set(...Lo.win, 0); gGate.position.set(...Lo.gate, 0); gRing.position.set(...Lo.ring, 0);
    // The click.
    const press = span(t, T.click, T.click + 0.15) * (1 - span(t, T.click + 0.35, T.click + 0.9));
    btn.fill.a = 0.16 * press; const pk = span(t, T.click, T.click + 0.6); gPulse.scale.setScalar(0.4 + 1.6 * ease(pk)); pulse.a = pk > 0 && pk < 1 ? 0.55 * (1 - pk) : 0;
    btn.label.a = btn.frame.a = 1 - 0.6 * span(t, T.drop, T.drop + 0.4);

    // The token card: drop, rows, stamp, flight, check, consumed by the lock.
    const winSpot = [Lo.win[0], Lo.win[1] - 0.35], lockW = [Lo.gate[0] + LOCK[0], Lo.gate[1] + LOCK[1]];
    const kd = span(t, T.drop, T.drop + 0.6), kf = ease(span(t, T.fly, T.land)), kc = ease(span(t, T.consume, T.consume + 0.45));
    let tx = mix(winSpot[0], Lo.dock[0], kf) + Lo.bump[0] * Math.sin(Math.PI * kf), ty = mix(winSpot[1] + 2.6 * (1 - outBack(kd)), Lo.dock[1], kf) + Lo.bump[1] * Math.sin(Math.PI * kf);
    tx = mix(tx, lockW[0], kc); ty = mix(ty, lockW[1], kc);
    gTok.position.set(tx, ty, 0); gTok.rotation.z = 0.07 * Math.sin(Math.PI * kf) * (o === 'L' ? -1 : 1); gTok.scale.setScalar(mix(1, 0.15, kc));
    GA.tok.a = clamp(kd * 2.5) * (1 - span(t, T.consume + 0.2, T.consume + 0.45));
    tokRows.forEach((r, i) => { const a = ease(span(t, T.rows + 0.45 * i, T.rows + 0.45 * i + 0.35)); r.g.position.x = -0.25 * (1 - a); for (const it of r.items.flat()) it.a = it.a0 === undefined ? (it.a0 = it.a) * a : it.a0 * a; });
    const ks = span(t, T.signed, T.signed + 0.35); gSeal.scale.setScalar(mix(1.8, 1, ease(ks))); for (const it of seal) it.a = (it.a0 ?? (it.a0 = it.a)) * ks; tokNote.a = 0.75 * ks;

    // The gate draws itself, then checks.
    GA.gate.a = clamp(span(t, T.gate, T.gate + 0.3) * 1.5); const kg = ease(span(t, T.gate, T.gate + 0.7));
    gate.frame.mesh.material.uniforms.uDraw.value = kg; lock.body.mesh.material.uniforms.uDraw.value = kg; gate.label.a = span(t, T.gate + 0.3, T.gate + 0.7);
    const kOpen = span(t, T.open, T.open + 0.35); gShackle.position.y = 0.42 * outBack(kOpen); lock.lit.a = 0.12 * kOpen;
    tum.forEach((tb, i) => { const c0 = T.check[i], kt = ease(span(t, c0 + 0.35, c0 + 0.85)); tb.rot.rotation.z = -Math.PI / 2 * kt; tb.lit.a = 0.14 * kt;
      tb.tick.a = span(t, c0 + 0.8, c0 + 0.95); tb.tick.mesh.material.uniforms.uDraw.value = span(t, c0 + 0.8, c0 + 1.0); tb.label.a = 0.55 + 0.45 * span(t, c0, c0 + 0.3);
      for (const oo of ['L', 'P']) { const cn = conn[oo][i]; cn.mesh.material.uniforms.uDraw.value = ease(span(t, c0, c0 + 0.35)); cn.a = oo === o ? 0.75 * span(t, c0, c0 + 0.05) * (1 - span(t, c0 + 1.0, c0 + 1.3)) : 0; } });

    // The credentials card: out of the lock, held so the timer reads, then home to the window.
    for (const oo of ['L', 'P']) { const C = cred[oo], ke = ease(span(t, T.emerge, T.emerge + 0.6)), kh = ease(span(t, T.home, T.homed)), on = oo === o;
      const x = mix(mix(lockW[0], Lo.cred[0], ke), Lo.credHome[0], kh), y = mix(mix(lockW[1], Lo.cred[1], ke), Lo.credHome[1], kh);
      C.g.position.set(x, y, 0); C.g.scale.setScalar(mix(mix(0.15, 1, ke), Lo.credScale, kh)); GA['cred' + oo].a = on ? clamp(ke * 2) : 0;
      const burn = P.timerBurn > 0 ? P.timerBurn * Math.pow(span(t, T.timer, meta.seconds), 1.15) : Math.max(0, t - T.timer), rem = Math.max(0, P.timerSeconds - burn);
      C.arc.mesh.material.uniforms.uDraw.value = rem / P.timerSeconds;
      const s = `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(Math.floor(rem % 60)).padStart(2, '0')}`; if (on && s !== C.last) { C.last = s; C.digits.redraw(s); } }

    // What is left behind.
    const kA = ease(span(t, T.home + 0.05, T.homed)), kB = ease(span(t, T.out + 0.3, T.out + 0.85)), kDoor = span(t, T.out + 0.5, T.out + 0.95);
    for (const oo of ['L', 'P']) { path[oo][0].mesh.material.uniforms.uDraw.value = kA; path[oo][1].mesh.material.uniforms.uDraw.value = kB; path[oo][0].a = path[oo][1].a = oo === o ? 1 : 0; wedge[oo].a = oo === o ? 0.12 * kDoor : 0; }
    for (const d of doors) d.lit.a = Math.abs(Math.atan2(Math.sin(d.a - Lo.door), Math.cos(d.a - Lo.door))) < 0.01 ? 0.12 * kDoor : 0;
    win.lit.a = 0.08 * span(t, T.homed, T.homed + 0.4);

    // The frame.
    const s = Math.min(w, h) / 720; uiCam.right = w; uiCam.bottom = -h; uiCam.updateProjectionMatrix();
    gUi.position.set(Math.round(0.05 * w), -Math.round(0.05 * h), 0); gUi.scale.setScalar(s);
    proto.a = reduced ? 0.85 : 0.85 * span(t, T.land + 0.9, T.land + 1.4) * (1 - span(t, 10.9, 11.4));

    world.updateMatrixWorld(); const px720 = (ppu * 720) / Math.min(w, h), ws = new THREE.Vector3();
    for (const it of items) { let op = it.orient && it.orient !== o ? 0 : it.a * (it.g ? it.g.a : 1) * (tagA[it.tag] ?? 1);
      if (it.em && it.tag !== 'ui' && op > 0.003) { it.mesh.getWorldScale(ws); op *= span(it.em * ws.y * px720, P.textFloor - 1.5, P.textFloor + 1); } // drop words, never shrink them
      it.mesh.visible = op > 0.003; it.set(op); }
    renderer.clear(); renderer.render(bgScene, bgCam); renderer.render(world, cam); renderer.render(ui, uiCam);
  }
  return { render, dispose() { for (const x of trash) x.dispose(); renderer.dispose(); } };
}
