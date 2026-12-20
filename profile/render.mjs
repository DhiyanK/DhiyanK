import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';

const CONFIG_PATH = path.resolve('profile/config.json');
const DATA_PATH = path.resolve('profile/data/github.json');
const AVATAR_PATH = path.resolve('profile/avatar.jpg');
const CARDS_DIR = path.resolve('profile/cards');

const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

let data = null;
let isSample = false;
try {
  data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
} catch {
  isSample = true;
  data = buildSampleData();
}

function buildSampleData() {
  const weeks = [];
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - 364);
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  let cur = new Date(start);
  let total = 0;
  for (let w = 0; w < 52; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const r = rand();
      const count = r > 0.78 ? Math.floor(r * 12) : r > 0.45 ? Math.floor(r * 4) + 1 : 0;
      total += count;
      days.push({ date: cur.toISOString().slice(0, 10), contributionCount: count });
      cur.setDate(cur.getDate() + 1);
    }
    weeks.push({ contributionDays: days });
  }
  return {
    stats: { commits: 428, prs: 24, issues: 15, stars: 32, repos: 18 },
    calendar: { totalContributions: total, weeks },
    streaks: {
      total,
      longest: { count: 21, start: '2026-02-01', end: '2026-02-21' },
      current: { count: 5, start: '2026-12-15', end: '2026-12-19' },
    },
    languages: [
      { name: 'Python', percent: 42, color: '#F07124' },
      { name: 'C', percent: 24, color: '#FFAE5C' },
      { name: 'JavaScript', percent: 18, color: '#B8521A' },
      { name: 'Shell', percent: 10, color: '#D99B66' },
      { name: 'Other', percent: 6, color: '#6B5D51' },
    ],
  };
}

// Braun / Teenage Engineering / P3 Amber CRT palette — harmonizes with the ginger coding cat
const THEMES = {
  light: {
    bg: '#F4F1EA',
    border: '#DDD6C9',
    text: '#1C1814',
    muted: '#6E6459',
    tileBg: '#ECE7DD',
    ghost: '#E8E2D6',
    accent: '#D45512',
    accentBright: '#7E2E08',
    sq: ['#E6DFD3', '#F4C9A3', '#E89151', '#D45512', '#7E2E08'],
    langPalette: ['#D45512', '#E89151', '#7E2E08', '#C2743B', '#523421', '#94887A'],
    streakFill: '#7E2E08',
    streakStroke: '#D45512',
  },
  dark: {
    bg: '#0E0C0A',
    border: '#26211C',
    text: '#F3EDE4',
    muted: '#9A8E80',
    tileBg: '#161310',
    ghost: '#1A1612',
    accent: '#F07124',
    accentBright: '#FFAE5C',
    sq: ['#1A1511', '#4E260D', '#8C3E10', '#D9621B', '#FF9F4D'],
    langPalette: ['#F07124', '#FFAE5C', '#B8521A', '#D99B66', '#7A3B1B', '#6B5D51'],
    streakFill: '#FFAE5C',
    streakStroke: '#FFE0BD',
  },
};

const FONT = `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const shortHash = (text) => crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);

function seededRand(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let s = h >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function wrapText(text, maxChars = 64, maxLines = 2) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= maxChars) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  if (lines.length < maxLines && words.length > usedWords) {
    let rest = words.slice(usedWords).join(' ');
    if (rest.length > maxChars) rest = `${rest.slice(0, maxChars - 1).trimEnd()}…`;
    lines.push(rest);
  } else if (line && lines.length < maxLines) {
    lines.push(line);
  }
  return lines.slice(0, maxLines);
}

function findIconPath(name) {
  const slug = name
    .toLowerCase()
    .replace(/\+\+/g, 'plusplus')
    .replace(/\./g, 'dot')
    .replace(/[^a-z0-9]/g, '');
  const overrides = {
    bash: 'gnubash',
    css3: 'css3',
    html5: 'html5',
    kalilinux: 'kalilinux',
    burpsuite: 'burpsuite',
    postgresql: 'postgresql',
    fastapi: 'fastapi',
    wireshark: 'wireshark',
    github: 'github',
    git: 'git',
    docker: 'docker',
    linux: 'linux',
    python: 'python',
    c: 'c',
    cplusplus: 'cplusplus',
    javascript: 'javascript',
    instagram: 'instagram',
    linkedin: 'linkedin',
    email: 'gmail',
  };
  const key = overrides[slug] || slug;
  for (const [, icon] of Object.entries(simpleIcons)) {
    if (icon && icon.slug === key) return icon.path;
  }
  return null;
}

const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

const toHex = (r, g, b) =>
  `#${[r, g, b]
    .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
    .join('')}`;

async function getAvatarGrid(size = 40) {
  try {
    const meta = await sharp(AVATAR_PATH).metadata();
    let pipeline = sharp(AVATAR_PATH);
    // Center crop on the ginger coding cat's face, ears & glasses
    if (meta.width && meta.height && Math.abs(meta.width - meta.height) <= 10 && meta.width >= 1024) {
      const left = Math.round(meta.width * 0.34);
      const top = Math.round(meta.height * 0.12);
      const side = Math.min(
        Math.round(meta.width * 0.54),
        meta.width - left,
        meta.height - top,
      );
      pipeline = pipeline.extract({ left, top, width: side, height: side });
    }
    const { data: raw, info } = await pipeline
      .resize(size, size, { fit: 'cover', position: 'attention' })
      .modulate({ brightness: 1.06, saturation: 1.15 })
      .sharpen({ sigma: 0.7 })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const grid = [];
    const ch = info.channels;
    for (let y = 0; y < size; y++) {
      const row = [];
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * ch;
        const r = raw[i], g = raw[i + 1], b = raw[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        row.push({ r, g, b, lum });
      }
      grid.push(row);
    }
    return grid;
  } catch {
    const grid = [];
    for (let y = 0; y < size; y++) {
      const row = [];
      for (let x = 0; x < size; x++) {
        const dx = (x - size / 2) / (size / 2);
        const dy = (y - size / 2) / (size / 2);
        const dist = Math.sqrt(dx * dx + dy * dy);
        const v = Math.max(0, Math.min(255, Math.floor((1 - dist) * 230)));
        row.push({ r: v, g: Math.round(v * 0.62), b: Math.round(v * 0.28), lum: v * 0.7 });
      }
      grid.push(row);
    }
    return grid;
  }
}

const avatarGrid = await getAvatarGrid(40);

function svgWrap(w, h, t, styles, body, defs = '') {
  const defsBlock = defs ? `\n  <defs>${defs}</defs>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">${defsBlock}
  <style>
    .t { font-family: ${FONT}; fill: ${t.text}; }
    .m { font-family: ${FONT}; fill: ${t.muted}; }
    .a { font-family: ${FONT}; fill: ${t.accent}; }
    .ab { font-family: ${FONT}; fill: ${t.accentBright}; }
    .badge { font-family: ${FONT}; fill: ${t.muted}; font-size: 11px; }
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; opacity: 1 !important; transform: none !important; }
      .ember, .f2, .catZ, .pawTrail { opacity: 0 !important; }
    }
    ${styles}
  </style>
  <rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="14" fill="${t.bg}" stroke="${t.border}" stroke-width="1.5"/>
  ${body}
</svg>`;
}

// Tiny pixel-art ginger pet cat sprites (pure rounded-square pixels matching the profile aesthetic)
const CAT_SPRITES = {
  runA: [
    'd.........p.p',
    '.p.......pppp',
    '..p.....pplep',
    '..ppppppppppl',
    '..pdppdpppp..',
    '..pppppppp...',
    '.p.p....p.p..',
    'p..........p.',
  ],
  runB: [
    '..........p.p',
    'dp.......pppp',
    '.p......pplep',
    '..ppppppppppl',
    '..pdppdpppp..',
    '..pppppppp...',
    '...p.p..p.p..',
    '....p...p....',
  ],
  sleep: [
    '..p...p......',
    '.ppppppp.....',
    '.ppdppdp.....',
    '.pplnlppdpp..',
    'pppdppdppdpp.',
    'ppppppppplpp.',
    '.pppppppppp..',
  ],
  sitA: [
    '.p...p...',
    '.ppppp...',
    '.pepep...',
    '.pplpp...',
    '..plp..p.',
    '.ppdpp..p',
    '.ppppp..p',
    '.ppppp.p.',
    '.plllpp..',
    '.pp.pp...',
  ],
  sitB: [
    '.p...p...',
    '.ppppp...',
    '.pepep...',
    '.pplpp...',
    '..plp...p',
    '.ppdpp.p.',
    '.ppppp.p.',
    '.ppppp.p.',
    '.plllpp..',
    '.pp.pp...',
  ],
  sitBlink: [
    '.p...p...',
    '.ppppp...',
    '.pdpdp...',
    '.pplpp...',
    '..plp..p.',
    '.ppdpp..p',
    '.ppppp..p',
    '.ppppp.p.',
    '.plllpp..',
    '.pp.pp...',
  ],
  loaf: [
    '.p...p......',
    '.ppppp......',
    '.pepep......',
    '.pplppppp...',
    'ppppdppdpp..',
    'ppplpppppp..',
    '.pppppppp...',
  ],
  loafBlink: [
    '.p...p......',
    '.ppppp......',
    '.pdpdp......',
    '.pplppppp...',
    'ppppdppdpp..',
    'ppplpppppp..',
    '.pppppppp...',
  ],
  stretch: [
    '...........p.',
    '..........p..',
    '.........p...',
    '.p.p....pp...',
    '.pppp..pdp...',
    '.pepppppppp..',
    '..ppplppppp..',
    '....p....p.p.',
    '...p......p..',
  ],
  peek: [
    '.p.....p.',
    'ppp...ppp',
    'ppppppppp',
    'ppepppepp',
    'ppplnlppp',
    'ppppppppp',
  ],
  yarn: [
    '..yyy.',
    '.ydyyy',
    '.yyydy',
    '.ydyyy',
    '..yyy.',
    'd.....',
  ],
  paw: [
    '.p.p.',
    'p...p',
    '.ppp.',
    '.ppp.',
  ],
};

function catPalette(mode) {
  return mode === 'dark'
    ? { p: '#F07124', l: '#FFD9AE', d: '#7A320C', e: '#14100D', n: '#F29F9B', y: '#FFAE5C' }
    : { p: '#D45512', l: '#F4CDA4', d: '#6E2A08', e: '#1C1814', n: '#E07A76', y: '#E89151' };
}

function drawSprite(grid, ox, oy, px, mode, gap = 0.35, r = 0.8) {
  const pal = catPalette(mode);
  let out = '';
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const ch = grid[y][x];
      if (ch === '.' || !pal[ch]) continue;
      out += `<rect x="${(ox + x * px).toFixed(1)}" y="${(oy + y * px).toFixed(1)}" width="${(px - gap).toFixed(1)}" height="${(px - gap).toFixed(1)}" rx="${r}" fill="${pal[ch]}"/>`;
    }
  }
  return out;
}

function sampleBadge(w) {
  if (!isSample) return '';
  return `<text x="${w - 28}" y="30" text-anchor="end" class="badge">Sample data</text>`;
}

function renderHeader(mode) {
  const t = THEMES[mode];
  const w = 1280, h = 420;
  const styles = `
    @keyframes settle {
      0%, 100% { transform: translateY(0px); opacity: 0.96; }
      50% { transform: translateY(-2.4px); opacity: 1; }
    }
    @keyframes cursorBlink {
      0%, 48% { opacity: 1; }
      52%, 96% { opacity: 0; }
      100% { opacity: 1; }
    }
    @keyframes emberLift {
      0% { transform: translateY(4px); opacity: 0; }
      22% { opacity: 0.85; }
      72% { opacity: 0.55; }
      100% { transform: translateY(-22px); opacity: 0; }
    }
    .n { transform-box: fill-box; transform-origin: center; animation: settle 9s ease-in-out infinite; }
    .cur { animation: cursorBlink 1.15s steps(1, end) infinite; }
    .ember { transform-box: fill-box; transform-origin: center; animation: emberLift 11s ease-in-out infinite; }
  `;

  // Left: 40x40 crisp silkscreen ginger cat portrait (exact original square grid position)
  const cell = 8.4;
  const gap = 1.2;
  const ox = 40;
  const oy = (h - 40 * cell) / 2;
  let portraitSvg = '';
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const { r, g, b, lum } = avatarGrid[y][x];
      const warmth = r - b;
      const isTopBg = y < 7 && warmth < 48 && lum < 145;
      const isUpperBg = y < 14 && warmth < 38 && lum < 130;
      const isSideBg = (x < 8 || x > 32) && y < 22 && warmth < 32 && lum < 110;
      const isEdgeMug = x < 3 && y < 26 && warmth < 42;
      const isCornerDark = lum < 36 && warmth < 18;
      const px = (ox + x * cell).toFixed(1);
      const py = (oy + y * cell).toFixed(1);
      const sz = (cell - gap).toFixed(1);

      if (isTopBg || isUpperBg || isSideBg || isEdgeMug || isCornerDark) {
        if (mode === 'dark' && lum > 18 && !isTopBg && !isEdgeMug) {
          portraitSvg += `<rect x="${px}" y="${py}" width="${sz}" height="${sz}" rx="1.6" fill="#181411"/>`;
        }
        continue;
      }

      const qr = Math.round(r / 12) * 12;
      const qg = Math.round(g / 12) * 12;
      const qb = Math.round(b / 12) * 12;
      portraitSvg += `<rect x="${px}" y="${py}" width="${sz}" height="${sz}" rx="1.6" fill="${toHex(qr, qg, qb)}"/>`;
    }
  }

  // Subtle handful of stray amber squares drifting quietly upward near the top edge (zero-G nod)
  const embers = [
    [ox + 33 * cell, oy + 4 * cell, t.accent, 0],
    [ox + 36 * cell, oy + 7 * cell, t.accentBright, -3.6],
    [ox + 28 * cell, oy + 1 * cell, t.sq[2], -6.4],
    [ox + 8 * cell, oy + 3 * cell, t.accent, -2.1],
    [ox + 38 * cell, oy + 13 * cell, t.sq[3], -8.2],
  ];
  const emberSvg = embers
    .map(
      ([ex, ey, col, delay]) =>
        `<rect class="ember" x="${ex.toFixed(1)}" y="${ey.toFixed(1)}" width="${(cell - gap).toFixed(1)}" height="${(cell - gap).toFixed(1)}" rx="1.6" fill="${col}" opacity="0" style="animation-delay:${delay}s"/>`,
    )
    .join('');

  // Right: crisp 5x7 pixel wordmark "DHIYAN" with calm, out-of-phase float
  const name = (config.headerName || config.username).toUpperCase().slice(0, 8);
  const cols = name.length * 6 - 1;
  const nCell = Math.min(21, Math.floor(760 / cols));
  const nGap = 3;
  const nx = 445;
  const ny = 100;
  let nameSvg = '';
  for (let i = 0; i < name.length; i++) {
    const glyph = FONT_5X7[name[i]] || FONT_5X7[' '];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        const colIdx = i * 6 + c;
        const gx = nx + colIdx * nCell;
        const gy = ny + r * nCell;
        const on = glyph[r][c] === '1';
        const color = on ? t.accent : t.ghost;
        const delay = (colIdx * -0.22 - r * 0.04).toFixed(2);
        nameSvg += `<rect class="${on ? 'n' : ''}" x="${gx}" y="${gy}" width="${nCell - nGap}" height="${nCell - nGap}" rx="3" fill="${color}"${on ? ` style="animation-delay:${delay}s"` : ''}/>`;
      }
    }
  }

  const metaLine = `${config.location}  ·  @${config.username}`;
  const cursorX = nx + 24 + Math.round(metaLine.length * 8.95);

  // Cute curled-up sleeping pet cat tucked in bottom-right corner with breathing & floating zzz
  const sleepStyles = `
    @keyframes catBreathe {
      0%, 100% { transform: scaleY(1); }
      50% { transform: scaleY(0.94); }
    }
    @keyframes zFloat {
      0% { transform: translate(0px, 4px); opacity: 0; }
      25% { opacity: 0.78; }
      80% { opacity: 0.45; }
      100% { transform: translate(8px, -22px); opacity: 0; }
    }
    .catSleep { transform-box: fill-box; transform-origin: bottom center; animation: catBreathe 4.2s ease-in-out infinite; }
    .catZ { animation: zFloat 4.8s ease-in-out infinite; font-family: ${FONT}; fill: ${t.muted}; font-weight: 700; }
  `;
  const sleepX = 1178, sleepY = 342;
  const sleepCat = `
    <g class="catSleep">${drawSprite(CAT_SPRITES.sleep, sleepX, sleepY, 4.2, mode, 0.4, 0.9)}</g>
    <text class="catZ" x="${sleepX + 18}" y="${sleepY - 2}" font-size="11" opacity="0">z</text>
    <text class="catZ" x="${sleepX + 26}" y="${sleepY - 12}" font-size="13" opacity="0" style="animation-delay:-1.6s">z</text>
    <text class="catZ" x="${sleepX + 35}" y="${sleepY - 22}" font-size="10" opacity="0" style="animation-delay:-3.2s">z</text>
  `;

  const body = `
    ${portraitSvg}
    ${emberSvg}
    ${nameSvg}
    <text x="${nx}" y="306" class="t" font-size="22" font-weight="600">${esc(config.role)}</text>
    <text x="${nx}" y="340" class="m" font-size="16"><tspan fill="${t.accent}">●</tspan> ${esc(metaLine)}</text>
    <rect class="cur" x="${cursorX}" y="327" width="8.5" height="16" rx="1.5" fill="${t.accent}"/>
    ${sleepCat}
  `;
  return svgWrap(w, h, t, styles + sleepStyles, body);
}

function renderAbout(mode) {
  const t = THEMES[mode];
  const w = 1280, h = 280;
  const styles = `
    @keyframes beamDrift {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: -24; }
    }
    @keyframes rowDock {
      0%, 6% { opacity: 0.35; transform: translateX(-6px); }
      18%, 86% { opacity: 1; transform: translateX(0px); }
      95%, 100% { opacity: 0.35; transform: translateX(-6px); }
    }
    .beam { animation: beamDrift 10s linear infinite; }
    .row { animation: rowDock 12s ease-in-out infinite; }
  `;
  const startY = 82;
  const stepY = 46;
  const xLine = 48;
  const endY = startY + (config.about.length - 1) * stepY;

  let rows = `<line class="beam" x1="${xLine}" y1="${startY}" x2="${xLine}" y2="${endY}" stroke="${t.sq[2]}" stroke-width="2" stroke-dasharray="4 4"/>`;
  config.about.forEach((item, i) => {
    const y = startY + i * stepY;
    const hash = shortHash(item.message + item.date);
    const delay = (i * 0.25).toFixed(2);
    const head = i === 0 ? ` <tspan fill="${t.accent}" font-weight="600">(HEAD -&gt; main)</tspan>` : '';
    const dotFill = i === 0 ? t.accent : t.bg;
    rows += `
      <g class="row" style="animation-delay:${delay}s">
        <circle cx="${xLine}" cy="${y}" r="5.5" fill="${dotFill}" stroke="${t.accent}" stroke-width="2.2"/>
        <text x="72" y="${y + 5}" class="t" font-size="15">
          <tspan fill="${t.accent}" font-weight="700">${hash}</tspan>${head}  ${esc(item.message)}
        </text>
        <text x="${w - 36}" y="${y + 5}" text-anchor="end" class="m" font-size="13">${esc(item.date)}</text>
      </g>
    `;
  });

  const sitStyles = `
    @keyframes tailA { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
    @keyframes tailB { 0%, 49% { opacity: 0; } 50%, 100% { opacity: 1; } }
    @keyframes blinkOn { 0%, 91%, 97%, 100% { opacity: 0; } 92%, 96% { opacity: 1; } }
    .sA { animation: tailA 1.6s steps(1, end) infinite; }
    .sB { animation: tailB 1.6s steps(1, end) infinite; }
    .sBlink { animation: blinkOn 5.2s steps(1, end) infinite; }
  `;
  const sitX = 1208, sitY = 18;
  const sitCat = `
    <g class="sA">${drawSprite(CAT_SPRITES.sitA, sitX, sitY, 3.0, mode, 0.3, 0.7)}</g>
    <g class="sB f2" opacity="0">${drawSprite(CAT_SPRITES.sitB, sitX, sitY, 3.0, mode, 0.3, 0.7)}</g>
    <g class="sBlink f2" opacity="0">${drawSprite(CAT_SPRITES.sitBlink, sitX, sitY, 3.0, mode, 0.3, 0.7)}</g>
  `;

  const body = `
    <text x="36" y="42" class="m" font-size="14" font-weight="600"><tspan fill="${t.accent}">■</tspan> about · git log --graph --oneline</text>
    ${sitCat}
    ${rows}
  `;
  return svgWrap(w, h, t, styles + sitStyles, body);
}

function renderStack(mode) {
  const t = THEMES[mode];
  const w = 1280, h = 300;
  const styles = `
    @keyframes tileFloat {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-2.8px); }
    }
    .tile { animation: tileFloat 12s ease-in-out infinite; }
  `;
  const cols = 8;
  const tileW = 140, tileH = 98, gap = 14;
  const ox = 31, oy = 68;
  let tiles = '';
  config.stack.slice(0, 16).forEach((name, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = ox + c * (tileW + gap);
    const y = oy + r * (tileH + gap);
    const d = findIconPath(name);
    const dur = (10.5 + ((i * 5) % 4) * 0.9).toFixed(1);
    const delay = (-(i * 0.72)).toFixed(2);
    const iconSvg = d
      ? `<g transform="translate(${x + tileW / 2 - 14}, ${y + 20}) scale(1.16)"><path d="${d}" fill="${t.text}"/></g>`
      : `<rect x="${x + tileW / 2 - 12}" y="${y + 22}" width="24" height="24" rx="5" fill="none" stroke="${t.accent}" stroke-width="2.5"/>`;
    tiles += `
      <g class="tile" style="animation-duration:${dur}s;animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${t.tileBg}" stroke="${t.border}"/>
        ${iconSvg}
        <text x="${x + tileW / 2}" y="${y + 78}" text-anchor="middle" class="m" font-size="12" font-weight="600">${esc(name)}</text>
      </g>
    `;
  });

  const chaseDefs = `<clipPath id="stk-run-${mode}"><rect x="760" y="12" width="490" height="48"/></clipPath>`;
  const chaseStyles = `
    @keyframes chaseRun {
      0% { transform: translateX(-60px); opacity: 0; }
      8% { opacity: 1; }
      86% { opacity: 1; }
      96%, 100% { transform: translateX(480px); opacity: 0; }
    }
    @keyframes yarnRoll {
      0% { transform: translateX(0px) rotate(0deg); }
      100% { transform: translateX(0px) rotate(360deg); }
    }
    @keyframes runF1 { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
    @keyframes runF2 { 0%, 49% { opacity: 0; } 50%, 100% { opacity: 1; } }
    .chaser { animation: chaseRun 10.5s linear infinite; }
    .yarnSpin { transform-box: fill-box; transform-origin: center; animation: yarnRoll 1.4s linear infinite; }
    .rf1 { animation: runF1 0.34s steps(1, end) infinite; }
    .rf2 { animation: runF2 0.34s steps(1, end) infinite; }
  `;
  const chaseCat = `
    <g clip-path="url(#stk-run-${mode})">
      <g class="chaser">
        <g class="rf1">${drawSprite(CAT_SPRITES.runA, 780, 24, 3.0, mode, 0.3, 0.7)}</g>
        <g class="rf2 f2" opacity="0">${drawSprite(CAT_SPRITES.runB, 780, 24, 3.0, mode, 0.3, 0.7)}</g>
        <g class="yarnSpin">${drawSprite(CAT_SPRITES.yarn, 834, 32, 2.7, mode, 0.25, 0.7)}</g>
      </g>
    </g>
  `;

  const body = `
    <text x="36" y="42" class="m" font-size="14" font-weight="600"><tspan fill="${t.accent}">■</tspan> stack</text>
    ${chaseCat}
    ${tiles}
  `;
  return svgWrap(w, h, t, styles + chaseStyles, body, chaseDefs);
}

function renderStats(mode) {
  const t = THEMES[mode];
  const w = 630, h = 290;
  const styles = `
    @keyframes rise {
      0%, 6% { opacity: 0.28; transform: translateY(12px); }
      18%, 82% { opacity: 1; transform: translateY(0px); }
      94%, 100% { opacity: 0.28; transform: translateY(12px); }
    }
    .blk { animation: rise 12s ease-in-out infinite; }
  `;
  const items = [
    ['Commits', data.stats.commits],
    ['PRs', data.stats.prs],
    ['Issues', data.stats.issues],
    ['Stars', data.stats.stars],
    ['Repos', data.stats.repos],
  ];
  const maxLog = Math.max(1, ...items.map(([, v]) => Math.log10((v || 0) + 1)));
  const maxBlocks = 10;
  let bars = '';
  items.forEach(([label, val], i) => {
    const num = Math.max(0, Number(val) || 0);
    const x = 66 + i * 108;
    const blocks =
      num === 0
        ? 0
        : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(num + 1) / maxLog) * maxBlocks)));
    if (blocks === 0) {
      bars += `<rect x="${x}" y="232" width="64" height="4" rx="2" fill="${t.sq[0]}"/>`;
      bars += `<text x="${x + 32}" y="218" text-anchor="middle" class="m" font-size="14" font-weight="700">0</text>`;
    } else {
      for (let b = 0; b < blocks; b++) {
        const y = 224 - b * 16;
        const color = t.sq[Math.min(4, 1 + Math.floor((b / maxBlocks) * 3.9))];
        const delay = (i * 0.14 + b * 0.05).toFixed(2);
        bars += `<rect class="blk" x="${x}" y="${y}" width="64" height="12" rx="3" fill="${color}" style="animation-delay:${delay}s"/>`;
      }
      const topY = 224 - blocks * 16 + 2;
      bars += `<text x="${x + 32}" y="${topY}" text-anchor="middle" class="t" font-size="14" font-weight="700">${num}</text>`;
    }
    bars += `<text x="${x + 32}" y="258" text-anchor="middle" class="m" font-size="12">${label}</text>`;
  });

  const loafStyles = `
    @keyframes loafPurr { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(0.95); } }
    @keyframes loafBlink { 0%, 88%, 95%, 100% { opacity: 0; } 89%, 94% { opacity: 1; } }
    .loafBody { transform-box: fill-box; transform-origin: bottom center; animation: loafPurr 3.2s ease-in-out infinite; }
    .lBlink { animation: loafBlink 6.0s steps(1, end) infinite; }
  `;
  const loafCat = `
    <g class="loafBody">
      ${drawSprite(CAT_SPRITES.loaf, 120, 22, 2.8, mode, 0.28, 0.65)}
      <g class="lBlink f2" opacity="0">${drawSprite(CAT_SPRITES.loafBlink, 120, 22, 2.8, mode, 0.28, 0.65)}</g>
    </g>
  `;

  const body = `
    <text x="32" y="40" class="m" font-size="14" font-weight="600"><tspan fill="${t.accent}">■</tspan> stats</text>
    ${loafCat}
    ${sampleBadge(w)}
    ${bars}
  `;
  return svgWrap(w, h, t, styles + loafStyles, body);
}

function renderLanguages(mode) {
  const t = THEMES[mode];
  const w = 630, h = 290;
  const styles = `
    @keyframes lift {
      0%, 100% { transform: translateY(0px); opacity: 0.94; }
      45%, 60% { transform: translateY(-2.5px); opacity: 1; }
    }
    .lq { animation: lift 11s ease-in-out infinite; }
  `;
  // Drop 0% languages and roll rounding remainder into "Other" so the 10x10 grid adds up cleanly to 100%
  const nonZero = (data.languages || [])
    .filter((l) => Number(l.percent) > 0)
    .slice(0, 6)
    .map((l) => ({ name: l.name, percent: Math.round(Number(l.percent)) }));
  const sum = nonZero.reduce((acc, l) => acc + l.percent, 0);
  if (sum > 0 && sum < 100) {
    const rem = 100 - sum;
    const existingOther = nonZero.find((l) => l.name.toLowerCase() === 'other');
    if (existingOther) existingOther.percent += rem;
    else if (nonZero.length < 6) nonZero.push({ name: 'Other', percent: rem });
    else nonZero[nonZero.length - 1].percent += rem;
  }
  const langs = nonZero.map((l, i) => ({
    ...l,
    displayColor: t.langPalette[i % t.langPalette.length],
  }));
  const cells = [];
  langs.forEach((l) => {
    for (let i = 0; i < l.percent && cells.length < 100; i++) cells.push(l.displayColor);
  });
  while (cells.length < 100) cells.push(t.sq[0]);

  const rand = seededRand('lang-grid');
  let grid = '';
  const size = 18, gap = 3, ox = 36, oy = 62;
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const isFloat = rand() > 0.78 && cells[i] !== t.sq[0];
    const delay = (-rand() * 10).toFixed(2);
    grid += `<rect class="${isFloat ? 'lq' : ''}" x="${ox + c * (size + gap)}" y="${oy + r * (size + gap)}" width="${size}" height="${size}" rx="3" fill="${cells[i]}"${isFloat ? ` style="animation-delay:${delay}s"` : ''}/>`;
  }

  let legend = '';
  langs.forEach((l, i) => {
    const ly = 82 + i * 32;
    legend += `
      <rect x="280" y="${ly - 11}" width="12" height="12" rx="3" fill="${l.displayColor}"/>
      <text x="302" y="${ly}" class="t" font-size="14" font-weight="600">${esc(l.name)}</text>
      <text x="${w - 36}" y="${ly}" text-anchor="end" class="m" font-size="13">${l.percent}%</text>
    `;
  });

  const body = `
    <text x="32" y="40" class="m" font-size="14" font-weight="600"><tspan fill="${t.accent}">■</tspan> languages (1 square = 1%)</text>
    ${sampleBadge(w)}
    ${grid}
    ${legend}
  `;
  return svgWrap(w, h, t, styles, body);
}

function renderStreak(mode) {
  const t = THEMES[mode];
  const w = 1280, h = 250;
  const styles = `
    @keyframes surge {
      0%, 14% { opacity: 0.7; transform: translateY(0px); }
      38%, 70% { opacity: 1; transform: translateY(-2px); }
      92%, 100% { opacity: 0.7; transform: translateY(0px); }
    }
    .st { animation: surge 11s ease-in-out infinite; }
  `;
  const weeks = data.calendar.weeks.slice(-52);
  const { start: ls, end: le } = data.streaks.longest;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let cal = '';
  let monthLabels = '';
  let lastMonth = -1;
  let lastMonthX = -99;
  const size = 13, gap = 3.5, ox = 36, oy = 82;
  weeks.forEach((wk, wi) => {
    const firstDate = wk.contributionDays?.[0]?.date;
    if (firstDate) {
      const m = Number(firstDate.slice(5, 7)) - 1;
      const mx = ox + wi * (size + gap);
      if (m >= 0 && m < 12 && m !== lastMonth && mx - lastMonthX >= 34) {
        monthLabels += `<text x="${mx.toFixed(1)}" y="71" class="m" font-size="10.5">${MONTHS[m]}</text>`;
        lastMonth = m;
        lastMonthX = mx;
      }
    }
    wk.contributionDays.forEach((d, di) => {
      const cnt = d.contributionCount;
      const lvl = cnt === 0 ? 0 : cnt < 3 ? 1 : cnt < 6 ? 2 : cnt < 10 ? 3 : 4;
      const inLongest = ls && le && d.date >= ls && d.date <= le;
      const color = inLongest ? t.streakFill : t.sq[lvl];
      const stroke = inLongest ? ` stroke="${t.streakStroke}" stroke-width="0.9"` : '';
      const delay = inLongest ? ` style="animation-delay:-${((wi * 0.08 + di * 0.02) % 4).toFixed(2)}s"` : '';
      cal += `<rect class="${inLongest ? 'st' : ''}" x="${(ox + wi * (size + gap)).toFixed(1)}" y="${(oy + di * (size + gap)).toFixed(1)}" width="${size}" height="${size}" rx="2.5" fill="${color}"${stroke}${delay}/>`;
    });
  });

  // Compact contribution scale legend
  let scaleSvg = `<text x="${ox}" y="220" class="m" font-size="10.5">Less</text>`;
  t.sq.forEach((c, idx) => {
    scaleSvg += `<rect x="${ox + 34 + idx * 14}" y="210" width="10.5" height="10.5" rx="2" fill="${c}"/>`;
  });
  scaleSvg += `<text x="${ox + 109}" y="220" class="m" font-size="10.5">More</text>`;

  const dayWord = (n) => `${n} day${n === 1 ? '' : 's'}`;
  const stretchStyles = `
    @keyframes stretchEase {
      0%, 100% { transform: scaleX(1) scaleY(1); }
      45%, 60% { transform: scaleX(1.06) scaleY(0.93); }
    }
    .catStretch { transform-box: fill-box; transform-origin: bottom center; animation: stretchEase 7.5s ease-in-out infinite; }
  `;
  const stretchCat = `<g class="catStretch">${drawSprite(CAT_SPRITES.stretch, 1148, 174, 3.8, mode, 0.35, 0.85)}</g>`;

  const statsX = 935;
  const body = `
    <text x="36" y="42" class="m" font-size="14" font-weight="600"><tspan fill="${t.accent}">■</tspan> contributions &amp; streak</text>
    ${sampleBadge(w)}
    ${monthLabels}
    ${cal}
    ${scaleSvg}
    <text x="${statsX}" y="96" class="m" font-size="12">TOTAL</text>
    <text x="${statsX}" y="128" class="t" font-size="28" font-weight="700">${data.streaks.total}</text>
    <text x="${statsX}" y="172" class="m" font-size="12">CURRENT STREAK</text>
    <text x="${statsX}" y="200" class="${data.streaks.current.count > 0 ? 't' : 'm'}" font-size="22" font-weight="700">${dayWord(data.streaks.current.count)}</text>
    <text x="${statsX + 165}" y="96" class="m" font-size="12">LONGEST STREAK</text>
    <text x="${statsX + 165}" y="128" class="a" font-size="28" font-weight="700">${dayWord(data.streaks.longest.count)}</text>
    <text x="${statsX + 165}" y="152" class="m" font-size="11">${esc(ls)} → ${esc(le)}</text>
    ${stretchCat}
  `;
  return svgWrap(w, h, t, styles + stretchStyles, body);
}

function renderProjectsHeading(mode) {
  const t = THEMES[mode];
  const defs = `<clipPath id="ph-clip-${mode}"><rect x="1" y="1" width="1278" height="60" rx="14"/></clipPath>`;
  const styles = `
    @keyframes peekUp {
      0%, 16% { transform: translateY(14px); }
      30%, 68% { transform: translateY(0px); }
      84%, 100% { transform: translateY(14px); }
    }
    .peeker { animation: peekUp 8s ease-in-out infinite; }
  `;
  const peekCat = `<g clip-path="url(#ph-clip-${mode})"><g class="peeker">${drawSprite(CAT_SPRITES.peek, 1200, 39, 3.9, mode, 0.35, 0.8)}</g></g>`;
  return svgWrap(
    1280,
    62,
    t,
    styles,
    `<text x="36" y="38" class="m" font-size="15" font-weight="600"><tspan fill="${t.accent}">■</tspan> selected projects</text>${peekCat}`,
    defs,
  );
}

function renderProjectCard(p, mode) {
  const t = THEMES[mode];
  const w = 630, h = 176;
  const lines = wrapText(p.description, 64, 2);
  let tx = 32;
  const tags = (p.tags || [])
    .slice(0, 3)
    .map((tg) => {
      const label = String(tg);
      const pillW = Math.max(82, Math.round(label.length * 7.2 + 24));
      const el = `<rect x="${tx}" y="126" width="${pillW}" height="24" rx="6" fill="${t.tileBg}" stroke="${t.border}"/><text x="${tx + pillW / 2}" y="142" text-anchor="middle" class="m" font-size="11">${esc(label)}</text>`;
      tx += pillW + 10;
      return el;
    })
    .join('');

  const langLabel = String(p.language ?? '');
  const langDotX = w - 32 - Math.round(langLabel.length * 7.4) - 12;
  const body = `
    <text x="32" y="44" class="t" font-size="20" font-weight="700">${esc(p.name)}</text>
    <circle cx="${langDotX}" cy="38" r="4.5" fill="${t.accent}"/>
    <text x="${w - 32}" y="42" text-anchor="end" class="m" font-size="12">${esc(langLabel)}</text>
    ${lines.map((ln, i) => `<text x="32" y="${80 + i * 20}" class="m" font-size="13">${esc(ln)}</text>`).join('')}
    ${tags}
  `;
  return svgWrap(w, h, t, '', body);
}

function renderLinkCard(label, key, mode) {
  const t = THEMES[mode];
  const w = 410, h = 64;
  const d = findIconPath(key);
  const icon = d
    ? `<g transform="translate(26, 20) scale(1.0)"><path d="${d}" fill="${t.accent}"/></g>`
    : `<rect x="28" y="22" width="20" height="20" rx="4" fill="${t.accent}"/>`;
  const body = `
    ${icon}
    <text x="64" y="38" class="t" font-size="16" font-weight="600">${esc(label)}</text>
    <text x="${w - 26}" y="38" text-anchor="end" class="m" font-size="14">↗</text>
  `;
  return svgWrap(w, h, t, '', body);
}

function renderFooter(mode) {
  const t = THEMES[mode];
  const w = 1280, h = 104;
  const defs = `<clipPath id="ftr-clip-${mode}"><rect x="12" y="2" width="${w - 24}" height="38"/></clipPath>`;
  const styles = `
    @keyframes barWave {
      0%, 10% { opacity: 0.16; transform: translateY(3px); }
      28%, 74% { opacity: 1; transform: translateY(-2.5px); }
      92%, 100% { opacity: 0.16; transform: translateY(3px); }
    }
    @keyframes footerRun {
      0% { transform: translateX(-140px); opacity: 0; }
      6% { opacity: 1; }
      90% { opacity: 1; }
      100% { transform: translateX(${w - 60}px); opacity: 0; }
    }
    @keyframes fRun1 { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
    @keyframes fRun2 { 0%, 49% { opacity: 0; } 50%, 100% { opacity: 1; } }
    .b { animation: barWave 12s ease-in-out infinite; }
    .fRunner { animation: footerRun 13s linear infinite; }
    .fr1 { animation: fRun1 0.3s steps(1, end) infinite; }
    .fr2 { animation: fRun2 0.3s steps(1, end) infinite; }
  `;
  // Start inside the visible track so static previews & reduced-motion show the full cat + mouse + paws
  const paws = `
    <g class="pawTrail" opacity="0.24">${drawSprite(CAT_SPRITES.paw, 72, 24, 2.0, mode, 0.25, 0.5)}</g>
    <g class="pawTrail" opacity="0.14">${drawSprite(CAT_SPRITES.paw, 54, 25, 1.9, mode, 0.25, 0.5)}</g>
    <g class="pawTrail" opacity="0.08">${drawSprite(CAT_SPRITES.paw, 36, 24, 1.8, mode, 0.25, 0.5)}</g>
  `;
  const mouse = `
    <g transform="translate(178, 28)">
      <rect x="0" y="3" width="4" height="1.5" rx="0.7" fill="${t.muted}" opacity="0.8"/>
      <rect x="4" y="1" width="9" height="5" rx="2.2" fill="${t.muted}"/>
      <rect x="11" y="0" width="2.5" height="2.5" rx="1" fill="${t.muted}"/>
      <rect x="12.5" y="2.5" width="2" height="2" rx="1" fill="${t.accent}"/>
    </g>
  `;
  const runningCat = `
    <g clip-path="url(#ftr-clip-${mode})">
      <g class="fRunner">
        ${paws}
        <g class="fr1">${drawSprite(CAT_SPRITES.runA, 90, 11, 3.2, mode, 0.3, 0.7)}</g>
        <g class="fr2 f2" opacity="0">${drawSprite(CAT_SPRITES.runB, 90, 11, 3.2, mode, 0.3, 0.7)}</g>
        ${mouse}
      </g>
    </g>
    <line x1="28" y1="36" x2="${w - 28}" y2="36" stroke="${t.border}" stroke-width="1"/>
  `;

  let bar = '';
  for (let i = 0; i < 32; i++) {
    const color = i > 26 ? t.accentBright : t.accent;
    bar += `<rect class="b" x="${305 + i * 18}" y="58" width="13" height="14" rx="2.5" fill="${color}" style="animation-delay:${(i * 0.05).toFixed(2)}s"/>`;
  }
  const body = `
    ${runningCat}
    <text x="36" y="70" class="t" font-size="15" font-weight="600">$ git push origin main</text>
    ${bar}
    <text x="${w - 36}" y="70" text-anchor="end" class="m" font-size="14">Everything up-to-date ✓</text>
  `;
  return svgWrap(w, h, t, styles, body, defs);
}

await fs.mkdir(CARDS_DIR, { recursive: true });

const cards = [
  ['header', renderHeader],
  ['about', renderAbout],
  ['stack', renderStack],
  ['stats', renderStats],
  ['languages', renderLanguages],
  ['streak', renderStreak],
  ['projects-heading', renderProjectsHeading],
  ['footer', renderFooter],
];

for (const [name, fn] of cards) {
  await fs.writeFile(path.join(CARDS_DIR, `${name}-light.svg`), fn('light'), 'utf8');
  await fs.writeFile(path.join(CARDS_DIR, `${name}-dark.svg`), fn('dark'), 'utf8');
}

for (let i = 0; i < config.projects.length; i++) {
  await fs.writeFile(path.join(CARDS_DIR, `project-${i + 1}-light.svg`), renderProjectCard(config.projects[i], 'light'), 'utf8');
  await fs.writeFile(path.join(CARDS_DIR, `project-${i + 1}-dark.svg`), renderProjectCard(config.projects[i], 'dark'), 'utf8');
}

const linkDefs = [
  ['GitHub', 'github', config.links.github],
  ['LinkedIn', 'linkedin', config.links.linkedin],
  ['Email', 'email', config.links.email],
];
for (const [label, key] of linkDefs) {
  await fs.writeFile(path.join(CARDS_DIR, `link-${key}-light.svg`), renderLinkCard(label, key, 'light'), 'utf8');
  await fs.writeFile(path.join(CARDS_DIR, `link-${key}-dark.svg`), renderLinkCard(label, key, 'dark'), 'utf8');
}

const pic = (name, alt, width = '100%') => `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg">
  <img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${width}">
</picture>`;

const readme = `<div align="center">

${pic('header', `${config.headerName} header`)}

${pic('about', 'About me git log')}

${pic('stack', 'Tech stack')}

${pic('stats', 'GitHub stats', '49%')} ${pic('languages', 'Languages breakdown', '49%')}

${pic('streak', 'Contribution graph and streak')}

${pic('projects-heading', 'Selected projects')}

<a href="${config.projects[0].link}">${pic('project-1', config.projects[0].name, '49%')}</a> <a href="${config.projects[1].link}">${pic('project-2', config.projects[1].name, '49%')}</a>

<a href="${config.projects[2].link}">${pic('project-3', config.projects[2].name, '49%')}</a> <a href="${config.projects[3].link}">${pic('project-4', config.projects[3].name, '49%')}</a>

${linkDefs.map(([label, key, url]) => `<a href="${url}">${pic(`link-${key}`, label, '32%')}</a>`).join(' ')}

${pic('footer', 'Git push footer')}

</div>
`;

await fs.writeFile(path.resolve('README.md'), readme, 'utf8');
console.log(`Rendered SVG cards into profile/cards/ and updated README.md (${isSample ? 'sample data' : 'live GitHub data'}).`);
