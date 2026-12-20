import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const CARDS = path.resolve('profile/cards');

function section(theme) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#0d1117' : '#ffffff';
  const border = isDark ? '#26211c' : '#ddd6c9';
  const fg = isDark ? '#f3ede4' : '#1c1814';
  const muted = isDark ? '#9a8e80' : '#6e6459';
  const accent = isDark ? '#f07124' : '#d45512';
  const img = (name, w = '100%') =>
    `<img src="/cards/${name}-${theme}.svg" alt="${name} (${theme})" style="width:${w};display:block;border-radius:10px;" />`;

  return `
    <section class="panel" data-theme="${theme}" style="background:${bg};color:${fg};border:1px solid ${border};padding:22px;border-radius:16px;width:100%;max-width:880px;box-sizing:border-box;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <h2 style="font-family:ui-monospace,Menlo,monospace;font-size:13px;letter-spacing:0.06em;margin:0;color:${accent};">
          ■ ${theme.toUpperCase()} MODE
        </h2>
        <span style="font-family:ui-monospace,Menlo,monospace;font-size:11px;color:${muted};">${isDark ? '#0E0C0A / amber' : '#F4F1EA / burnt orange'}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${img('header')}
        ${img('about')}
        ${img('stack')}
        <div style="display:flex;gap:2%;justify-content:space-between;">${img('stats', '49%')}${img('languages', '49%')}</div>
        ${img('streak')}
        ${img('projects-heading')}
        <div style="display:flex;gap:2%;justify-content:space-between;">${img('project-1', '49%')}${img('project-2', '49%')}</div>
        <div style="display:flex;gap:2%;justify-content:space-between;">${img('project-3', '49%')}${img('project-4', '49%')}</div>
        <div style="display:flex;gap:2%;justify-content:space-between;">
          ${img('link-instagram', '23.5%')}${img('link-github', '23.5%')}${img('link-linkedin', '23.5%')}${img('link-email', '23.5%')}
        </div>
        ${img('footer')}
      </div>
    </section>
  `;
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath.startsWith('/cards/')) {
    const file = path.join(CARDS, path.basename(urlPath));
    try {
      const data = await fs.readFile(file);
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(data);
      return;
    } catch {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>DhiyanK · Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: #0a0908;
      color: #f3ede4;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      min-height: 100vh;
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      width: 100%;
      max-width: 880px;
      padding: 12px 16px;
      background: rgba(20, 17, 14, 0.9);
      border: 1px solid #26211c;
      border-radius: 12px;
      position: sticky;
      top: 12px;
      z-index: 10;
      backdrop-filter: blur(8px);
    }
    .bar.wide { max-width: 1780px; }
    .btns { display: flex; gap: 8px; flex-wrap: wrap; }
    button {
      font: inherit;
      font-size: 12px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid #352e27;
      background: #14110e;
      color: #9a8e80;
      cursor: pointer;
    }
    button.active {
      border-color: #f07124;
      color: #f07124;
      background: rgba(240, 113, 36, 0.1);
    }
    .wrap {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 24px;
    }
    .wrap.side {
      flex-direction: row;
      align-items: flex-start;
      justify-content: center;
      flex-wrap: wrap;
    }
    .wrap.side .panel {
      width: calc(50% - 12px);
      min-width: 480px;
      max-width: 880px;
    }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <header class="bar" id="bar">
    <div style="font-size:13px;font-weight:700;">
      <span style="color:#f07124;">■</span> DhiyanK <span style="color:#9a8e80;font-weight:400;">· profile preview</span>
    </div>
    <div class="btns">
      <button data-mode="both" class="active">Stacked</button>
      <button data-mode="side">Side by Side</button>
      <button data-mode="dark">Dark Only</button>
      <button data-mode="light">Light Only</button>
    </div>
  </header>
  <main class="wrap" id="wrap">
    ${section('dark')}
    ${section('light')}
  </main>
  <script>
    const wrap = document.getElementById('wrap');
    const bar = document.getElementById('bar');
    const dark = document.querySelector('[data-theme="dark"]');
    const light = document.querySelector('[data-theme="light"]');
    const buttons = document.querySelectorAll('button[data-mode]');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const m = btn.dataset.mode;
        wrap.classList.toggle('side', m === 'side');
        bar.classList.toggle('wide', m === 'side');
        dark.classList.toggle('hidden', m === 'light');
        light.classList.toggle('hidden', m === 'dark');
      });
    });
  </script>
</body>
</html>`);
});

server.listen(4321, '127.0.0.1', () => {
  console.log('Anti-Gravity preview running at http://localhost:4321');
});
