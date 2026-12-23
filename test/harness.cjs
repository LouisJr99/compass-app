// Loads www/index.html and www/app.js into a simulated browser (jsdom) for tests.
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');

const WWW = path.join(__dirname, '..', 'www');
const VIEWS = ['today', 'day', 'goals', 'habits', 'wheel', 'journal', 'study', 'gym', 'business', 'savings', 'partner', 'travel', 'modes', 'setup'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const open = new Set();
// Close every simulated window, so a failed test cannot keep the test run alive.
function closeAll() { for (const w of open) w.close(); open.clear(); }

function openApp({ data, key, native, now, fetch } = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { if (!/Not implemented: (navigation|HTMLMediaElement|window\.scrollTo)/.test(e.message)) errors.push(e.stack || e.message); });
  vc.on('error', (...a) => errors.push(a.map((x) => (x && x.stack) || String(x)).join(' ')));
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>/g, '');
  const dom = new JSDOM(html, { url: 'http://localhost/index.html', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window;
  open.add(w);
  // Browser features jsdom does not have.
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  w.HTMLDialogElement.prototype.close = function () { if (!this.open) return; this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  w.HTMLCanvasElement.prototype.toDataURL = () => 'data:,';
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} });
  w.scrollTo = () => {};
  w.Element.prototype.scrollIntoView = function () {};
  w.Element.prototype.scrollTo = function () {};
  w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.addEventListener('error', (e) => errors.push((e.error && e.error.stack) || e.message));
  w.addEventListener('unhandledrejection', (e) => errors.push(String((e.reason && e.reason.stack) || e.reason)));
  // Optional clock: freeze "now" so time-based features can be tested.
  if (now) {
    const Real = w.Date, fixed = new Real(now).getTime();
    w.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(fixed); } static now() { return fixed; } };
  }
  // Capture interval timers instead of running them, so a test can fire them on demand.
  const intervals = [];
  const realSetInterval = w.setInterval.bind(w);
  w.setInterval = (fn, ms) => { intervals.push({ fn, ms }); return realSetInterval(() => {}, 1e9); };
  if (data) w.localStorage.setItem('compass-v1', typeof data === 'string' ? data : JSON.stringify(data));
  if (key) w.localStorage.setItem('compass-key', key);
  if (native) w.compassNative = native;
  if (fetch) w.fetch = fetch;
  w.eval(fs.readFileSync(path.join(WWW, 'app.js'), 'utf8'));
  const $ = (s) => w.document.querySelector(s);
  return {
    w, $, errors, intervals,
    async go(view) { w.location.hash = '#' + view; await sleep(40); return $('#main').textContent.replace(/\s+/g, ' ').trim(); },
    async ready() { await sleep(150); },
    close() { open.delete(w); w.close(); }
  };
}

module.exports = { openApp, closeAll, VIEWS, sleep };
