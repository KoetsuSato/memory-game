'use strict';
// シールあそびの背景。すべて 1200×800 のSVGで描く
const circles = (color, list) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`).join('');
const rects = (color, w, h, list, r = 0) =>
  list.map(([x, y]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`).join('');
const cloud = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle cx="0" cy="0" r="38"/><circle cx="48" cy="-18" r="50"/><circle cx="102" cy="0" r="40"/><rect x="-6" y="0" width="114" height="39" rx="19"/></g>`;
const flower = (x, y, c) =>
  `<g transform="translate(${x} ${y})"><path d="M0 8V44" stroke="#4d9a45" stroke-width="6"/>${circles(c, [[0, -12, 11], [12, 0, 11], [0, 12, 11], [-12, 0, 11]])}<circle r="8" fill="#ffe27a"/></g>`;
const fir = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-12" y="0" width="24" height="42" fill="#94694a"/><path d="M0-190 58-90H-58z M0-135 74-40H-74z M0-85 90 8H-90z" fill="#4e9a7c"/><path d="M0-190 24-148Q0-134-24-148z" fill="#fff"/></g>`;
const building = (x, y, w, color, cols, rows) => {
  const step = w / (cols + 0.4);
  const windows = Array.from({ length: cols * rows }, (_, i) => [x + step * 0.4 + (i % cols) * step, y + 30 + Math.floor(i / cols) * 72]);
  return `<rect x="${x}" y="${y}" width="${w}" height="${520 - y}" rx="8" fill="${color}"/>${rects('#fff6cf', step * 0.6, 42, windows, 5)}`;
};
const weed = (x, h, c) =>
  `<path d="M${x} 740q-34-${h / 4} 0-${h / 2}t0-${h / 2}" fill="none" stroke="${c}" stroke-width="22" stroke-linecap="round"/>`;

const SCENES = [
  {
    id: 'field', name: 'のはら',
    art: `<rect width="1200" height="800" fill="#b5e6fa"/><circle cx="1040" cy="130" r="72" fill="#ffd95a"/>
      ${cloud(170, 150)}${cloud(620, 110, 0.8)}
      <ellipse cx="260" cy="640" rx="560" ry="250" fill="#a8d977"/><ellipse cx="980" cy="660" rx="560" ry="230" fill="#98cf6b"/>
      <rect y="600" width="1200" height="200" fill="#86c45f"/><path d="M560 440Q690 560 520 800H760Q800 590 600 440z" fill="#f0dcae"/>
      <rect x="152" y="410" width="40" height="150" rx="8" fill="#a0714c"/>${circles('#5fac55', [[172, 330, 90], [100, 380, 66], [244, 380, 66]])}
      ${circles('#e8604f', [[130, 340, 13], [200, 300, 13], [236, 372, 13]])}
      ${flower(320, 660, '#f58bb0')}${flower(110, 700, '#fff')}${flower(430, 720, '#f7a84a')}${flower(860, 700, '#f58bb0')}${flower(1000, 640, '#fff')}${flower(1120, 720, '#c39af0')}`,
  },
  {
    id: 'town', name: 'まち',
    art: `<rect width="1200" height="800" fill="#c4eafa"/>${cloud(250, 110, 0.9)}${cloud(860, 90)}
      ${building(40, 250, 190, '#f2a48c', 3, 3)}${building(250, 160, 170, '#8fb7e0', 2, 4)}${building(440, 320, 220, '#f5cf7d', 3, 2)}${building(680, 200, 180, '#a9cf9a', 2, 4)}${building(880, 280, 270, '#c7a9dc', 4, 3)}
      <rect y="515" width="1200" height="75" fill="#cfc6b8"/><path d="M0 535H1200M0 570H1200" stroke="#7f7a78" stroke-width="7"/>${rects('#9a7657', 14, 56, Array.from({ length: 21 }, (_, i) => [i * 60 - 4, 524]))}
      <rect y="590" width="1200" height="210" fill="#777c88"/><rect y="590" width="1200" height="14" fill="#e6e3dc"/>${rects('#fff', 80, 12, Array.from({ length: 9 }, (_, i) => [i * 140 + 10, 694]), 4)}`,
  },
  {
    id: 'sea', name: 'うみ',
    art: `<rect width="1200" height="800" fill="#5cc3e6"/><path d="M0 260Q300 210 600 260T1200 260V800H0z" fill="#46afd8"/><path d="M0 480Q300 430 600 480T1200 480V800H0z" fill="#3699c6"/>
      <path d="M160 0H300L180 620H-60zM560 0H660L720 620H520z" fill="#fff" opacity=".12"/>
      <path d="M0 690Q200 630 460 690T900 680T1200 690V800H0z" fill="#f4dda4"/>
      ${weed(110, 260, '#3f9a69')}${weed(170, 170, '#57b57e')}${weed(1090, 280, '#3f9a69')}${weed(1030, 180, '#57b57e')}
      <path d="M840 720V600M840 660Q790 650 790 590M840 640Q895 630 890 560" fill="none" stroke="#f27d7d" stroke-width="28" stroke-linecap="round"/>
      <ellipse cx="380" cy="725" rx="90" ry="50" fill="#a59b94"/><ellipse cx="455" cy="742" rx="55" ry="34" fill="#8f867f"/>
      <g fill="none" stroke="#fff" stroke-width="5" opacity=".7"><circle cx="300" cy="200" r="22"/><circle cx="340" cy="130" r="13"/><circle cx="930" cy="300" r="24"/><circle cx="900" cy="220" r="13"/><circle cx="620" cy="420" r="16"/></g>`,
  },
  {
    id: 'space', name: 'うちゅう',
    art: `<rect width="1200" height="800" fill="#28285c"/><ellipse cx="640" cy="330" rx="620" ry="150" fill="#39397a" transform="rotate(-18 640 330)"/>
      ${circles('#fff', [[90, 90, 5], [210, 250, 4], [330, 80, 6], [480, 190, 4], [600, 70, 5], [730, 240, 6], [820, 90, 4], [1130, 90, 6], [1090, 420, 5], [70, 430, 5], [420, 400, 5], [640, 480, 4], [280, 530, 4], [930, 520, 5]])}
      ${circles('#ffe27a', [[150, 330, 8], [540, 320, 8], [1010, 60, 8], [780, 440, 8]])}
      <circle cx="960" cy="240" r="92" fill="#f5b26b"/><path d="M875 208Q960 240 1045 208M870 262Q960 296 1050 262" fill="none" stroke="#e09450" stroke-width="14"/><ellipse cx="960" cy="240" rx="160" ry="34" fill="none" stroke="#f7dca8" stroke-width="14" transform="rotate(-14 960 240)"/>
      <circle cx="250" cy="170" r="52" fill="#7fc8e8"/><path d="M215 150q30-26 55 0t-10 34-45-34z" fill="#7ecb8c"/>
      <path d="M0 660Q600 520 1200 660V800H0z" fill="#d9d8e2"/><g fill="#bdbccb"><ellipse cx="240" cy="700" rx="80" ry="24"/><ellipse cx="560" cy="650" rx="54" ry="15"/><ellipse cx="830" cy="730" rx="100" ry="28"/><ellipse cx="1060" cy="680" rx="46" ry="13"/></g>`,
  },
  {
    id: 'snow', name: 'ゆきやま',
    art: `<rect width="1200" height="800" fill="#bcd9f2"/><path d="M-60 560 260 170 560 560z M420 560 760 110 1130 560z M880 560 1110 270 1330 560z" fill="#8fadd0"/>
      <path d="M260 170 342 277 298 262 262 300 222 262 172 277z M760 110 858 230 806 218 762 262 712 218 668 232z M1110 270 1170 350 1112 336 1048 348z" fill="#fff"/>
      <path d="M0 540Q320 440 660 550T1200 520V800H0z" fill="#eaf4fc"/><path d="M0 660Q400 570 760 670T1200 640V800H0z" fill="#fff"/>
      ${fir(130, 600)}${fir(270, 560, 0.7)}${fir(1080, 610, 1.1)}
      <path d="M640 640a130 130 0 0 1 260 0z" fill="#d3e6f5"/><path d="M655 580H885M680 545H860M725 580V640M815 580V640M770 512V545" stroke="#aecbe2" stroke-width="6"/><path d="M730 640a40 46 0 0 1 80 0z" fill="#6d8fb0"/>
      ${circles('#fff', [[80, 90, 9], [200, 60, 7], [380, 120, 9], [520, 50, 8], [600, 200, 7], [900, 70, 9], [1010, 170, 8], [1140, 80, 9], [470, 280, 7], [60, 260, 8]])}`,
  },
  {
    id: 'room', name: 'おへや',
    art: `<rect width="1200" height="800" fill="#ffe9cf"/>${rects('#ffdfba', 60, 560, Array.from({ length: 10 }, (_, i) => [i * 120, 0]))}
      <rect y="560" width="1200" height="240" fill="#d9a877"/><path d="M0 620H1200M0 690H1200M0 760H1200" stroke="#c79563" stroke-width="5"/><rect y="545" width="1200" height="22" fill="#fff"/>
      <rect x="120" y="90" width="330" height="270" rx="14" fill="#fff"/><rect x="142" y="112" width="286" height="226" fill="#a9def5"/>${cloud(220, 210, 0.7)}<path d="M285 112V338M142 225H428" stroke="#fff" stroke-width="14"/>
      <path d="M96 72H200Q190 240 96 380zM474 72H370Q380 240 474 380z" fill="#f59a9a"/><rect x="80" y="62" width="410" height="18" rx="9" fill="#a0714c"/>
      <rect x="620" y="170" width="480" height="20" rx="6" fill="#a0714c"/><rect x="620" y="330" width="480" height="20" rx="6" fill="#a0714c"/>
      ${rects('#6fb3d9', 30, 90, [[650, 80], [720, 80]], 4)}${rects('#f2a03f', 30, 100, [[685, 70]], 4)}${rects('#7cc08a', 30, 80, [[755, 90]], 4)}
      <ellipse cx="600" cy="690" rx="350" ry="78" fill="#8fcfc4"/><ellipse cx="600" cy="690" rx="270" ry="56" fill="#c9ebe4"/>`,
  },
].map((s) => ({ ...s, svg: `<svg viewBox="0 0 1200 800" aria-hidden="true">${s.art}</svg>` }));
