(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PINK = '#ff5c7a';
const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
const TAU = Math.PI * 2;

/* ---------- settings ---------- */
const DEF = { time: 90, from: 1, to: 60, count: 40, speed: 1, sound: true, haptic: true };
let cfg;
try { cfg = { ...DEF, ...JSON.parse(localStorage.getItem('orbit.cfg') || '{}') }; } catch (e) { cfg = { ...DEF }; }
const save = () => { try { localStorage.setItem('orbit.cfg', JSON.stringify(cfg)); } catch (e) {} };
const vib = p => { if (cfg.haptic && navigator.vibrate) navigator.vibrate(p); };

/* ---------- calm synthesized sound ---------- */
const Snd = (() => {
  let ctx = null, master, verb;
  const SC = [0, 2, 4, 7, 9]; // major pentatonic - always sounds soft and pleasant
  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = .8; master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 1.8), buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      verb = ctx.createConvolver(); verb.buffer = buf;
      const vg = ctx.createGain(); vg.gain.value = .35; verb.connect(vg); vg.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  const on = () => cfg.sound && ctx;
  function note(f, dt, dur, vol, type) {
    const t = ctx.currentTime + dt;
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    g.connect(master); g.connect(verb);
    [[1, 1], [2.01, .14]].forEach(([m, a]) => {
      const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = f * m;
      const og = ctx.createGain(); og.gain.value = a; o.connect(og); og.connect(g);
      o.start(t); o.stop(t + dur + .05);
    });
  }
  const freq = i => 392 * Math.pow(2, (SC[i % 5] + 12 * (Math.floor(i / 5) % 3)) / 12);
  return {
    init,
    tap(i) { if (on()) note(freq(i), 0, .7, .13); },
    wrong() { if (on()) { note(220, 0, .4, .13, 'triangle'); note(165, .13, .6, .13, 'triangle'); } },
    win() { if (on()) { [0, 1, 2, 3, 4, 6, 7].forEach((n, k) => note(freq(n + 2), k * .11, 1.3, .11)); } },
    lose() { if (on()) { note(330, 0, .6, .1); note(262, .2, .7, .1); note(196, .4, 1, .1); } },
    start() { if (on()) { note(523, 0, .7, .1); note(784, .13, 1, .1); } },
    ui() { if (on()) note(880, 0, .1, .05); },
    flip() {
      if (!on()) return;
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(440, t); o.frequency.exponentialRampToValueAtTime(260, t + .5);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.06, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + .6);
      o.connect(g); g.connect(master); g.connect(verb); o.start(t); o.stop(t + .65);
    }
  };
})();

/* ---------- screens ---------- */
const show = id => $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
const openO = id => $(id).classList.add('show');
const closeO = id => $(id).classList.remove('show');

/* ---------- setup sheet ---------- */
const el = { time: $('#inTime'), from: $('#inFrom'), to: $('#inTo'), count: $('#inCount') };
const num = (v, d) => { const n = parseInt(v, 10); return isNaN(n) ? d : n; };
function sanitize() {
  const time = clamp(num(el.time.value, DEF.time), 5, 3600);
  const from = clamp(num(el.from.value, DEF.from), 0, 900);
  const to = clamp(num(el.to.value, DEF.to), from + 1, from + 98);
  const total = to - from + 1;
  const count = clamp(num(el.count.value, DEF.count), 1, total);
  return { time, from, to, count, total };
}
function writeInputs(v) { el.time.value = v.time; el.from.value = v.from; el.to.value = v.to; el.count.value = v.count; }
function fillSetup() {
  writeInputs(sanitizeFrom(cfg));
  $('#tSound').checked = cfg.sound; $('#tHaptic').checked = cfg.haptic;
  syncUI();
}
function sanitizeFrom(c) {
  const from = clamp(c.from, 0, 900), to = clamp(c.to, from + 1, from + 98), total = to - from + 1;
  return { time: clamp(c.time, 5, 3600), from, to, total, count: clamp(c.count, 1, total) };
}
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function syncUI() {
  const t = clamp(num(el.time.value, 0), 0, 99999);
  const from = num(el.from.value, DEF.from), to = num(el.to.value, DEF.to);
  const total = Math.max(1, Math.min(99, to - from + 1));
  const cnt = num(el.count.value, 0);
  $$('#timeChips .chip').forEach(b => b.classList.toggle('on', +b.dataset.time === t));
  $$('#countChips .chip').forEach(b => b.classList.toggle('on', b.dataset.count === 'all' ? cnt === total : +b.dataset.count === cnt));
  $$('#speedSeg button').forEach(b => b.classList.toggle('on', +b.dataset.speed === cfg.speed));
  const v = sanitize();
  $('#hint').textContent = `${v.total} numbers on the board (${v.from}–${v.to}). Tap ${v.from} → ${v.from + v.count - 1} in order within ${fmt(v.time)}. Wrong tap ends the game.`;
}
[el.time, el.from, el.to, el.count].forEach(i => {
  i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, ''); syncUI(); });
  i.addEventListener('change', () => { writeInputs(sanitize()); syncUI(); });
  i.addEventListener('focus', () => setTimeout(() => i.select && i.select(), 0));
});
$('#timeChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; el.time.value = b.dataset.time; Snd.ui(); syncUI(); });
$('#countChips').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  const v = sanitize();
  el.count.value = b.dataset.count === 'all' ? v.total : Math.min(+b.dataset.count, v.total);
  Snd.ui(); syncUI();
});
$('#speedSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cfg.speed = +b.dataset.speed; save(); Snd.ui(); syncUI(); });
$('#tSound').addEventListener('change', e => { cfg.sound = e.target.checked; save(); sndIcon(); Snd.init(); Snd.ui(); });
$('#tHaptic').addEventListener('change', e => { cfg.haptic = e.target.checked; save(); vib(20); });
$('#resetBtn').addEventListener('click', () => { cfg = { ...DEF }; save(); fillSetup(); sndIcon(); });
$('#setupClose').addEventListener('click', () => closeO('#setup'));
$('#setup').addEventListener('pointerdown', e => { if (e.target.id === 'setup') closeO('#setup'); });
$('#startBtn').addEventListener('click', () => { Snd.init(); Snd.ui(); fillSetup(); openO('#setup'); });
$('#goBtn').addEventListener('click', () => {
  Snd.init();
  const v = sanitize(); writeInputs(v);
  Object.assign(cfg, { time: v.time, from: v.from, to: v.to, count: v.count }); save();
  closeO('#setup'); startGame();
});
function sndIcon() { $('#sndBtn').classList.toggle('off', !cfg.sound); }
$('#sndBtn').addEventListener('click', () => { cfg.sound = !cfg.sound; save(); sndIcon(); Snd.init(); Snd.ui(); });
sndIcon();

/* ---------- game ---------- */
const cv = $('#cv'), c = cv.getContext('2d');
let G = null, W = 0, H = 0, loop = 0, gid = 0;
const BASE = [.62, .47, .36, .28, .22, .17]; // different angular speed per ring (rad/s), inner is faster

function buildBoard() {
  const N = G.total;
  let nr = Math.min(clamp(Math.ceil(N / 16), 1, 6), N);
  const a = nr >= 3 ? .22 : .4;
  const fr = []; for (let k = 0; k < nr; k++) fr.push(nr === 1 ? .6 : a + (1 - a) * k / (nr - 1));
  const sum = fr.reduce((s, v) => s + v, 0);
  const raw = fr.map(f => N * f / sum), cnt = raw.map(Math.floor);
  let rem = N - cnt.reduce((s, v) => s + v, 0);
  raw.map((r, i) => [r - Math.floor(r), i]).sort((p, q) => q[0] - p[0]).forEach(([, i]) => { if (rem > 0) { cnt[i]++; rem--; } });
  const nums = []; for (let n = G.from; n < G.from + N; n++) nums.push(n);
  for (let i = nums.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [nums[i], nums[j]] = [nums[j], nums[i]]; }
  let p = 0;
  for (let k = 0; k < nr; k++) {
    G.rings.push({ frac: fr[k], count: cnt[k], r: 0, w: BASE[k] * cfg.speed });
    G.rot.push(0);
    const off = Math.random() * TAU;
    for (let j = 0; j < cnt[k]; j++) G.items.push({ n: nums[p++], ring: k, a0: off + TAU * j / cnt[k], found: false, pop: 0, x: 0, y: 0 });
  }
}
function computeGeo() {
  if (!G) return;
  const R = Math.min(W, H) / 2 - 6, Rin = R * .86;
  G.R = R; G.X = W / 2; G.Y = H / 2;
  let minArc = 1e9;
  G.rings.forEach(r => { r.r = Rin * r.frac; minArc = Math.min(minArc, TAU * r.r / r.count); });
  const n = G.rings.length;
  const radial = n > 1 ? Rin * (1 - G.rings[0].frac) / (n - 1) : 1e9;
  G.fs = clamp(Math.min(minArc, radial) * .5, 12, Math.min(40, R * .16));
}
function resize() {
  const r = $('#stage').getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  W = r.width; H = r.height;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  computeGeo();
}
new ResizeObserver(() => { if ($('#game').classList.contains('active')) resize(); }).observe($('#stage'));

function startGame() {
  cancelAnimationFrame(loop);
  const total = cfg.to - cfg.from + 1;
  G = { id: ++gid, total, from: cfg.from, count: cfg.count, last: cfg.from + cfg.count - 1, next: cfg.from, found: 0,
    dur: cfg.time * 1000, elapsed: 0, state: 'play', paused: false, pausedMs: 0, pauseStart: 0, seg: 0, dir: 1, dirT: 1,
    rot: [], rings: [], items: [], wrong: null, endAt: 0, shown: -1 };
  buildBoard();
  show('game'); resize();
  const now = performance.now();
  G.t0 = now; G.born = now; G.last_ = now;
  updateCount(); setTimer(cfg.time);
  Snd.start();
  loop = requestAnimationFrame(tick);
}
function updateCount() { $('#count').textContent = `${G.found}/${G.count}`; }
function setTimer(s) {
  if (s === G.shown) return; G.shown = s;
  const t = $('#timer'); t.textContent = fmt(s); t.classList.toggle('low', s <= 10 && G.state === 'play');
}

function tick() {
  loop = requestAnimationFrame(tick);
  if (!G) return;
  const now = performance.now();
  if (G.paused) { draw(now); return; }
  const dt = Math.min((now - G.last_) / 1000, .05); G.last_ = now;
  if (G.state === 'play') {
    G.elapsed = now - G.t0 - G.pausedMs;
    if (G.elapsed >= G.dur) { G.elapsed = G.dur; end('time'); }
    const seg = Math.min(3, Math.floor(G.elapsed / (G.dur / 4)));
    if (seg !== G.seg) { G.seg = seg; Snd.flip(); }
    G.dirT = seg % 2 === 0 ? 1 : -1; // direction flips every 1/4 of the time
    G.dir += (G.dirT - G.dir) * (1 - Math.exp(-dt / .35)); // eased turn-around
    for (let k = 0; k < G.rings.length; k++) G.rot[k] += G.rings[k].w * G.dir * dt;
  }
  setTimer(Math.max(0, Math.ceil((G.dur - G.elapsed) / 1000)));
  draw(now);
}

function draw(now) {
  const { R, X, Y, fs } = G;
  c.clearRect(0, 0, W, H);
  c.beginPath(); c.arc(X, Y, R, 0, TAU); c.fillStyle = 'rgba(255,255,255,.025)'; c.fill();
  c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.07)'; c.stroke();
  const frac = 1 - G.elapsed / G.dur;
  if (frac > .002) {
    c.beginPath(); c.arc(X, Y, R, -Math.PI / 2, -Math.PI / 2 + frac * TAU);
    c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = PINK; c.stroke();
  }
  c.globalAlpha = Math.min(1, (now - G.born) / 500);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const baseFont = `700 ${fs}px ${FONT}`;
  c.font = baseFont;
  for (const it of G.items) {
    const rg = G.rings[it.ring], a = it.a0 + G.rot[it.ring];
    let x = X + rg.r * Math.cos(a), y = Y + rg.r * Math.sin(a);
    it.x = x; it.y = y;
    let sc = 1;
    if (it.found) {
      const t = (now - it.pop) / 260;
      if (t < 1) sc = 1 + .28 * Math.sin(t * Math.PI);
      c.beginPath(); c.arc(x, y, fs * .88 * sc, 0, TAU); c.fillStyle = PINK; c.fill();
      const rt = (now - it.pop) / 450;
      if (rt < 1) { c.beginPath(); c.arc(x, y, fs * (.9 + .9 * rt), 0, TAU); c.lineWidth = 2; c.strokeStyle = `rgba(255,92,122,${1 - rt})`; c.stroke(); }
    } else if (G.wrong === it) {
      const t = now - G.endAt;
      x += Math.sin(t / 30) * 4 * Math.max(0, 1 - t / 500);
      c.beginPath(); c.arc(x, y, fs * .88, 0, TAU); c.fillStyle = '#e5484d'; c.fill();
    }
    if (sc !== 1) c.font = `700 ${fs * sc}px ${FONT}`;
    c.fillStyle = '#fff';
    c.fillText(it.n, x, y + fs * .05);
    if (sc !== 1) c.font = baseFont;
  }
  // after the game ends, point at the number that was expected
  if ((G.state === 'time' || G.state === 'wrong') && now - G.endAt > 350) {
    const it = G.items.find(i => i.n === G.next);
    if (it) {
      c.beginPath(); c.arc(it.x, it.y, fs * (1 + .12 * Math.sin(now / 180)), 0, TAU);
      c.lineWidth = 2.5; c.strokeStyle = PINK; c.stroke();
    }
  }
  c.globalAlpha = 1;
}

cv.addEventListener('pointerdown', e => {
  if (!G || G.state !== 'play' || G.paused) return;
  Snd.init();
  const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  let best = null, bd = 1e9;
  for (const it of G.items) { const d = Math.hypot(it.x - px, it.y - py); if (d < bd) { bd = d; best = it; } }
  if (!best || bd > Math.max(G.fs * 1.05, 18) || best.found) return;
  if (best.n === G.next) {
    best.found = true; best.pop = performance.now(); G.next++; G.found++;
    Snd.tap(G.found - 1); vib(8); updateCount();
    if (G.next > G.last) end('win');
  } else end('wrong', best);
});

function end(reason, wrong) {
  if (G.state !== 'play') return;
  G.state = reason; G.endAt = performance.now(); G.wrong = wrong || null;
  $('#timer').classList.remove('low');
  if (reason === 'win') { Snd.win(); vib([30, 50, 30]); }
  else if (reason === 'wrong') { Snd.wrong(); vib(120); }
  else { Snd.lose(); vib(80); }
  const id = G.id;
  setTimeout(() => { if (G && G.id === id) showResult(reason); }, reason === 'win' ? 700 : 1000);
}

const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>';
function showResult(reason) {
  const win = reason === 'win';
  $('#rIcon').className = 'r-icon ' + (win ? 'win' : 'lose');
  $('#rIcon').innerHTML = win ? CHECK : CROSS;
  $('#rTitle').textContent = win ? 'Sharp focus!' : reason === 'wrong' ? 'Wrong number' : "Time's up";
  let sub;
  if (win) {
    const t = G.elapsed / 1000, key = `orbit.best.${G.from}-${G.last}-${G.total}`;
    let best = NaN; try { best = parseFloat(localStorage.getItem(key)); } catch (e) {}
    const nb = isNaN(best) || t < best;
    if (nb) { try { localStorage.setItem(key, t.toFixed(2)); } catch (e) {} }
    sub = `${G.from} to ${G.last} done in ${t.toFixed(1)}s. ` + (nb ? 'New best time!' : `Best: ${best.toFixed(1)}s.`);
  } else if (reason === 'wrong') {
    sub = `You tapped ${G.wrong.n}, the next number was ${G.next}. Found ${G.found} of ${G.count}.`;
  } else {
    sub = `Found ${G.found} of ${G.count}. The next number was ${G.next}.`;
  }
  $('#rSub').textContent = sub;
  openO('#result');
}
const goHome = () => { cancelAnimationFrame(loop); G = null; closeO('#result'); closeO('#pause'); show('home'); };
$('#againBtn').addEventListener('click', () => { closeO('#result'); startGame(); });
$('#changeBtn').addEventListener('click', () => { goHome(); fillSetup(); openO('#setup'); });
$('#homeBtn').addEventListener('click', goHome);

/* pause / back */
function pause() {
  if (!G || G.state !== 'play' || G.paused) return;
  G.paused = true; G.pauseStart = performance.now(); openO('#pause');
}
function resume() {
  if (!G || !G.paused) return;
  const now = performance.now();
  G.pausedMs += now - G.pauseStart; G.last_ = now; G.paused = false; closeO('#pause');
}
$('#backBtn').addEventListener('click', () => { if (G && G.state === 'play') pause(); else goHome(); });
$('#resumeBtn').addEventListener('click', resume);
$('#quitBtn').addEventListener('click', goHome);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- PWA ---------- */
let deferred = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
window.addEventListener('appinstalled', () => { $('#installBtn').hidden = true; deferred = null; });
$('#installBtn').addEventListener('click', async () => {
  if (!deferred) return; deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; $('#installBtn').hidden = true;
});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
document.addEventListener('gesturestart', e => e.preventDefault());
})();
