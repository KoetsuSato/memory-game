'use strict';
// シールあそび：集めたシールを背景に貼ったり、はがしたりする

const PASTE_KEY = 'memory-game-scenes';
const SIZES = [0.09, 0.14, 0.21]; // 背景の横幅に対するシールの大きさ
const MAX_STICKERS = 100;         // 1つの背景に貼れる数
const TAP_PX = 10;                // これ以上動いたらドラッグとみなす

const sceneEl = $('scene');
const nameOf = (pic) => (STICKERS.find((s) => s[0] === pic) || [])[1] || '';
const clamp = (v) => Math.min(1, Math.max(0, v));

// { now: 背景のid, items: { 背景のid: [{ p: 絵, x, y: 0〜1の位置, s: 大きさの番号 }] } }
let paste = { now: SCENES[0].id, items: {} };
try {
  const saved = JSON.parse(localStorage.getItem(PASTE_KEY));
  if (saved && saved.items && SCENES.some((s) => s.id === saved.now)) paste = saved;
} catch { /* 読めないときは何も貼っていない状態から始める */ }

let trayPage = 0;
let topZ = 1;
const dragging = new Set();

const items = () => (paste.items[paste.now] ??= []);
function savePaste() {
  try {
    localStorage.setItem(PASTE_KEY, JSON.stringify(paste));
  } catch { /* 保存できなくても遊びは続ける */ }
}

function updateEl(el, item) {
  el.style.left = `${item.x * 100}%`;
  el.style.top = `${item.y * 100}%`;
  el.style.setProperty('--s', SIZES[item.s]);
}

function addEl(item) {
  const el = document.createElement('div');
  el.className = 'placed';
  el.textContent = item.p;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', nameOf(item.p));
  el.style.zIndex = ++topZ;
  updateEl(el, item);
  el.addEventListener('pointerdown', (e) => {
    el.style.zIndex = ++topZ;
    startDrag(e, () => ({ el, item }), () => {
      item.s = (item.s + 1) % SIZES.length;
      updateEl(el, item);
      pop(el);
      tones([523 + item.s * 130]);
      toFront(item);
      savePaste();
    });
  });
  sceneEl.append(el);
  return el;
}

function pop(el) {
  el.classList.remove('pop');
  void el.offsetWidth; // アニメーションを最初からやり直す
  el.classList.add('pop');
}

function toFront(item) {
  const list = items();
  const i = list.indexOf(item);
  if (i >= 0) list.push(...list.splice(i, 1));
}

function newSticker(pic, x, y) {
  if (items().length >= MAX_STICKERS) {
    speak('いっぱいだね。すこし はがしてみよう');
    return null;
  }
  const item = { p: pic, x, y, s: 1 };
  items().push(item);
  return { el: addEl(item), item };
}

// 指ごとに独立して動かす。getTarget は、ドラッグが始まった時点で動かすシールを返す
function startDrag(e, getTarget, onTap) {
  if (e.button > 0) return;
  e.preventDefault();
  unlockAudio();
  const source = e.currentTarget;
  const id = e.pointerId;
  const start = { x: e.clientX, y: e.clientY };
  let target = null;
  let blocked = false;
  let offset = { x: 0, y: 0 };
  let raw = null;
  source.setPointerCapture(id);

  const outside = () => raw.x < 0 || raw.x > 1 || raw.y < 0 || raw.y > 1;

  const move = (ev) => {
    if (ev.pointerId !== id || blocked) return;
    const rect = sceneEl.getBoundingClientRect();
    if (!target) {
      if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < TAP_PX) return;
      target = getTarget((start.x - rect.left) / rect.width, (start.y - rect.top) / rect.height);
      if (!target) {
        blocked = true;
        return;
      }
      offset = {
        x: target.item.x - (start.x - rect.left) / rect.width,
        y: target.item.y - (start.y - rect.top) / rect.height,
      };
      dragging.add(id);
      target.el.classList.add('held');
      $('paste').classList.add('dragging');
    }
    raw = { x: (ev.clientX - rect.left) / rect.width + offset.x, y: (ev.clientY - rect.top) / rect.height + offset.y };
    target.el.style.left = `${raw.x * 100}%`;
    target.el.style.top = `${raw.y * 100}%`;
    target.el.classList.toggle('peeling', outside());
  };

  const end = (ev) => {
    if (ev.pointerId !== id) return;
    source.removeEventListener('pointermove', move);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => source.removeEventListener(t, end));
    if (!target) {
      if (ev.type === 'pointerup' && !blocked) onTap();
      return;
    }
    dragging.delete(id);
    if (!dragging.size) $('paste').classList.remove('dragging');
    target.el.classList.remove('held', 'peeling');
    if (outside() && ev.type === 'pointerup') {
      // 枠の外で離したら、はがす
      const list = items();
      const i = list.indexOf(target.item);
      if (i >= 0) list.splice(i, 1);
      target.el.remove();
      tones([660, 440], 0.09);
    } else {
      target.item.x = clamp(raw.x);
      target.item.y = clamp(raw.y);
      updateEl(target.el, target.item);
      toFront(target.item);
      pop(target.el);
      tones([784]);
    }
    savePaste();
  };

  source.addEventListener('pointermove', move);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => source.addEventListener(t, end));
}

// ---- ぜんぶ はがす ----
function askPeelAll() {
  if (dragging.size) return; // ほかの指で動かしている間は開かない
  if (!items().length) {
    speak('まだ なにも はっていないよ');
    return;
  }
  $('peel-ask').hidden = false;
  speak('ぜんぶ はがす？');
}
function peelAll() {
  $('peel-ask').hidden = true;
  paste.items[paste.now] = []; // 今の背景だけ。ほかの背景とシール帳はそのまま
  savePaste();
  const els = [...sceneEl.querySelectorAll('.placed')];
  els.forEach((el) => el.classList.add('falling'));
  setTimeout(() => els.forEach((el) => el.remove()), 600);
  tones([784, 659, 523, 392], 0.09);
}

function drawScene() {
  const scene = SCENES.find((s) => s.id === paste.now);
  sceneEl.innerHTML = scene.svg;
  items().forEach(addEl);
  document.querySelectorAll('.thumb').forEach((b) => b.classList.toggle('now', b.dataset.id === paste.now));
}

function drawTray() {
  // もらったばかりのシールを先頭に出す
  const mine = STICKERS.filter(([pic]) => owned[pic]).sort((a, b) => (b[0] === newest) - (a[0] === newest));
  const tray = $('tray');
  $('tray-empty').hidden = mine.length > 0;
  const cell = 92;
  const cols = Math.max(1, Math.floor(tray.clientWidth / cell));
  const rows = window.innerHeight > window.innerWidth ? 3 : 1;
  const per = cols * rows;
  const pages = Math.max(1, Math.ceil(mine.length / per));
  trayPage = (trayPage + pages) % pages; // 端まで行ったら反対側へ戻る
  tray.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  $('tray-prev').style.visibility = pages > 1 ? 'visible' : 'hidden';
  $('tray-next').style.visibility = pages > 1 ? 'visible' : 'hidden';
  tray.replaceChildren(...mine.slice(trayPage * per, (trayPage + 1) * per).map(([pic, name]) => {
    const b = document.createElement('button');
    b.className = 'tray-item';
    b.textContent = pic;
    b.setAttribute('aria-label', name);
    b.addEventListener('pointerdown', (e) => startDrag(
      e,
      (x, y) => {
        const made = newSticker(pic, x, y);
        if (made) speak(name);
        return made;
      },
      () => {
        // タップだけでも貼れる。重ならないよう少しずつずらす
        const made = newSticker(pic, 0.25 + Math.random() * 0.5, 0.3 + Math.random() * 0.4);
        if (!made) return;
        pop(made.el);
        tones([784]);
        speak(name);
        savePaste();
      },
    ));
    return b;
  }));
}

function layoutPaste() {
  if ($('paste').hidden) return;
  drawTray(); // シール置き場の段数で背景に使える高さが変わるため、先に描く
  const area = $('scene-area');
  const w = Math.floor(Math.min(area.clientWidth, area.clientHeight * 1.5));
  sceneEl.style.setProperty('--sw', `${w}px`);
}

function openPaste() {
  reset();
  show('paste');
  $('peel-ask').hidden = true;
  trayPage = 0;
  drawScene();
  layoutPaste();
  if (!$('tray-empty').hidden) speak('ゲームをして、シールをあつめよう');
}

$('thumbs').append(...SCENES.map((s) => {
  const b = document.createElement('button');
  b.className = 'thumb';
  b.dataset.id = s.id;
  b.innerHTML = s.svg;
  b.setAttribute('aria-label', s.name);
  b.addEventListener('click', () => {
    if (dragging.size) return; // ほかの指で動かしている間は切り替えない
    unlockAudio();
    paste.now = s.id;
    drawScene();
    savePaste();
    speak(s.name);
  });
  return b;
}));
$('peel-all').addEventListener('click', askPeelAll);
$('peel-yes').addEventListener('click', peelAll);
$('peel-no').addEventListener('click', () => { $('peel-ask').hidden = true; });
$('tray-prev').addEventListener('click', () => { trayPage--; drawTray(); });
$('tray-next').addEventListener('click', () => { trayPage++; drawTray(); });
document.querySelectorAll('.to-paste').forEach((b) => b.addEventListener('click', openPaste));
window.addEventListener('resize', layoutPaste);
