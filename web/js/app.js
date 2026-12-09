// XannyPanda game: scene, rooms, Ember, talking, and the side panels.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {DESIGNS, buildPanda, FUR_BRIGHT} from './panda.js';
import {buildRooms, ROOM_ORDER} from './rooms.js';
import {Brain, PRETEND} from './brain.js';

const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/* ---------- saved players (this browser only) ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
let players = store.get('xp.players', []), player = players.find(p => p.id === store.get('xp.current')) || null;
const save = () => { store.set('xp.players', players); store.set('xp.current', player?.id ?? null); };
const meters = () => player ? player.meters : {tummy: 70, energy: 80, fun: 60};

/* ---------- renderer and scene ---------- */
const stage = $('stage'), cv = $('c');
const renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#2a1d14');
const cam = new THREE.PerspectiveCamera(40, 1, .1, 60);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .35;
const hemi = new THREE.HemisphereLight('#fff4e0', '#6b4a32', 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1dc', 1.8); sun.position.set(4, 8, 6); scene.add(sun);

const ROOMS = buildRooms();
const LIGHT = {living: {h: 1.2, s: 1.8, fur: 1}, bedroom: {h: .75, s: 1.0, fur: .85}, kitchen: {h: 1.3, s: 1.9, fur: 1}};
for (const k of ROOM_ORDER) { ROOMS[k].g.visible = false; scene.add(ROOMS[k].g); }

const ember = buildPanda(DESIGNS.find(d => d.id === 'ember'));
ember.root.traverse(o => { if (o.userData.pid !== undefined) o.userData.panda = true; });
scene.add(ember.root);

const controls = new OrbitControls(cam, cv);
Object.assign(controls, {enableDamping: true, enablePan: false, minDistance: 4.5, maxDistance: 10.5, minPolarAngle: .95, maxPolarAngle: 1.52, minAzimuthAngle: -.6, maxAzimuthAngle: .6});
function resetCam() { cam.position.set(0, 2.3, 7.4); controls.target.set(0, 1.2, 0); }
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h;
  cam.fov = cam.aspect < .8 ? 58 : cam.aspect < 1.2 ? 48 : 40; cam.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage); resize(); resetCam();

/* ---------- sound: tiny synths, no files needed ---------- */
let ac;
const audio = () => (ac ??= new (window.AudioContext || window.webkitAudioContext)());
function tone(freq, t0, dur, type = 'triangle', vol = .2) {
  const a = audio(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, a.currentTime + t0); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t0 + dur);
  o.connect(g).connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + .05);
}
const SFX = {
  drum() { try { [0, .25, .5, .62, .75, 1].forEach((t, i) => { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(i % 2 ? 140 : 95, a.currentTime + t); o.frequency.exponentialRampToValueAtTime(45, a.currentTime + t + .25); g.gain.setValueAtTime(.6, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + .3); o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .35); }); } catch {} },
  lullaby() { try { [659, 587, 523, 587, 659, 659, 659, 587, 587, 587, 659, 784, 784].forEach((f, i) => tone(f * 2, i * .32, .6, 'sine', .12)); } catch {} },
  pop() { try { tone(880, 0, .12, 'sine', .15); tone(1320, .06, .12, 'sine', .1); } catch {} },
  boing() { try { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(300, a.currentTime); o.frequency.exponentialRampToValueAtTime(700, a.currentTime + .2); g.gain.setValueAtTime(.15, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .3); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .35); } catch {} },
  chomp() { try { [0, .2, .4].forEach(t => tone(180, t, .08, 'square', .06)); } catch {} },
  twinkle() { try { [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, i * .09, .4, 'sine', .08)); } catch {} },
};

/* ---------- Ember talks: bubble + voice ---------- */
const bubble = $('bubble');
let bubbleT = 0, lastLine = '';
function speak(text, {pitch = 1.55, copy = false} = {}) {
  if (!text) return;
  lastLine = text; bubble.textContent = text; bubble.classList.add('on');
  const secs = clamp(text.split(/\s+/).length * .36, 1.2, 12); bubbleT = secs + 2.5; ember.talk(secs);
  logLine('Ember', text);
  if ($('voice').checked && 'speechSynthesis' in window) {
    try {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/\*/g, ''));
      u.pitch = copy ? 2 : pitch; u.rate = +$('rate').value * (copy ? 1.15 : 1.02);
      const v = speechSynthesis.getVoices().find(v => /en[-_]US/i.test(v.lang) && /female|samantha|zira|aria|jenny|google us/i.test(v.name)) || speechSynthesis.getVoices().find(v => /^en/i.test(v.lang));
      if (v) u.voice = v;
      u.onstart = () => ember.talk(secs); u.onend = () => { ember.talkT = 0; };
      speechSynthesis.speak(u);
    } catch { /* voice not available */ }
  }
}
function logLine(who, text) {
  const log = $('log'); if (log.querySelector('.small')) log.innerHTML = '';
  const p = document.createElement('p'); p.innerHTML = `<b>${esc(who)}:</b> ${esc(text)}`; log.appendChild(p);
  while (log.children.length > 30) log.firstChild.remove(); log.scrollTop = log.scrollHeight;
}

/* ---------- rooms ---------- */
let room = null, things = [];
const ICON = {
  living: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9H3z" fill="#e0913a"/><rect x="9" y="13" width="6" height="7" fill="#7a4a26"/></svg>',
  bedroom: '<svg viewBox="0 0 24 24"><rect x="2" y="12" width="20" height="6" rx="2" fill="#3b7dd8"/><rect x="3" y="9" width="6" height="4" rx="2" fill="#fff4e6"/><rect x="2" y="17" width="2" height="4" fill="#7a4a26"/><rect x="20" y="17" width="2" height="4" fill="#7a4a26"/></svg>',
  kitchen: '<svg viewBox="0 0 24 24"><circle cx="12" cy="14" r="7" fill="#d63a2f"/><path d="M12 7c0-2 1-4 3-4" stroke="#5a3a22" stroke-width="2" fill="none"/><ellipse cx="15" cy="5" rx="3" ry="1.5" fill="#6aa84f"/></svg>',
};
$('rooms').innerHTML = ROOM_ORDER.map(k => `<button data-room="${k}" aria-pressed="false">${ICON[k]}${ROOMS[k].name}</button>`).join('');
$('rooms').onclick = e => { const b = e.target.closest('[data-room]'); if (b) { goRoom(b.dataset.room, true); closeDrawers(); } };
function goRoom(k, announce) {
  if (!ROOMS[k] || k === room) return;
  const fade = $('fade'); fade.style.opacity = 1;
  setTimeout(() => {
    if (room) ROOMS[room].g.visible = false;
    room = k; const R = ROOMS[k]; R.g.visible = true;
    ember.root.position.copy(R.spot); ember.baseY = 0; ember.root.rotation.set(0, 0, 0);
    if (ember.asleep) wake(true);
    const L = LIGHT[k]; hemi.intensity = L.h; sun.intensity = L.s; FUR_BRIGHT.value = L.fur;
    resetCam(); things = R.items;
    $('roomname').textContent = R.name;
    document.querySelectorAll('[data-room]').forEach(b => b.setAttribute('aria-pressed', b.dataset.room === k));
    $('things').innerHTML = R.items.map(i => `<button data-thing="${i.id}">${esc(i.label)}</button>`).join('');
    fade.style.opacity = 0; ember.hop();
    if (announce) speak(pick({living: ['Welcome to the living room! Want to bang the drum or read a story?', 'The living room! Ooh, should we play with the bouncy ball?'],
      bedroom: ['My cozy bedroom! Want to tuck me in, or look at the stars?', 'Shh, this is where I dream! Want to play the music box?'],
      kitchen: ['Yum, the kitchen! Can you feed me something tasty?', "The kitchen! Let's make pretend soup! What should we put in it?"]}[k]));
    store.set('xp.room', k);
  }, 300);
}
$('things').onclick = e => { const b = e.target.closest('[data-thing]'); if (b) { useThing(b.dataset.thing); closeDrawers(); } };

/* ---------- things to touch ---------- */
const bump = (k, n) => { const m = meters(); m[k] = clamp(m[k] + n, 0, 100); drawMeters(); save(); };
const flying = [];
function feed(item) {
  if (meters().tummy >= 96) { speak(pick(["I'm so full, my tummy is round like a ball! Maybe later!", 'No more, please! Let\'s play instead!'])); return; }
  const f = item.food, geo = f.stick ? new THREE.CylinderGeometry(.04, .045, .45, 8) : new THREE.SphereGeometry(f.r, 16, 12);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: f.color, roughness: .4}));
  item.obj.getWorldPosition(m.position); m.position.y += .3; scene.add(m);
  const mouth = new THREE.Vector3(); ember.mouth.getWorldPosition(mouth);
  flying.push({m, from: m.position.clone(), to: mouth, t: 0, done() {
    scene.remove(m); ember.eat(); SFX.chomp(); bump('tummy', 18); bump('energy', 4);
    setTimeout(() => speak(pick({apples: ['Crunchy apple! Yum yum! Thank you!', 'Mmm, sweet and juicy! You are the best chef!'],
      berries: ['Berries make my tongue purple! Is yours purple too?', 'Yummy berries! Let\'s pretend they\'re magic berries. What power did I get?'],
      bamboo: ['Bamboo is my favorite! Munch munch munch!', 'Crunchy bamboo! Red pandas love it! What is your favorite snack?']}[item.id])), 900);
  }});
}
function bounceBall(obj) {
  const home = obj.userData.home, to = new THREE.Vector3(clamp(home.x + (Math.random() - .5) * 3, -3.5, 3.5), .3, clamp(home.z + (Math.random() - .5) * 1.5, .8, 2.4));
  const from = obj.position.clone(); let t = 0; obj.userData.home = to.clone();
  flying.push({m: obj, from, to, t, arc: 1.6, dur: 1, keep: true, done() {}});
  SFX.boing(); ember.hop(); bump('fun', 8);
  speak(pick(['Boing! Catch it! Hee hee!', 'Wheee! Can you bounce it higher?', 'Let\'s pretend the ball is a moon and we can jump on it!']));
}
const LINES = {
  drum: ['Boom boom bap! Dance with me!', 'Drum party! Can you clap the beat?'],
  stove: ['Ahh, so warm and toasty! Let\'s pretend it\'s snowing outside. What should we build in the snow?', 'Cozy stove! Shall we roast pretend marshmallows?'],
  musicbox: ['La la la, so pretty! Let\'s sway like the trees in the wind!', 'This song makes me sleepy and happy. Can you hum it too?'],
  stars: ['Make a wish! Close your eyes, one, two, three... What did you wish for?', 'Look at all the stars! Let\'s pretend we can fly up and pick one!'],
  soup: ['Bubble bubble! Let\'s make silly soup! What should we put in? A rainbow? A sock?', 'Pretend soup time! I\'ll stir, you add the magic ingredient!'],
  tea: ['Tea party time! Who should we invite? A unicorn? A dragon?', 'Pour me a pretend cup, please! Pinkies up!'],
  lampOn: ['Light on! Now I can see your smile!'], lampOff: ['Ooh, it\'s dark! Let\'s pretend we\'re in a cave. What do we hear?'],
  tickle: ['Hee hee hee! That tickles!', 'Hi hi! Boop! You found my fluffy tummy!', 'Ha ha! Again! Again!', 'Hee hee! Want to play pretend with me?'],
};
let lampOn = true;
async function useThing(id) {
  lastAct = performance.now();
  const item = things.find(i => i.id === id); if (!item) return;
  if (ember.asleep && id !== 'bed') { wake(); return; }
  pulse(item.obj);
  switch (id) {
    case 'apples': case 'berries': case 'bamboo': return feed(item);
    case 'ball': return bounceBall(item.obj);
    case 'drum': SFX.drum(); ember.dance(3.2); bump('fun', 12); return speak(pick(LINES.drum));
    case 'books': {
      ember.hop(); bump('fun', 10); speak('Story time! Let me think...');
      const r = await brain.say(`(${player?.name || 'My friend'} tapped the story books.) Tell a brand new 3-sentence story about a brave little red panda, then ask what happens next.`, ctx());
      return act(r);
    }
    case 'bed': return ember.asleep ? wake() : sleep();
    case 'lamp': lampOn = !lampOn; ROOMS.bedroom.lamp.userData.toggle(lampOn); SFX.pop(); return speak(pick(lampOn ? LINES.lampOn : LINES.lampOff));
    case 'musicbox': SFX.lullaby(); item.obj.userData.spin = 4.5; ember.dance(4); bump('fun', 8); return speak(pick(LINES.musicbox));
    case 'stars': SFX.twinkle(); bump('fun', 6); return speak(pick(LINES.stars));
    case 'soup': item.obj.userData.puff = 5; bump('fun', 8); return speak(pick(LINES.soup));
    case 'tea': SFX.pop(); bump('fun', 8); return speak(pick(LINES.tea));
    case 'stove': bump('energy', 4); return speak(pick(LINES.stove));
  }
}
const pulses = [];
function pulse(o) { pulses.push({o, t: 0, s: o.scale.clone()}); }
let sleepTimer = 0;
function sleep() {
  ember.sleep(true); FUR_BRIGHT.value = .6; hemi.intensity = .4; sun.intensity = .5;
  speak('Yawn... goodnight! Zzz... tap me to wake me up!'); sleepTimer = 12;
}
function wake(quiet) {
  ember.sleep(false); const L = LIGHT[room]; FUR_BRIGHT.value = L.fur; hemi.intensity = L.h; sun.intensity = L.s; sleepTimer = 0;
  if (!quiet) { ember.hop(); speak(pick(['Good morning! I had a dream about flying bamboo! What did you dream about?', 'I\'m awake! I feel super bouncy now! Let\'s play!'])); }
}

/* ---------- tapping in the 3D room ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), look = new THREE.Vector3(0, 1.4, 4), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -3);
let down = null;
function setRay(e) { const r = cv.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam); }
function hitTest() {
  const targets = [ember.root, ...things.map(i => i.obj)];
  for (const h of ray.intersectObjects(targets, true)) {
    let o = h.object; while (o) { if (o.userData.panda) return {panda: true}; const it = things.find(i => i.obj === o); if (it) return {item: it}; o = o.parent; }
  }
  return null;
}
cv.addEventListener('pointermove', e => { setRay(e); ray.ray.intersectPlane(plane, look); cv.style.cursor = hitTest() ? 'pointer' : 'grab'; });
cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
cv.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; setRay(e);
  const h = hitTest(); if (!h) return;
  if (h.item) useThing(h.item.id);
  else if (ember.asleep) wake();
  else { lastAct = performance.now(); ember.tickle(); SFX.boing(); bump('fun', 5); speak(pick(LINES.tickle)); }
});

/* ---------- conversation ---------- */
const brain = new Brain();
const ctx = () => ({player: player ? {name: player.name, age: player.age, likes: player.likes} : null, memories: player?.memories || [], room, meters: meters()});
let copycat = false, busy = false;
function act(r) {
  if (r.memories.length && player) { player.memories.push(...r.memories); player.memories = player.memories.slice(-40); save(); drawMems(); }
  if (r.go && ROOMS[r.go]) goRoom(r.go, false);
  setTimeout(() => speak(r.text), r.go ? 400 : 0);
  for (const a of r.acts) ({dance: () => ember.dance(3), wave: () => ember.wave(), hop: () => ember.hop(), eat: () => ember.eat(), sleep: () => sleep()}[a]?.());
}
async function send(text) {
  text = text.trim(); if (!text || busy) return;
  lastAct = performance.now(); logLine(player?.name || 'You', text);
  if (ember.asleep) wake(true);
  if (copycat) { ember.hop(); speak(text, {copy: true}); return; }
  busy = true; bubble.textContent = '...'; bubble.classList.add('on'); bubbleT = 30;
  try { act(await brain.say(text, ctx())); } finally { busy = false; }
}
$('chat').onsubmit = e => { e.preventDefault(); const v = $('msg').value; $('msg').value = ''; send(v); };
$('idea').onclick = () => { closeDrawers(); ember.hop(); speak(pick(PRETEND)); };
$('dance').onclick = () => { closeDrawers(); SFX.drum(); ember.dance(4); bump('fun', 10); speak('Dance party! Wiggle your tail like me!'); };
$('copycat').onclick = () => {
  copycat = !copycat; $('copycat').setAttribute('aria-pressed', copycat); closeDrawers();
  speak(copycat ? 'Copycat time! Say anything and I\'ll copy you in my squeaky voice!' : 'Okay, no more copying! Let\'s chat!');
};
// voice input where the browser supports it (Chrome, Edge, Safari)
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) {
  const mic = $('mic'); mic.classList.add('ok'); let rec = null;
  const stop = () => { rec?.stop(); };
  mic.onclick = () => {
    if (rec) return stop();
    try {
      speechSynthesis?.cancel(); rec = new SR(); rec.lang = 'en-US'; rec.interimResults = false;
      rec.onresult = e => send(e.results[0][0].transcript);
      rec.onend = () => { rec = null; mic.classList.remove('live'); mic.textContent = 'Talk'; };
      rec.onerror = () => {};
      rec.start(); mic.classList.add('live'); mic.textContent = 'Listening';
    } catch { rec = null; }
  };
}

/* ---------- side panels ---------- */
const MCOL = {tummy: '#e0913a', energy: '#3b7dd8', fun: '#d63a6f'}, MNAME = {tummy: 'Tummy', energy: 'Energy', fun: 'Fun'};
function drawMeters() { const m = meters(); $('meters').innerHTML = Object.keys(MCOL).map(k => `<div class="meter"><span>${MNAME[k]}</span><div class="bar" role="meter" aria-label="${MNAME[k]}" aria-valuenow="${Math.round(m[k])}" aria-valuemin="0" aria-valuemax="100"><i style="width:${m[k]}%;background:${MCOL[k]}"></i></div></div>`).join(''); }
function drawWho() {
  $('who').innerHTML = player ? `<span class="dot" style="background:${esc(player.color)}">${esc(player.name[0].toUpperCase())}</span><div><b>${esc(player.name)}</b><span class="small">Age ${esc(player.age)}${player.likes.length ? ' · loves ' + esc(player.likes.join(', ')) : ''}</span></div>` : '<span class="small">Nobody yet</span>';
}
function drawMems() {
  const l = player?.memories || [];
  $('mems').innerHTML = l.length ? l.map((m, i) => `<li>${esc(m)}<button data-mem="${i}" aria-label="Forget this">Forget</button></li>`).join('') : '<li class="small">Nothing yet. Ember learns as you chat.</li>';
}
$('mems').onclick = e => { const b = e.target.closest('[data-mem]'); if (b && player) { player.memories.splice(+b.dataset.mem, 1); save(); drawMems(); } };
$('forget').onclick = () => {
  if (!player) return; const b = $('forget');
  if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = `Tap again to remove ${player.name}`; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Remove this player'; }, 4000); return; }
  players = players.filter(p => p !== player); player = null; save(); b.dataset.sure = ''; b.textContent = 'Remove this player'; setup();
};
$('switch').onclick = () => { closeDrawers(); setup(); };
const closeDrawers = () => { $('left').classList.remove('open'); $('right').classList.remove('open'); };
$('openL').onclick = () => $('left').classList.toggle('open');
$('openR').onclick = () => $('right').classList.toggle('open');

/* ---------- first launch: who's playing? ---------- */
const COLORS = ['#d8442f', '#e0913a', '#f2c230', '#3c9a5f', '#2f7f86', '#3b7dd8', '#9c4fb3', '#e86fa3'];
const LIKES = ['Pretend', 'Animals', 'Stories', 'Dancing', 'Drawing', 'Building', 'Singing', 'Dress-up'];
function setup() {
  const ov = $('setup'); ov.hidden = false;
  const draft = {name: '', age: 8, color: COLORS[6], likes: []};
  const show = html => { ov.innerHTML = `<div class="card">${html}</div>`; ov.querySelector('input,button')?.focus(); };
  const chooser = () => {
    if (!players.length) return askName();
    show(`<h1>Who's playing?</h1><p>Tap your name!</p><div class="grid">${players.map((p, i) => `<button data-p="${i}" style="border-color:${esc(p.color)}">${esc(p.name)}</button>`).join('')}</div><button id="sNew">I'm new!</button>`);
    ov.querySelectorAll('[data-p]').forEach(b => b.onclick = () => start(players[+b.dataset.p], false));
    $('sNew').onclick = askName;
  };
  const askName = () => {
    show(`<h1>Hi! I'm Ember!</h1><p>What's your name?</p><form id="sF"><input id="sN" maxlength="20" placeholder="Type your name" aria-label="Your name"></form><button class="big" id="sGo">That's me!</button>`);
    const go = () => { const n = $('sN').value.trim().replace(/[<>]/g, ''); if (!n) return $('sN').focus(); draft.name = n[0].toUpperCase() + n.slice(1); askAge(); };
    $('sGo').onclick = go; $('sF').onsubmit = e => { e.preventDefault(); go(); };
  };
  const askAge = () => {
    show(`<h1>Hi ${esc(draft.name)}!</h1><p>How old are you?</p><div class="grid">${[4, 5, 6, 7, 8, 9, 10, 11, 12].map(a => `<button data-a="${a}" aria-pressed="${a === draft.age}">${a}</button>`).join('')}</div><button class="big" id="sGo">Next</button>`);
    ov.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { draft.age = +b.dataset.a; ov.querySelectorAll('[data-a]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('sGo').onclick = askColor;
  };
  const askColor = () => {
    show(`<h1>Favorite color?</h1><p>Pick the one you love most!</p><div class="grid">${COLORS.map(c => `<button class="sw" data-c="${c}" style="background:${c}" aria-label="${c}" aria-pressed="${c === draft.color}"></button>`).join('')}</div><button class="big" id="sGo">Next</button>`);
    ov.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { draft.color = b.dataset.c; ov.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('sGo').onclick = askLikes;
  };
  const askLikes = () => {
    show(`<h1>What do you love to play?</h1><p>Pick as many as you like!</p><div class="grid">${LIKES.map(l => `<button data-l="${l}" aria-pressed="false">${l}</button>`).join('')}</div><button class="big" id="sGo">Let's play!</button>`);
    ov.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); draft.likes = on ? [...draft.likes, b.dataset.l] : draft.likes.filter(x => x !== b.dataset.l); });
    $('sGo').onclick = () => {
      const p = {id: Date.now().toString(36), name: draft.name, age: draft.age, color: draft.color, likes: draft.likes, memories: [], meters: {tummy: 70, energy: 80, fun: 60}};
      players.push(p); start(p, true);
    };
  };
  const start = (p, isNew) => {
    player = p; save(); ov.hidden = true; ov.innerHTML = ''; drawWho(); drawMeters(); drawMems(); brain.history = [];
    $('log').innerHTML = '<p class="small">Nothing yet.</p>';
    ember.wave(); SFX.twinkle();
    speak(isNew ? `Yay! Hi ${p.name}! I'm Ember, your red panda friend! This is my cozy hut. Want to explore, or play pretend?`
      : `${p.name}! You're back! I missed you! ${pick(PRETEND)}`);
  };
  chooser();
}

/* ---------- feelings slowly change; Ember asks for things ---------- */
let lastAct = performance.now(), lastNudge = performance.now();
setInterval(() => {
  if (!player) return; const m = player.meters;
  if (ember.asleep) m.energy = clamp(m.energy + 4, 0, 100);
  else { m.tummy = clamp(m.tummy - .5, 0, 100); m.fun = clamp(m.fun - .4, 0, 100); m.energy = clamp(m.energy - .3, 0, 100); }
  drawMeters(); save();
  const now = performance.now(), idle = now - lastAct;
  if (!ember.asleep && !busy && idle > 45000 && now - lastNudge > 90000) {
    lastNudge = now;
    speak(m.tummy < 30 ? "My tummy is rumbling! Can we go to the kitchen for a snack?" : m.energy < 25 ? "Yawn... I'm sleepy. Can you tuck me into bed?" : pick(PRETEND));
  }
}, 20000);

/* ---------- animation loop ---------- */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, clock = new THREE.Clock(), hp = new THREE.Vector3();
function tick() {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  controls.update();
  if (room) ROOMS[room].tick.forEach(f => f(t, dt));
  ember.update(dt, t, look, reduce);
  for (let i = flying.length - 1; i >= 0; i--) {
    const f = flying[i]; f.t += dt / (f.dur || .6); const k = Math.min(f.t, 1);
    f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(k * Math.PI) * (f.arc || .8);
    if (f.keep) f.m.rotation.x += dt * 8;
    if (k >= 1) { flying.splice(i, 1); f.done(); }
  }
  for (let i = pulses.length - 1; i >= 0; i--) { const p = pulses[i]; p.t += dt; const s = 1 + Math.sin(Math.min(p.t / .3, 1) * Math.PI) * .08; p.o.scale.copy(p.s).multiplyScalar(s); if (p.t > .3) { p.o.scale.copy(p.s); pulses.splice(i, 1); } }
  if (sleepTimer > 0) { sleepTimer -= dt; if (sleepTimer <= 0) wake(); }
  if (ember.asleep && Math.floor(t * .5) !== Math.floor((t - dt) * .5)) { bubble.textContent = 'Zzz...'; bubble.classList.add('on'); bubbleT = 1.6; }
  if (bubbleT > 0) { bubbleT -= dt; if (bubbleT <= 0) bubble.classList.remove('on'); }
  ember.head.getWorldPosition(hp); hp.y += 1.15; hp.project(cam);
  const r = stage.getBoundingClientRect();
  bubble.style.left = clamp((hp.x * .5 + .5) * r.width, 140, r.width - 140) + 'px'; bubble.style.top = Math.max(110, (-hp.y * .5 + .5) * r.height) + 'px';
  renderer.render(scene, cam); requestAnimationFrame(tick);
}

/* ---------- go ---------- */
drawMeters(); drawWho(); drawMems();
goRoom(store.get('xp.room', 'living') in ROOMS ? store.get('xp.room', 'living') : 'living', false);
tick();
brain.check().then(on => { $('aistatus').textContent = on ? 'Ember is talking with Claude through the XannyPanda server on this computer.' : 'Offline brain: Ember uses simple built-in replies. Start the XannyPanda server with a Claude key for full conversations.'; });
setup();
