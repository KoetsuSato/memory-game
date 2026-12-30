'use strict';

// ---- 調整しやすい値（ミリ秒） ----
const MISS_SHOW_MS = 1800;   // 外れた2枚を見せておく時間
const MATCH_WAIT_MS = 900;   // 2枚目をめくってから正解の演出までの時間
const CLEAR_WAIT_MS = 4000;  // 最後の1組がそろってからクリア画面までの時間

const $ = (id) => document.getElementById(id);
const board = $('board');

let theme = THEMES[0];
let pairs = 3;
let opened = [];
let matched = 0;
let locked = false;
let timers = [];
let lastIds = [];

const later = (fn, ms) => timers.push(setTimeout(fn, ms));

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- 出す絵柄を選ぶ ----
// 同じ回に並ぶと、どちらとペアなのか迷う組み合わせ
function clash(p, q) {
  if (p.word === q.word || p.pic === q.pic) return true;
  if (p.num && p.num === q.num) return true; // 「3」と「3じ」
  if (p.kana && q.kana) return LOOKALIKE.some((g) => g.includes(p.kana) && g.includes(q.kana));
  // まぜこぜで「う」と「うし」のように、別の組の絵も正解に見えるのを避ける
  return Boolean((p.kana && q.word.startsWith(p.kana)) || (q.kana && p.word.startsWith(q.kana)));
}

function candidates(t, count) {
  if (!t.mix) return shuffle(t.pool(count));
  // 種類がかたよらないよう、各絵柄から順番に1つずつ並べる
  const pools = shuffle(t.mix).map((id) => shuffle(THEMES.find((x) => x.id === id).pool(3)));
  const longest = Math.max(...pools.map((p) => p.length));
  return Array.from({ length: longest }, (_, i) => pools.map((p) => p[i])).flat().filter(Boolean);
}

function pickPairs(t, count) {
  const all = candidates(t, count);
  const isLast = (p) => lastIds.includes(p.id);
  const picked = [];
  // 前回出た絵柄は後回しにする
  for (const p of [...all.filter((x) => !isLast(x)), ...all.filter(isLast)]) {
    if (picked.length === count) break;
    if (!picked.some((q) => clash(p, q))) picked.push(p);
  }
  lastIds = picked.map((p) => p.id);
  return picked;
}

// ---- 音 ----
let audio;
function unlockAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audio ??= new Ctx();
  if (audio.state !== 'running') audio.resume().catch(() => {});
}
function tones(freqs, step = 0.12) {
  if (!audio) return;
  freqs.forEach((f, i) => {
    const t = audio.currentTime + i * step;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.36);
  });
}
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP';
  u.rate = 0.85;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-') === 'ja-JP');
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}

// ---- シール（この端末のブラウザに保存） ----
const STORE_KEY = 'memory-game-stickers';
let owned = {};
try {
  owned = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
} catch { /* 読めないときは空のシール帳から始める */ }
let newest = null;

function giveSticker() {
  // まだ持っていないものを優先し、全部そろったら2枚目以降を配る
  const count = ([pic]) => owned[pic] || 0;
  const least = Math.min(...STICKERS.map(count));
  const sticker = shuffle(STICKERS.filter((s) => count(s) === least))[0];
  owned[sticker[0]] = least + 1;
  newest = sticker[0];
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(owned));
  } catch { /* 保存できなくても遊びは続ける */ }
  return sticker;
}

const PER_PAGE = 40;
const BOOK_PAGES = Math.ceil(STICKERS.length / PER_PAGE);
let bookPage = 0;

function openBook() {
  reset();
  // もらったばかりのシールがあるページを開く
  const i = STICKERS.findIndex(([pic]) => pic === newest);
  if (i >= 0) bookPage = Math.floor(i / PER_PAGE);
  drawBook();
  show('book');
}

function turnPage(step) {
  bookPage = (bookPage + step + BOOK_PAGES) % BOOK_PAGES;
  drawBook();
}

function drawBook() {
  $('book-count').textContent = `${STICKERS.filter(([pic]) => owned[pic]).length} / ${STICKERS.length}`;
  $('book-dots').innerHTML = Array.from({ length: BOOK_PAGES }, (_, i) => `<i${i === bookPage ? ' class="now"' : ''}></i>`).join('');
  $('stickers').replaceChildren(...STICKERS.slice(bookPage * PER_PAGE, (bookPage + 1) * PER_PAGE).map(([pic, name]) => {
    const n = owned[pic] || 0;
    const b = document.createElement('button');
    b.className = `sticker${n ? '' : ' empty'}${n && pic === newest ? ' new' : ''}`;
    b.textContent = n ? pic : '？';
    b.setAttribute('aria-label', n ? name : 'まだ もっていない シール');
    if (n > 1) b.insertAdjacentHTML('beforeend', `<b>×${n}</b>`);
    if (n) {
      b.addEventListener('click', () => {
        speak(name);
        b.classList.remove('hop');
        void b.offsetWidth; // アニメーションを最初からやり直す
        b.classList.add('hop');
      });
    }
    return b;
  }));
}

// ---- 画面 ----
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== id; });
}

function layout() {
  const n = board.children.length;
  if (!n) return;
  const gap = 18;
  const ratio = 1.2; // カードの縦÷横
  let best = { w: 0, cols: 1 };
  for (let cols = 2; cols <= n; cols++) {
    if (n % cols) continue; // 端数の列を作らない
    const rows = n / cols;
    const w = Math.min(
      (board.clientWidth - gap * (cols - 1)) / cols,
      (board.clientHeight - gap * (rows - 1)) / rows / ratio,
    );
    if (w > best.w) best = { w, cols };
  }
  board.style.setProperty('--w', `${Math.floor(best.w)}px`);
  board.style.setProperty('--h', `${Math.floor(best.w * ratio)}px`);
  board.style.gridTemplateColumns = `repeat(${best.cols}, auto)`;
}

function makeCard(pair, face) {
  const card = document.createElement('button');
  card.className = 'card';
  card.pair = pair;
  card.setAttribute('aria-label', 'カード');
  card.innerHTML = `<div class="inner"><div class="face back">⭐</div><div class="face front">${face.html}</div></div>`;
  card.addEventListener('click', () => flip(card, face));
  return card;
}

function reset() {
  timers.forEach(clearTimeout);
  timers = [];
  opened = [];
  matched = 0;
  locked = false;
  $('clear').hidden = true;
}

function startGame() {
  reset();
  show('game');
  board.style.setProperty('--c', theme.color);
  const cards = pickPairs(theme, pairs).flatMap((p) => p.faces.map((f) => makeCard(p, f)));
  board.replaceChildren(...shuffle(cards));
  layout();
}

function goHome() {
  reset();
  window.speechSynthesis?.cancel();
  show('start');
}

function chooseTheme(t) {
  unlockAudio();
  theme = t;
  speak(t.name);
  $('level-title').textContent = t.name;
  $('levels').style.setProperty('--c', t.color);
  show('levels');
}

function flip(card, face) {
  if (locked || card.classList.contains('open')) return;
  unlockAudio();
  card.classList.add('open');
  card.setAttribute('aria-label', face.say);
  speak(face.say);
  opened.push(card);
  if (opened.length < 2) return;

  locked = true;
  if (opened[0].pair === opened[1].pair) later(onMatch, MATCH_WAIT_MS);
  else later(onMiss, MISS_SHOW_MS);
}

function onMatch() {
  const { pair } = opened[0];
  opened.forEach((c) => {
    c.querySelector('.front').innerHTML = pair.done;
    c.classList.add('matched');
  });
  opened = [];
  locked = false;
  matched++;
  tones([523, 659, 784]);
  speak(pair.praise);
  if (matched === pairs) later(onClear, CLEAR_WAIT_MS);
}

function onMiss() {
  opened.forEach((c) => {
    c.classList.remove('open');
    c.setAttribute('aria-label', 'カード');
  });
  opened = [];
  locked = false;
}

function onClear() {
  $('confetti').replaceChildren(...Array.from({ length: 24 }, (_, i) => {
    const s = document.createElement('span');
    s.textContent = ['🌟', '🎈', '🌸', '🍀'][i % 4];
    s.style.left = `${Math.random() * 95}%`;
    s.style.animationDelay = `${Math.random() * 1.5}s`;
    return s;
  }));
  // 開ける前に閉じてもなくならないよう、シールは先に渡しておく
  const [pic, name] = giveSticker();
  const present = $('present');
  present.className = '';
  present.innerHTML = '<span class="item">🎁</span>';
  present.onclick = () => {
    if (present.classList.contains('opened')) return;
    present.classList.add('opened');
    present.innerHTML = `<span class="item">${pic}</span><span>${name}</span>`;
    $('clear-buttons').style.visibility = 'visible';
    tones([784, 988, 1175, 1568], 0.1);
    speak(`${name}の、シール！`);
  };
  $('clear-buttons').style.visibility = 'hidden'; // 開けてから次へ進めるようにする
  $('clear').hidden = false;
  tones([523, 659, 784, 1047, 784, 1047], 0.15);
  speak('やったね！プレゼントをあけてみよう');
}

// ---- ボタン ----
function menuButton(icon, name, color, onClick) {
  const b = document.createElement('button');
  b.className = 'theme';
  b.style.setProperty('--c', color);
  b.innerHTML = `<span class="icon">${icon}</span><span class="name">${name}</span>`;
  b.addEventListener('click', onClick);
  return b;
}
$('themes').append(
  ...THEMES.map((t) => menuButton(t.icon, t.name, t.color, () => chooseTheme(t))),
  menuButton('📒', 'シールちょう', '#c9a27a', () => { unlockAudio(); openBook(); }),
  menuButton('🎨', 'シールあそび', '#6c8fd6', () => { unlockAudio(); openPaste(); }),
);
document.querySelectorAll('.level').forEach((btn) => {
  const count = Number(btn.dataset.pairs);
  btn.style.gridTemplateColumns = `repeat(${count < 6 ? 2 : 3}, auto)`;
  btn.innerHTML = '<i></i>'.repeat(count * 2);
  btn.addEventListener('click', () => {
    unlockAudio();
    pairs = count;
    startGame();
  });
});
document.querySelectorAll('.home').forEach((b) => b.addEventListener('click', goHome));
$('clear-home').addEventListener('click', goHome);
$('book-prev').addEventListener('click', () => turnPage(-1));
$('book-next').addEventListener('click', () => turnPage(1));
$('to-book').addEventListener('click', openBook);
$('again').addEventListener('click', startGame);
window.addEventListener('resize', layout);
// iPadでの2本指拡大を防ぐ
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---- オフライン対応 ----
// 手元で直した内容がすぐ見えるよう、公開版（https）でだけ使う
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    // 開くたびに新しい版を確かめる。見つかれば裏で保存し、次に開いたときに切り替わる
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update())
      .catch(() => {});
    navigator.serviceWorker.ready.then(() => { $('offline-ok').hidden = false; });
  });
}
