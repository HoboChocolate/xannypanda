// Ember's hut: three rooms themed on the red panda's Himalayan home.
// Every room returns its props plus a list of things that can be tapped.
import * as THREE from 'three';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, rough = .8, extra = {}) => new THREE.MeshStandardMaterial({color, roughness: rough, ...extra});
function mk(geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? std(mat) : mat);
  m.position.set(...pos); m.rotation.set(...rot); if (scale) m.scale.set(...scale); return m;
}
function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- shared textures ---------- */
const planks = (base, dark, n, rep) => tex(512, 512, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const px = i * w / n; x.fillStyle = `rgba(0,0,0,${rnd(0, .12)})`; x.fillRect(px, 0, w / n, h);
    x.fillStyle = dark; x.fillRect(px, 0, 3, h);
    x.strokeStyle = 'rgba(60,30,10,.15)'; x.lineWidth = 1.5;
    for (let k = 0; k < 5; k++) { x.beginPath(); const ox = px + rnd(8, w / n - 8); x.moveTo(ox, 0); x.bezierCurveTo(ox + rnd(-8, 8), h * .3, ox + rnd(-8, 8), h * .6, ox, h); x.stroke(); }
    if (Math.random() < .5) { x.fillStyle = 'rgba(70,35,15,.35)'; x.beginPath(); x.ellipse(px + w / n / 2, rnd(40, h - 40), 6, 10, 0, 0, 7); x.fill(); }
  }
}, rep);
function view(night) {
  return tex(512, 384, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    if (night) { g.addColorStop(0, '#0f1a3d'); g.addColorStop(1, '#3a3f78'); } else { g.addColorStop(0, '#8fc6ee'); g.addColorStop(1, '#e8f3f7'); }
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (night) {
      x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { x.globalAlpha = rnd(.4, 1); x.beginPath(); x.arc(rnd(0, w), rnd(0, h * .6), rnd(.6, 1.8), 0, 7); x.fill(); }
      x.globalAlpha = 1; x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(390, 80, 34, 0, 7); x.fill();
      x.fillStyle = night ? '#24305e' : ''; x.beginPath(); x.arc(405, 70, 30, 0, 7); x.fill();
    } else { x.fillStyle = '#fff'; [[90, 70], [300, 50], [420, 95]].forEach(([a, b]) => { x.globalAlpha = .9; x.beginPath(); x.ellipse(a, b, 40, 12, 0, 0, 7); x.fill(); }); x.globalAlpha = 1; }
    const peak = (pts, col, snow) => {
      x.fillStyle = col; x.beginPath(); x.moveTo(0, h); pts.forEach(([a, b]) => x.lineTo(a, b)); x.lineTo(w, h); x.fill();
      if (snow) { x.fillStyle = night ? '#c9d2f0' : '#fff'; pts.forEach(([a, b], i) => { if (b < h * .5 && i > 0 && i < pts.length - 1) { x.beginPath(); x.moveTo(a, b); x.lineTo(a - 28, b + 30); x.lineTo(a - 8, b + 24); x.lineTo(a + 4, b + 34); x.lineTo(a + 26, b + 28); x.fill(); } }); }
    };
    peak([[0, 230], [80, 150], [160, 210], [260, 90], [350, 190], [430, 120], [512, 200]], night ? '#4b5591' : '#a9bfd6', true);
    peak([[0, 300], [120, 240], [230, 290], [350, 230], [512, 290]], night ? '#2b3466' : '#6e9a7c');
    peak([[0, 350], [150, 320], [300, 345], [512, 320]], night ? '#1c2648' : '#4f7d57');
  });
}
const FLAGS = ['#3b7dd8', '#f4f1ea', '#d8442f', '#3c9a5f', '#f2c230'];

/* ---------- the hut shell, shared by all rooms ---------- */
function shell(g, {wall, floor, night}) {
  const W = 11, D = 7, H = 4.6, F = 13, WH = 7;
  if (floor.repeat) floor.repeat.y *= F / D;
  const fl = mk(new THREE.PlaneGeometry(W, F), std('#fff', .85, {map: floor}), [0, 0, F / 2 - D / 2], [-Math.PI / 2, 0, 0]); g.add(fl);
  const wm = std('#fff', .9, {map: wall}), wm2 = wm.clone(); wm2.map = wall.clone(); wm2.map.wrapS = THREE.RepeatWrapping; wm2.map.repeat.set(F / D, 1); wm2.map.needsUpdate = true;
  g.add(mk(new THREE.PlaneGeometry(W, WH), wm, [0, WH / 2, -D / 2]));
  g.add(mk(new THREE.PlaneGeometry(F, WH), wm2, [-W / 2, WH / 2, F / 2 - D / 2], [0, Math.PI / 2, 0]));
  g.add(mk(new THREE.PlaneGeometry(F, WH), wm2, [W / 2, WH / 2, F / 2 - D / 2], [0, -Math.PI / 2, 0]));
  for (let z = -D / 2 + 2; z < F - D / 2; z += 2.2) g.add(mk(new THREE.BoxGeometry(W, .28, .28), std('#6b4226', .8), [0, H + .4, z]));
  const beam = std('#6b4226', .8);
  g.add(mk(new THREE.BoxGeometry(W, .3, .3), beam, [0, H - .15, -D / 2 + .15]));
  for (const x of [-W / 2 + .15, W / 2 - .15]) g.add(mk(new THREE.BoxGeometry(.3, WH, .3), beam, [x, WH / 2, -D / 2 + .15]));
  g.add(mk(new THREE.BoxGeometry(W, .12, .12), beam, [0, .06, -D / 2 + .06]));
  // window with a mountain view
  const win = new THREE.Group(); win.position.set(0, 2.55, -D / 2 + .02);
  win.add(mk(new THREE.PlaneGeometry(2.6, 1.8), new THREE.MeshBasicMaterial({map: view(night)})));
  const fr = std('#7a4a26', .7);
  [[0, .95, 2.9, .2], [0, -.95, 3.1, .25], [-1.35, 0, .2, 2.1], [1.35, 0, .2, 2.1], [0, 0, .08, 1.8], [0, 0, 2.6, .08]].forEach(([x, y, w, h]) => win.add(mk(new THREE.BoxGeometry(w, h, .14), fr, [x, y, .05])));
  g.add(win);
  // prayer flags along the top of the back wall
  for (let i = 0; i < 16; i++) {
    const t = i / 15, x = -4.8 + 9.6 * t, y = 4.15 - Math.sin(t * Math.PI) * .45;
    g.add(mk(new THREE.PlaneGeometry(.42, .5), std(FLAGS[i % 5], .9, {side: THREE.DoubleSide}), [x, y - .28, -D / 2 + .08], [0, 0, rnd(-.06, .06)]));
  }
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(V3(-5 + 10 * t, 4.17 - Math.sin(t * Math.PI) * .45, -D / 2 + .07)); }
  g.add(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .015, 4), std('#8a6a50')));
  return win;
}
function rug(g, r, cols, pos = [0, .01, .4]) {
  const t = tex(512, 512, (x, w) => {
    cols.forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(256, 256, 256 * (1 - i / cols.length), 0, 7); x.fill(); });
    x.strokeStyle = 'rgba(255,240,220,.7)'; x.lineWidth = 6; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; x.beginPath(); x.arc(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200, 14, 0, 7); x.stroke(); }
  });
  g.add(mk(new THREE.CircleGeometry(r, 64), new THREE.MeshStandardMaterial({map: t, roughness: 1, transparent: true}), pos, [-Math.PI / 2, 0, 0]));
}
function table(g, x, z, w, d, h, col = '#8a5a34') {
  const m = std(col, .7), t = new THREE.Group(); t.position.set(x, 0, z);
  t.add(mk(new THREE.BoxGeometry(w, .1, d), m, [0, h, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.add(mk(new THREE.BoxGeometry(.1, h, .1), m, [sx * (w / 2 - .1), h / 2, sz * (d / 2 - .1)]));
  g.add(t); return t;
}
function bambooStalks(n, h, spread) {
  const b = new THREE.Group(), stalk = std('#7cb342', .5), node = std('#558b2f', .6), leaf = std('#6aa84f', .6, {side: THREE.DoubleSide});
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group(), hh = h * rnd(.75, 1.1);
    s.position.set(rnd(-spread, spread), 0, rnd(-spread, spread)); s.rotation.set(rnd(-.08, .08), 0, rnd(-.08, .08));
    s.add(mk(new THREE.CylinderGeometry(.045, .055, hh, 10), stalk, [0, hh / 2, 0]));
    for (let y = .3; y < hh; y += .35) s.add(mk(new THREE.CylinderGeometry(.06, .06, .04, 10), node, [0, y, 0]));
    for (let k = 0; k < 3; k++) { const l = mk(new THREE.PlaneGeometry(.08, .4), leaf, [0, hh - k * .25, 0], [rnd(-1, 1), rnd(0, 6), rnd(.6, 1.2)]); l.translateY(.2); s.add(l); }
    b.add(s);
  }
  return b;
}

/* ---------- Living Room ---------- */
function living() {
  const g = new THREE.Group(), items = [], tick = [];
  shell(g, {wall: planks('#c98d57', '#7a4a26', 7), floor: planks('#a8703f', '#6b4226', 9, [2, 2])});
  rug(g, 2.4, ['#b5341f', '#e0913a', '#2f7f86', '#f2d39a', '#b5341f']);
  // cushions
  for (const [x, c] of [[-3.3, '#d8442f'], [-2.5, '#2f7f86']]) g.add(mk(new THREE.SphereGeometry(.45, 24, 16), std(c, .9), [x, .2, -1.6], [0, 0, 0], [1, .42, 1]));
  // bookshelf
  const shelf = new THREE.Group(); shelf.position.set(-4.3, 0, -2.6);
  const wood = std('#7a4a26', .7);
  shelf.add(mk(new THREE.BoxGeometry(1.6, 2.4, .5), wood, [0, 1.2, 0]));
  const back = std('#4a2a16', .8); shelf.add(mk(new THREE.BoxGeometry(1.45, 2.25, .1), back, [0, 1.2, .2]));
  [.55, 1.25, 1.95].forEach(y => { shelf.add(mk(new THREE.BoxGeometry(1.45, .06, .45), wood, [0, y - .32, .25])); });
  ['#d8442f', '#f2c230', '#3b7dd8', '#3c9a5f', '#9c4fb3', '#e07a3a'].forEach((c, i) => {
    const row = i % 3, h = rnd(.4, .55); shelf.add(mk(new THREE.BoxGeometry(.13, h, .34), std(c, .6), [-.55 + Math.floor(i / 3) * .2 + row * .35, .55 + row * .7 - .3 + h / 2, .3], [0, 0, rnd(-.12, .12)]));
  });
  g.add(shelf); items.push({id: 'books', label: 'Story books', obj: shelf});
  // drum
  const drum = new THREE.Group(); drum.position.set(2.7, 0, .9);
  drum.add(mk(new THREE.CylinderGeometry(.42, .42, .6, 32), std('#c0392b', .5), [0, .3, 0]));
  drum.add(mk(new THREE.CylinderGeometry(.43, .43, .05, 32), std('#f2c230', .4, {metalness: .3}), [0, .05, 0]));
  drum.add(mk(new THREE.CylinderGeometry(.43, .43, .05, 32), std('#f2c230', .4, {metalness: .3}), [0, .57, 0]));
  drum.add(mk(new THREE.CylinderGeometry(.4, .4, .02, 32), std('#f5e6c8', .7), [0, .61, 0]));
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; drum.add(mk(new THREE.CylinderGeometry(.012, .012, .52, 4), std('#f5e6c8'), [Math.cos(a) * .425, .31, Math.sin(a) * .425], [0, 0, (k % 2 ? .5 : -.5)])); }
  g.add(drum); items.push({id: 'drum', label: 'Drum', obj: drum});
  // ball
  const ballT = tex(256, 128, (x, w, h) => { ['#f2c230', '#d8442f', '#3b7dd8', '#fff'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * w / 4, 0, w / 4, h); }); });
  const ball = mk(new THREE.SphereGeometry(.3, 32, 20), std('#fff', .4, {map: ballT}), [-1.9, .3, 1.7]);
  ball.userData.home = ball.position.clone(); g.add(ball); items.push({id: 'ball', label: 'Bouncy ball', obj: ball});
  // stove with a glowing fire
  const stove = new THREE.Group(); stove.position.set(3.9, 0, -2.6);
  stove.add(mk(new THREE.BoxGeometry(1.3, 1, .9), std('#8b5e3c', .95), [0, .5, 0]));
  stove.add(mk(new THREE.BoxGeometry(.6, .4, .05), std('#2a1a12'), [0, .45, .46]));
  const fire = mk(new THREE.SphereGeometry(.18, 16, 12), new THREE.MeshBasicMaterial({color: '#ffb347'}), [0, .4, .45], [0, 0, 0], [1.3, .9, .3]); stove.add(fire);
  stove.add(mk(new THREE.CylinderGeometry(.12, .12, 3.2, 12), std('#5a5a5a', .5, {metalness: .5}), [.3, 2.6, -.2]));
  const glow = new THREE.PointLight('#ff9a3c', 6, 6, 1.5); glow.position.set(0, .7, 1); stove.add(glow);
  tick.push(t => { const f = .8 + .2 * Math.sin(t * 13) * Math.sin(t * 7.3); fire.scale.set(1.3 * f, .9 * f, .3); glow.intensity = 5 + 3 * f; });
  g.add(stove); items.push({id: 'stove', label: 'Cozy stove', obj: stove});
  // bamboo in a pot
  const pot = new THREE.Group(); pot.position.set(4.4, 0, .3);
  pot.add(mk(new THREE.CylinderGeometry(.4, .3, .6, 20), std('#b5643a', .9), [0, .3, 0]));
  const bb = bambooStalks(4, 2.4, .15); bb.position.y = .5; pot.add(bb); g.add(pot);
  return {g, items, tick, spot: V3(0, 0, .4), name: 'Living Room'};
}

/* ---------- Bedroom ---------- */
function bedroom() {
  const g = new THREE.Group(), items = [], tick = [];
  shell(g, {wall: planks('#b98a6a', '#6e4630', 7), floor: planks('#9b6a42', '#5e3a22', 9, [2, 2]), night: true});
  rug(g, 2, ['#4b5591', '#f2d39a', '#7e57c2', '#f2d39a'], [.5, .01, .6]);
  // bed with a patchwork quilt
  const bed = new THREE.Group(); bed.position.set(-3, 0, -1.4); bed.rotation.y = .12;
  const wood = std('#6b4226', .7);
  bed.add(mk(new THREE.BoxGeometry(2.6, .45, 1.9), wood, [0, .25, 0]));
  bed.add(mk(new THREE.BoxGeometry(.18, 1.4, 2), wood, [-1.3, .7, 0]));
  bed.add(mk(new THREE.BoxGeometry(2.4, .25, 1.75), std('#fff4e6', .9), [.05, .58, 0]));
  const quilt = tex(256, 256, (x, w) => { const c = ['#e07a3a', '#3b7dd8', '#f2c230', '#d8442f', '#3c9a5f', '#f4f1ea']; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = c[(i * 2 + j * 3) % 6]; x.fillRect(i * w / 6, j * w / 6, w / 6, w / 6); } x.strokeStyle = '#fff8'; x.setLineDash([6, 5]); x.lineWidth = 3; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(i * w / 6, 0); x.lineTo(i * w / 6, w); x.moveTo(0, i * w / 6); x.lineTo(w, i * w / 6); x.stroke(); } });
  bed.add(mk(new THREE.BoxGeometry(1.7, .12, 1.85), std('#fff', .95, {map: quilt}), [.42, .74, 0]));
  bed.add(mk(new THREE.SphereGeometry(.4, 24, 16), std('#fff8ee', .9), [-.85, .82, 0], [0, 0, 0], [1, .38, 1.5]));
  g.add(bed); items.push({id: 'bed', label: 'Bed', obj: bed});
  // bedside lamp
  const lamp = new THREE.Group(); lamp.position.set(2.9, 0, -2.4);
  table(lamp, 0, 0, .8, .7, .7);
  lamp.add(mk(new THREE.CylinderGeometry(.08, .14, .45, 12), std('#c99a62', .6), [0, .97, 0]));
  const shade = mk(new THREE.CylinderGeometry(.2, .36, .4, 20, 1, true), new THREE.MeshStandardMaterial({color: '#ffe2a8', emissive: '#ffb84d', emissiveIntensity: 1, side: THREE.DoubleSide, roughness: .8}), [0, 1.35, 0]);
  lamp.add(shade); const ll = new THREE.PointLight('#ffc070', 8, 7, 1.6); ll.position.set(0, 1.3, .3); lamp.add(ll);
  lamp.userData.toggle = on => { ll.intensity = on ? 8 : 0; shade.material.emissiveIntensity = on ? 1 : .05; };
  g.add(lamp); items.push({id: 'lamp', label: 'Lamp', obj: lamp});
  // music box
  const mb = new THREE.Group(); mb.position.set(1.9, 0, 1.6);
  mb.add(mk(new THREE.BoxGeometry(.6, .35, .45), std('#9c4fb3', .5), [0, .18, 0]));
  mb.add(mk(new THREE.BoxGeometry(.64, .06, .49), std('#f2c230', .4, {metalness: .4}), [0, .38, 0]));
  const dancer = mk(new THREE.ConeGeometry(.08, .22, 12), std('#ff8fa3', .5), [0, .52, 0]); mb.add(dancer);
  mb.add(mk(new THREE.SphereGeometry(.05, 12, 8), std('#ffe0d0'), [0, .66, 0]));
  mb.userData.spin = 0; tick.push((t, dt) => { if (mb.userData.spin > 0) { mb.userData.spin -= dt; dancer.rotation.y += dt * 5; } });
  g.add(mb); items.push({id: 'musicbox', label: 'Music box', obj: mb});
  // window stars (the window itself is tappable)
  const wish = mk(new THREE.PlaneGeometry(2.6, 1.8), new THREE.MeshBasicMaterial({transparent: true, opacity: 0}), [0, 2.55, -3.44]);
  g.add(wish); items.push({id: 'stars', label: 'Wishing window', obj: wish});
  // a little tree to climb, red pandas love sleeping in trees
  const tree = new THREE.Group(); tree.position.set(4.4, 0, -.6);
  tree.add(mk(new THREE.CylinderGeometry(.22, .32, 3.6, 12), std('#6b4a32', .95), [0, 1.8, 0]));
  tree.add(mk(new THREE.CylinderGeometry(.09, .12, 1.4, 8), std('#6b4a32', .95), [-.5, 2.6, .1], [0, 0, 1.1]));
  for (const [x, y, z, s] of [[0, 3.8, 0, .9], [-.8, 3.1, .2, .6], [.4, 3.4, .3, .6]]) tree.add(mk(new THREE.IcosahedronGeometry(s, 1), std('#5f9e4f', .9, {flatShading: true}), [x, y, z]));
  g.add(tree);
  return {g, items, tick, spot: V3(.2, 0, .6), name: 'Bedroom', lamp};
}

/* ---------- Kitchen ---------- */
function kitchen() {
  const g = new THREE.Group(), items = [], tick = [];
  shell(g, {wall: planks('#d6a46e', '#8a5a34', 7), floor: tex(512, 512, (x, w) => { x.fillStyle = '#c9b79c'; x.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = `hsl(${30 + rnd(-6, 6)},${rnd(20, 30)}%,${rnd(58, 68)}%)`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }, [3, 2])});
  rug(g, 1.6, ['#2f7f86', '#f2d39a', '#d8442f'], [0, .01, .9]);
  const tb = table(g, -2.2, 1.1, 1.8, 1.1, .55, '#8a5a34');
  // apples
  const apples = new THREE.Group(); apples.position.set(-2.6, .6, 1.1);
  apples.add(mk(new THREE.SphereGeometry(.32, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#c99a62', .7, {side: THREE.DoubleSide}), [0, .2, 0]));
  for (const [x, z] of [[-.12, 0], [.12, .05], [0, -.12]]) {
    const a = mk(new THREE.SphereGeometry(.13, 20, 14), std('#d63a2f', .35), [x, .2, z]); a.scale.y = .9; apples.add(a);
    a.add(mk(new THREE.CylinderGeometry(.01, .01, .08, 5), std('#5a3a22'), [0, .14, 0]));
  }
  g.add(apples); items.push({id: 'apples', label: 'Apples', obj: apples, food: {color: '#d63a2f', r: .13}});
  // berries
  const berries = new THREE.Group(); berries.position.set(-1.7, .6, 1.2);
  berries.add(mk(new THREE.CylinderGeometry(.24, .18, .16, 16), std('#b0814f', .9), [0, .08, 0]));
  for (let i = 0; i < 14; i++) berries.add(mk(new THREE.SphereGeometry(.05, 10, 8), std(i % 3 ? '#4a3fa0' : '#c2185b', .3), [rnd(-.15, .15), .18 + rnd(0, .06), rnd(-.12, .12)]));
  g.add(berries); items.push({id: 'berries', label: 'Berries', obj: berries, food: {color: '#4a3fa0', r: .07}});
  // bamboo bundle
  const bam = new THREE.Group(); bam.position.set(-4.1, 0, -1.6);
  bam.add(mk(new THREE.CylinderGeometry(.45, .38, .5, 20), std('#b0814f', .95), [0, .25, 0]));
  const st = bambooStalks(6, 1.8, .18); st.position.y = .3; bam.add(st);
  g.add(bam); items.push({id: 'bamboo', label: 'Bamboo', obj: bam, food: {color: '#7cb342', r: .08, stick: true}});
  // clay hearth with a soup pot
  const hearth = new THREE.Group(); hearth.position.set(3.2, 0, -2.4);
  hearth.add(mk(new THREE.BoxGeometry(1.8, .9, 1.1), std('#b5643a', .95), [0, .45, 0]));
  hearth.add(mk(new THREE.BoxGeometry(.6, .35, .05), std('#2a1a12'), [0, .35, .56]));
  hearth.add(mk(new THREE.SphereGeometry(.12, 12, 8), new THREE.MeshBasicMaterial({color: '#ffb347'}), [0, .3, .55], [0, 0, 0], [1.6, .8, .2]));
  hearth.add(mk(new THREE.CylinderGeometry(.38, .32, .45, 24), std('#3d3d3d', .45, {metalness: .6}), [-.3, 1.12, 0]));
  hearth.add(mk(new THREE.CylinderGeometry(.34, .34, .02, 24), std('#e8a33d', .3), [-.3, 1.33, 0]));
  const steam = []; for (let i = 0; i < 6; i++) { const s = mk(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshBasicMaterial({color: '#fff', transparent: true, opacity: 0, depthWrite: false}), [-.3, 1.4, 0]); s.userData.o = i / 6; hearth.add(s); steam.push(s); }
  hearth.userData.puff = 0;
  tick.push((t, dt) => { const on = hearth.userData.puff > 0; if (on) hearth.userData.puff -= dt; steam.forEach(s => { const k = (t * .5 + s.userData.o) % 1; s.position.set(-.3 + Math.sin(k * 9 + s.userData.o * 20) * .1, 1.4 + k * 1.2, 0); s.scale.setScalar(.6 + k); s.material.opacity = on ? (1 - k) * .6 : Math.max(0, s.material.opacity - dt); }); });
  g.add(hearth); items.push({id: 'soup', label: 'Soup pot', obj: hearth});
  // kettle and cups on a shelf
  const shelf = new THREE.Group(); shelf.position.set(1.1, 0, -3.2);
  shelf.add(mk(new THREE.BoxGeometry(1.6, .08, .5), std('#7a4a26'), [0, 1.3, 0]));
  shelf.add(mk(new THREE.SphereGeometry(.22, 20, 14), std('#2f7f86', .35), [-.4, 1.52, 0], [0, 0, 0], [1, .85, 1]));
  shelf.add(mk(new THREE.CylinderGeometry(.03, .05, .25, 8), std('#2f7f86', .35), [-.15, 1.58, 0], [0, 0, -.9]));
  shelf.add(mk(new THREE.TorusGeometry(.12, .02, 8, 16, Math.PI), std('#2f7f86', .35), [-.4, 1.7, 0]));
  for (const x of [.2, .5]) shelf.add(mk(new THREE.CylinderGeometry(.09, .07, .14, 14), std('#f4f1ea', .4), [x, 1.41, 0]));
  table(shelf, 0, .05, 1.6, .5, 1.25, '#7a4a26');
  g.add(shelf); items.push({id: 'tea', label: 'Tea kettle', obj: shelf});
  // jars along the side wall
  ['#f2c230', '#d8442f', '#3c9a5f'].forEach((c, i) => g.add(mk(new THREE.CylinderGeometry(.16, .16, .36, 14), std(c, .3, {transparent: true, opacity: .85}), [4.6, .18, .2 + i * .45])));
  return {g, items, tick, spot: V3(.6, 0, .5), name: 'Kitchen'};
}

export const ROOM_ORDER = ['living', 'bedroom', 'kitchen'];
export function buildRooms() { return {living: living(), bedroom: bedroom(), kitchen: kitchen()}; }
