import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const CARDS = path.resolve('profile/cards');

function section(theme) {
  const bg = theme === 'dark' ? '#0d1117' : '#ffffff';
  const fg = theme === 'dark' ? '#e6edf3' : '#1f2328';
  const img = (name, w = '100%') => `<img src="/cards/${name}-${theme}.svg" style="width:${w};border-radius:10px;" />`;
  return `
    <div style="background:${bg};color:${fg};padding:24px;border-radius:12px;margin-bottom:24px;max-width:860px;">
      <h2 style="font-family:monospace;margin-top:0;">${theme.toUpperCase()} MODE</h2>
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
    </div>
  `;
}

const server = http.createServer(async (req, res) => {
  if (req.url.startsWith('/cards/')) {
    const file = path.join(CARDS, path.basename(req.url));
    try {
      const data = await fs.readFile(file);
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      res.end(data);
      return;
    } catch {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
  }
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(`<!doctype html><html><body style="background:#222;padding:24px;display:flex;flex-direction:column;align-items:center;">
    ${section('dark')}
    ${section('light')}
  </body></html>`);
});

server.listen(4321, () => {
  console.log('Preview running at http://localhost:4321');
});
