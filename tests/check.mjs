// Run: node tests/check.mjs [screenshot-folder]   (needs Node 22+ and Chrome; set CHROME to override its path)
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {extname, join, resolve} from 'node:path';

const root = resolve(import.meta.dirname, '..');
const shots = process.argv[2];
const pages = readdirSync(root).filter(f => f.endsWith('.html'));

for (const p of pages) for (const [, href] of readFileSync(join(root, p), 'utf8').matchAll(/ (?:href|src|action)="([^"]+)"/g)) {
  const [path, id] = href.split('?')[0].split('#');
  const file = join(root, path || p);
  assert(existsSync(file), `${p}: missing ${href}`);
  if (id) assert(readFileSync(file, 'utf8').includes(`id="${id}"`), `${p}: no target for ${href}`);
}

const types = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'};
const server = createServer((q, r) => {
  const file = join(root, new URL(q.url, 'http://x').pathname);
  if (!existsSync(file)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': types[extname(file)] ?? 'text/plain'});
  r.end(readFileSync(file));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;

const browsers = [];
const cleanup = () => { browsers.forEach(b => b.kill()); server.close(); };
setTimeout(() => { console.error('Timed out after 90 seconds'); cleanup(); process.exit(1); }, 90_000).unref();

// Each session is its own Chrome: background tabs don't paint, so tabs can't run side by side
const session = async () => {
  const chrome = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'site-check-')), 'about:blank']);
  browsers.push(chrome);
  const port = await new Promise((ok, fail) => {
    chrome.on('error', fail);
    chrome.stderr.on('data', d => { const m = /127\.0\.0\.1:(\d+)/.exec(d); if (m) ok(m[1]); });
  });
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(ok => ws.onopen = ok);
  let id = 0, loaded;
  const waiting = new Map();
  ws.onmessage = ({data}) => {
    const m = JSON.parse(data);
    if (m.id) waiting.get(m.id)(m.result);
    if (m.method === 'Page.loadEventFired') loaded?.();
  };
  const send = (method, params = {}) => new Promise(ok => { waiting.set(++id, ok); ws.send(JSON.stringify({id, method, params})); });
  const run = async expression => {
    const r = await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true, userGesture: true});
    assert(!r.exceptionDetails, JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const pause = ms => new Promise(ok => setTimeout(ok, ms));
  const load = async start => { const done = new Promise(ok => loaded = ok); await start(); await done; await run('document.fonts.ready.then(() => 1)'); };
  const open = path => load(() => send('Page.navigate', {url: base + path}));
  const shoot = async (name, clip) => {
    const {data} = await send('Page.captureScreenshot', clip ? {captureBeyondViewport: true, clip: {x: 0, y: 0, scale: 1, ...clip}} : {});
    writeFileSync(join(shots, name + '.png'), Buffer.from(data, 'base64'));
  };
  await send('Page.enable');
  await send('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'no-preference'}]});
  return {send, run, pause, load, open, shoot};
};

try {

  // Layout: one browser per width, side by side
  const layout = () => Promise.all([360, 768, 1280].map(async width => {
    const {send, run, open, shoot} = await session();
    await send('Emulation.setDeviceMetricsOverride', {width, height: 800, deviceScaleFactor: 1, mobile: width < 700});
    for (const p of pages) {
      await open(p);
      assert(await run(`Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= ${width}`), `${p} overflows at ${width}px`);
      assert.equal(await run(`document.querySelectorAll('h1').length`), 1, `${p} needs one h1`);
      if (width < 960) assert(await run(`document.querySelector('.menu-btn').getBoundingClientRect().right <= ${width}`), `${p}: menu button is cut off at ${width}px`);
      if (shots && width !== 768) {
        await run(`document.querySelectorAll('img').forEach(i => i.loading = 'eager'); Promise.all([...document.images].map(i => i.decode()))`);
        await run(`document.getAnimations().forEach(a => { try { a.finish() } catch {} })`);
        await shoot(`${p}-${width}`, {width, height: await run('document.documentElement.scrollHeight')});
      }
    }
  }));

  const behaviour = async () => {
  const {send, run, pause, load, open, shoot} = await session();
  await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false});
  await send('Page.addScriptToEvaluateOnNewDocument', {source: `addEventListener('pagereveal', e => { window.revealed = 'none'; const v = e.viewTransition; if (v) setTimeout(() => window.revealed = [...v.types].join() || 'slide'); })`});

  // Home: picking a sheet brings it to the front and keeps all three positions in use
  await open('index.html');
  await run(`document.querySelector('[data-sheet=sheet-humanities]').click()`);
  await pause(900);
  assert.equal(await run(`document.getElementById('sheet-humanities').dataset.pos + [...document.querySelectorAll('.sheet')].map(s => s.dataset.pos).sort().join('')`), '0012');

  // Service folders pile up while scrolling, each tab still showing
  await run(`document.querySelector('.card:last-child').scrollIntoView({behavior: 'instant', block: 'end'})`);
  await pause(300);
  const tops = await run(`[...document.querySelectorAll('.card .tab')].map(t => Math.round(t.getBoundingClientRect().top))`);
  assert(tops.every((t, i) => t >= 0 && (!i || t >= tops[i - 1] + 50)), `folder tabs overlap: ${tops}`);
  if (shots) await shoot('stack');

  // Phone menu opens and closes
  await send('Emulation.setDeviceMetricsOverride', {width: 360, height: 800, deviceScaleFactor: 1, mobile: true});
  await run(`document.querySelector('.menu-btn').click()`);
  await pause(600);
  assert(await run(`document.getElementById('menu').matches(':popover-open')`));
  if (shots) await shoot('menu');
  await run(`document.querySelector('.menu button').click()`);
  assert(!await run(`document.getElementById('menu').matches(':popover-open')`));
  await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false});

  // Folder link: the page changes with the "open" transition
  await run(`document.querySelector('.cabinet').scrollIntoView({behavior: 'instant'})`);
  await pause(400);
  if (shots) await shoot('vt-0');
  await load(() => run(`document.querySelector('.folder[href="subject-science.html"]').click()`));
  await pause(50);
  if (shots) for (const n of [1, 2, 3]) { await shoot('vt-' + n); await pause(60); }
  assert.equal(await run(`location.pathname + ' ' + revealed`), '/subject-science.html open');
  await pause(800);
  await load(() => run(`document.querySelector('.links a[href="pricing.html"]').click()`));
  await pause(50);
  assert.equal(await run(`location.pathname + ' ' + revealed`), '/pricing.html slide');
  await open('subject-science.html');

  // Worked example: steps open one at a time, then all
  const visible = () => run(`[...document.querySelectorAll('.solve li, .solve .tip')].filter(e => !e.hidden).length`);
  assert.equal(await visible(), 1);
  await run(`document.querySelector('[data-next]').click()`);
  assert.equal(await visible(), 2);
  await run(`document.querySelector('[data-all]').click()`);
  assert.equal(await visible(), 5);

  // Device asks for less motion: calm by default, and the footer switch overrides it
  await send('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'reduce'}]});
  await open('index.html');
  const moving = () => run(`getComputedStyle(document.querySelector('.b-front')).animationName`);
  assert.equal(await moving(), 'none');
  await load(() => run(`document.querySelector('.motion-ask button').click()`));
  assert.equal(await moving(), 'lid');
  await run(`localStorage.clear()`);
  await send('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'no-preference'}]});

  await open('subjects.html');
  const filter = q => run(`(() => { const s = document.getElementById('subject-search'); s.value = ${JSON.stringify(q)}; s.dispatchEvent(new Event('input')); return [...document.querySelectorAll('[data-group] li')].filter(l => l.offsetParent).map(l => l.textContent).join() + '|' + document.getElementById('no-match').hidden; })()`);
  assert.equal(await filter(' PYTHON '), 'Python|true');
  assert.equal(await filter('zzz'), '|false');
  assert.equal((await filter('health')).split(',').length, 6);

  // Request: prefill, step validation, and the honest "not sent" ending
  await open('request.html?subject=C%20and%20C%2B%2B&service=One-to-one%20tutoring');
  assert.equal(await run(`var f = document.getElementById('request-form').elements; f.subject.value + '|' + f.service.value`), 'C and C++|One-to-one tutoring');
  const next = () => run(`document.getElementById('submit').click(); [...document.querySelectorAll('fieldset')].findIndex(x => !x.hidden) + '|' + document.getElementById('form-status').hidden`);
  assert.equal(await next(), '0|true', 'level is required');
  await run(`f.level.value = 'College'`);
  assert.equal(await next(), '1|true');
  await run(`f.details.value = 'x'; f.country.value = 'X'; f.deadline.value = '2000-01-01'`);
  assert.equal(await next(), '1|true', 'past deadline must not pass');
  await run(`f.deadline.value = f.deadline.min`);
  assert.equal(await next(), '2|true');
  await run(`f.name.value = 'A'; f.email.value = 'nope'; f.integrity.checked = true`);
  assert.equal(await next(), '2|true', 'bad email must not pass');
  await run(`f.email.value = 'a@example.com'`);
  assert.equal(await next(), '2|false', 'complete form must show the not-sent message');
  if (shots) { await pause(600); await shoot('request-end'); }
  };
  await Promise.all([layout(), behaviour()]);
  console.log(`All checks passed on ${pages.length} pages`);
} finally { cleanup(); }
