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
      { name: 'Python', percent: 42, color: '#E1141A' },
      { name: 'C', percent: 24, color: '#9A0B10' },
      { name: 'JavaScript', percent: 18, color: '#F08A80' },
      { name: 'Shell', percent: 10, color: '#F7C6BF' },
      { name: 'Other', percent: 6, color: '#C94B4B' },
    ],
  };
}

const THEMES = {
  light: {
    bg: '#FBF3EC',
    border: '#EAD3CC',
    text: '#1E0B0C',
    muted: '#7A5E5A',
    tileBg: '#F4E8E1',
    sq: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    portrait: ['#FBF3EC', '#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10', '#4A0508'],
  },
  dark: {
    bg: '#140A0B',
    border: '#2E1A1C',
    text: '#FBF3EC',
    muted: '#A98F8B',
    tileBg: '#1D1011',
    sq: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    portrait: ['#140A0B', '#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E', '#FFD4D6'],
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

async function getAvatarGrid(size = 40) {
  try {
    const raw = await sharp(AVATAR_PATH)
      .resize(size, size, { fit: 'cover', position: 'attention' })
      .grayscale()
      .raw()
      .toBuffer();
    const grid = [];
    for (let y = 0; y < size; y++) {
      const row = [];
      for (let x = 0; x < size; x++) {
        row.push(raw[y * size + x]);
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
        row.push(Math.max(0, Math.min(255, Math.floor((1 - dist) * 230))));
      }
      grid.push(row);
    }
    return grid;
  }
}

const avatarGrid = await getAvatarGrid(40);

function svgWrap(w, h, t, styles, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
  <style>
    .t { font-family: ${FONT}; fill: ${t.text}; }
    .m { font-family: ${FONT}; fill: ${t.muted}; }
    .badge { font-family: ${FONT}; fill: ${t.muted}; font-size: 11px; }
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; opacity: 1 !important; transform: none !important; }
    }
    ${styles}
  </style>
  <rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="14" fill="${t.bg}" stroke="${t.border}" stroke-width="1.5"/>
  ${body}
</svg>`;
}

function sampleBadge(w) {
  if (!isSample) return '';
  return `<text x="${w - 24}" y="28" text-anchor="end" class="badge">Sample data</text>`;
}

function renderHeader(mode) {
  const t = THEMES[mode];
  const w = 1280, h = 420;
  const styles = `
    @keyframes pop {
      0%, 6% { opacity: 0.12; transform: scale(0.8); }
      18%, 82% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0.12; transform: scale(0.8); }
    }
    .p { transform-box: fill-box; transform-origin: center; animation: pop 12s ease-in-out infinite; }
    .n { transform-box: fill-box; transform-origin: center; animation: pop 12s ease-in-out infinite; }
  `;

  // Left: 40x40 portrait
  const cell = 8.4;
  const gap = 1.2;
  const ox = 40;
  const oy = (h - 40 * cell) / 2;
  let portraitSvg = '';
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const val = avatarGrid[y][x];
      let idx = Math.floor((val / 256) * 7);
      if (mode === 'light') idx = 6 - idx;
      const color = t.portrait[idx];
      if (idx === 0) continue;
      const delay = ((x + y) * 0.02).toFixed(2);
      portraitSvg += `<rect class="p" x="${(ox + x * cell).toFixed(1)}" y="${(oy + y * cell).toFixed(1)}" width="${(cell - gap).toFixed(1)}" height="${(cell - gap).toFixed(1)}" rx="1.6" fill="${color}" style="animation-delay:${delay}s"/>`;
    }
  }

  // Right: 5x7 pixel font name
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
        const gx = nx + (i * 6 + c) * nCell;
        const gy = ny + r * nCell;
        const on = glyph[r][c] === '1';
        const color = on ? t.sq[3] : t.sq[0];
        const delay = ((i * 6 + c) * 0.04).toFixed(2);
        nameSvg += `<rect class="${on ? 'n' : ''}" x="${gx}" y="${gy}" width="${nCell - nGap}" height="${nCell - nGap}" rx="3" fill="${color}" ${on ? `style="animation-delay:${delay}s"` : ''}/>`;
      }
    }
  }

  const body = `
    ${portraitSvg}
    ${nameSvg}
    <text x="${nx}" y="305" class="t" font-size="22" font-weight="600">${esc(config.role)}</text>
    <text x="${nx}" y="338" class="m" font-size="16">● ${esc(config.location)}  ·  @${esc(config.username)}</text>
  `;
  return svgWrap(w, h, t, styles, body);
}

function renderAbout(mode) {
  const t = THEMES[mode];
  const w = 1280, h = 280;
  const styles = `
    @keyframes fadeSlide {
      0%, 8% { opacity: 0; transform: translateX(-8px); }
      20%, 82% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; transform: translateX(-8px); }
    }
    .row { animation: fadeSlide 12s ease-in-out infinite; }
  `;
  let rows = '';
  const startY = 82;
  const stepY = 46;
  const xLine = 48;
  config.about.forEach((item, i) => {
    const y = startY + i * stepY;
    const hash = shortHash(item.message + item.date);
    const delay = (i * 0.3).toFixed(2);
    const head = i === 0 ? ` <tspan fill="${t.sq[3]}" font-weight="600">(HEAD -&gt; main)</tspan>` : '';
    rows += `
      <g class="row" style="animation-delay:${delay}s">
        ${i < config.about.length - 1 ? `<line x1="${xLine}" y1="${y + 8}" x2="${xLine}" y2="${y + stepY - 8}" stroke="${t.sq[2]}" stroke-width="2.5"/>` : ''}
        <circle cx="${xLine}" cy="${y}" r="6" fill="${t.sq[3]}"/>
        <text x="72" y="${y + 5}" class="t" font-size="15">
          <tspan fill="${t.sq[3]}" font-weight="700">${hash}</tspan>${head}  ${esc(item.message)}
        </text>
        <text x="${w - 36}" y="${y + 5}" text-anchor="end" class="m" font-size="13">${esc(item.date)}</text>
      </g>
    `;
  });

  const body = `
    <text x="36" y="42" class="m" font-size="14" font-weight="600">■ about · git log --graph --oneline</text>
    ${rows}
  `;
  return svgWrap(w, h, t, styles, body);
}

function renderStack(mode) {
  const t = THEMES[mode];
  const w = 1280, h = 300;
  const styles = `
    @keyframes flipIn {
      0%, 6% { opacity: 0.15; transform: scaleY(0.2); }
      18%, 84% { opacity: 1; transform: scaleY(1); }
      95%, 100% { opacity: 0.15; transform: scaleY(0.2); }
    }
    .tile { transform-box: fill-box; transform-origin: center; animation: flipIn 12s ease-in-out infinite; }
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
    const delay = (i * 0.08).toFixed(2);
    const iconSvg = d
      ? `<g transform="translate(${x + tileW / 2 - 14}, ${y + 20}) scale(1.16)"><path d="${d}" fill="${t.text}"/></g>`
      : `<rect x="${x + tileW / 2 - 12}" y="${y + 22}" width="24" height="24" rx="5" fill="none" stroke="${t.sq[3]}" stroke-width="2.5"/>`;
    tiles += `
      <g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${t.tileBg}" stroke="${t.border}"/>
        ${iconSvg}
        <text x="${x + tileW / 2}" y="${y + 78}" text-anchor="middle" class="m" font-size="12" font-weight="600">${esc(name)}</text>
      </g>
    `;
  });

  const body = `
    <text x="36" y="42" class="m" font-size="14" font-weight="600">■ stack</text>
    ${tiles}
  `;
  return svgWrap(w, h, t, styles, body);
}

function renderStats(mode) {
  const t = THEMES[mode];
  const w = 630, h = 290;
  const styles = `
    @keyframes drop {
      0%, 8% { opacity: 0; transform: translateY(-16px); }
      20%, 84% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0; transform: translateY(-16px); }
    }
    .blk { animation: drop 12s ease-in-out infinite; }
  `;
  const items = [
    ['Commits', data.stats.commits],
    ['PRs', data.stats.prs],
    ['Issues', data.stats.issues],
    ['Stars', data.stats.stars],
    ['Repos', data.stats.repos],
  ];
  const maxLog = Math.max(...items.map(([, v]) => Math.log10((v || 0) + 2)));
  const maxBlocks = 10;
  let bars = '';
  items.forEach(([label, val], i) => {
    const x = 66 + i * 108;
    const blocks = Math.max(1, Math.round((Math.log10((val || 0) + 2) / maxLog) * maxBlocks));
    for (let b = 0; b < blocks; b++) {
      const y = 224 - b * 16;
      const color = t.sq[Math.min(4, 1 + Math.floor((b / maxBlocks) * 3.9))];
      const delay = (i * 0.15 + b * 0.05).toFixed(2);
      bars += `<rect class="blk" x="${x}" y="${y}" width="64" height="12" rx="3" fill="${color}" style="animation-delay:${delay}s"/>`;
    }
    const topY = 224 - blocks * 16 + 2;
    bars += `<text x="${x + 32}" y="${topY}" text-anchor="middle" class="t" font-size="14" font-weight="700">${val}</text>`;
    bars += `<text x="${x + 32}" y="258" text-anchor="middle" class="m" font-size="12">${label}</text>`;
  });

  const body = `
    <text x="32" y="40" class="m" font-size="14" font-weight="600">■ stats</text>
    ${sampleBadge(w)}
    ${bars}
  `;
  return svgWrap(w, h, t, styles, body);
}

function renderLanguages(mode) {
  const t = THEMES[mode];
  const w = 630, h = 290;
  const styles = `
    @keyframes fillSq {
      0%, 8% { opacity: 0.15; }
      22%, 84% { opacity: 1; }
      95%, 100% { opacity: 0.15; }
    }
    .lq { animation: fillSq 12s ease-in-out infinite; }
  `;
  const langs = data.languages.slice(0, 6);
  const cells = [];
  langs.forEach((l) => {
    for (let i = 0; i < l.percent && cells.length < 100; i++) cells.push(l.color);
  });
  while (cells.length < 100) cells.push(t.sq[0]);

  let grid = '';
  const size = 18, gap = 3, ox = 36, oy = 62;
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const delay = (i * 0.015).toFixed(2);
    grid += `<rect class="lq" x="${ox + c * (size + gap)}" y="${oy + r * (size + gap)}" width="${size}" height="${size}" rx="3" fill="${cells[i]}" style="animation-delay:${delay}s"/>`;
  }

  let legend = '';
  langs.forEach((l, i) => {
    const ly = 82 + i * 32;
    legend += `
      <rect x="280" y="${ly - 11}" width="12" height="12" rx="3" fill="${l.color}"/>
      <text x="302" y="${ly}" class="t" font-size="14" font-weight="600">${esc(l.name)}</text>
      <text x="${w - 36}" y="${ly}" text-anchor="end" class="m" font-size="13">${l.percent}%</text>
    `;
  });

  const body = `
    <text x="32" y="40" class="m" font-size="14" font-weight="600">■ languages (1 square = 1%)</text>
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
    @keyframes glow {
      0%, 15% { opacity: 0.3; }
      35%, 82% { opacity: 1; }
      95%, 100% { opacity: 0.3; }
    }
    .st { animation: glow 12s ease-in-out infinite; }
  `;
  const weeks = data.calendar.weeks.slice(-52);
  const { start: ls, end: le } = data.streaks.longest;
  let cal = '';
  const size = 13, gap = 3.5, ox = 36, oy = 76;
  weeks.forEach((wk, wi) => {
    wk.contributionDays.forEach((d, di) => {
      const cnt = d.contributionCount;
      const lvl = cnt === 0 ? 0 : cnt < 3 ? 1 : cnt < 6 ? 2 : cnt < 10 ? 3 : 4;
      const inLongest = ls && le && d.date >= ls && d.date <= le;
      const color = inLongest ? t.sq[4] : t.sq[lvl];
      const delay = inLongest ? (wi * 0.03 + di * 0.01).toFixed(2) : '0';
      cal += `<rect class="${inLongest ? 'st' : ''}" x="${ox + wi * (size + gap)}" y="${oy + di * (size + gap)}" width="${size}" height="${size}" rx="2.5" fill="${color}" style="animation-delay:${delay}s"/>`;
    });
  });

  const statsX = 935;
  const body = `
    <text x="36" y="42" class="m" font-size="14" font-weight="600">■ contributions &amp; streak</text>
    ${sampleBadge(w)}
    ${cal}
    <text x="${statsX}" y="96" class="m" font-size="12">TOTAL</text>
    <text x="${statsX}" y="128" class="t" font-size="28" font-weight="700">${data.streaks.total}</text>
    <text x="${statsX}" y="172" class="m" font-size="12">CURRENT STREAK</text>
    <text x="${statsX}" y="200" class="t" font-size="22" font-weight="700">${data.streaks.current.count} days</text>
    <text x="${statsX + 165}" y="96" class="m" font-size="12">LONGEST STREAK</text>
    <text x="${statsX + 165}" y="128" class="t" font-size="28" font-weight="700" fill="${t.sq[3]}">${data.streaks.longest.count} days</text>
    <text x="${statsX + 165}" y="152" class="m" font-size="11">${esc(ls)} → ${esc(le)}</text>
  `;
  return svgWrap(w, h, t, styles, body);
}

function renderProjectsHeading(mode) {
  const t = THEMES[mode];
  return svgWrap(1280, 62, t, '', `<text x="36" y="38" class="m" font-size="15" font-weight="600">■ selected projects</text>`);
}

function renderProjectCard(p, mode) {
  const t = THEMES[mode];
  const w = 630, h = 176;
  const tags = (p.tags || [])
    .slice(0, 3)
    .map((tg, i) => {
      const tx = 32 + i * 116;
      return `<rect x="${tx}" y="126" width="104" height="24" rx="6" fill="${t.tileBg}" stroke="${t.border}"/><text x="${tx + 52}" y="142" text-anchor="middle" class="m" font-size="11">${esc(tg)}</text>`;
    })
    .join('');

  const body = `
    <text x="32" y="44" class="t" font-size="20" font-weight="700">${esc(p.name)}</text>
    <circle cx="${w - 110}" cy="38" r="5" fill="${t.sq[3]}"/>
    <text x="${w - 98}" y="42" class="m" font-size="12">${esc(p.language)}</text>
    <text x="32" y="82" class="m" font-size="13">${esc(p.description.slice(0, 66))}</text>
    <text x="32" y="102" class="m" font-size="13">${esc(p.description.slice(66, 132))}</text>
    ${tags}
  `;
  return svgWrap(w, h, t, '', body);
}

function renderLinkCard(label, key, mode) {
  const t = THEMES[mode];
  const w = 300, h = 64;
  const d = findIconPath(key);
  const icon = d
    ? `<g transform="translate(26, 20) scale(1.0)"><path d="${d}" fill="${t.sq[3]}"/></g>`
    : `<rect x="28" y="22" width="20" height="20" rx="4" fill="${t.sq[3]}"/>`;
  const body = `
    ${icon}
    <text x="64" y="38" class="t" font-size="16" font-weight="600">${esc(label)}</text>
  `;
  return svgWrap(w, h, t, '', body);
}

function renderFooter(mode) {
  const t = THEMES[mode];
  const w = 1280, h = 88;
  const styles = `
    @keyframes bar {
      0%, 8% { opacity: 0.12; }
      25%, 82% { opacity: 1; }
      95%, 100% { opacity: 0.12; }
    }
    .b { animation: bar 12s ease-in-out infinite; }
  `;
  let bar = '';
  for (let i = 0; i < 34; i++) {
    bar += `<rect class="b" x="${265 + i * 18}" y="37" width="13" height="14" rx="2.5" fill="${t.sq[3]}" style="animation-delay:${(i * 0.04).toFixed(2)}s"/>`;
  }
  const body = `
    <text x="36" y="49" class="t" font-size="15" font-weight="600">$ git push origin main</text>
    ${bar}
    <text x="${w - 36}" y="49" text-anchor="end" class="m" font-size="14">Everything up-to-date ✓</text>
  `;
  return svgWrap(w, h, t, styles, body);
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
  ['Instagram', 'instagram', config.links.instagram],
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

${linkDefs.map(([label, key, url]) => `<a href="${url}">${pic(`link-${key}`, label, '23%')}</a>`).join(' ')}

${pic('footer', 'Git push footer')}

</div>
`;

await fs.writeFile(path.resolve('README.md'), readme, 'utf8');
console.log(`Rendered SVG cards into profile/cards/ and updated README.md (${isSample ? 'sample data' : 'live GitHub data'}).`);
