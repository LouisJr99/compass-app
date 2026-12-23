const test = require('node:test');
const assert = require('node:assert/strict');
const { openApp, closeAll, VIEWS, sleep } = require('./harness.cjs');

test.afterEach(() => closeAll());

const ONBOARDED = { app: 'compass', version: 2, settings: { onboarded: true, name: 'Test' } };
const BAD_TEXT = /undefined|NaN|\[object |Invalid Date/;

// Fill every empty field in a form with a plausible value.
function fill(w, root) {
  for (const el of root.querySelectorAll('input,textarea,select')) {
    if (['hidden', 'file', 'checkbox', 'radio', 'range'].includes(el.type)) continue;
    if (el.tagName === 'SELECT') { if (el.options.length > 1 && !el.value) el.selectedIndex = 1; continue; }
    if (el.value) continue;
    el.value = { number: '5', date: '2026-12-23', time: '07:30', color: '#123456' }[el.type] || (el.tagName === 'TEXTAREA' ? 'First\nSecond' : 'Sample ' + (el.name || el.id || ''));
  }
}

test('a first visit shows the welcome steps, and skipping them opens Today', async () => {
  const app = openApp(); await app.ready();
  assert.ok(app.w.document.body.classList.contains('onboarding'));
  app.$('[data-act="onbSkip"]').click(); await sleep(50);
  assert.match(await app.go('today'), /Base camp/);
  assert.deepEqual(app.errors, []);
  app.close();
});

test('every screen opens without errors', async () => {
  const app = openApp({ data: ONBOARDED }); await app.ready();
  for (const v of VIEWS) {
    const text = await app.go(v);
    assert.ok(text.length > 100, `${v} looks empty`);
    assert.doesNotMatch(text, BAD_TEXT, `${v} shows broken text`);
  }
  assert.deepEqual(app.errors, []);
  app.close();
});

test('items added on every screen are saved and come back after a restart', async () => {
  const app = openApp({ data: ONBOARDED }); await app.ready();
  const skip = /del|wipe|^x$|^ai$|Del$|remove|reset|close|import|restore|export|backup|copy|save|file|paste|key|clear/i;
  for (let round = 0; round < 2; round++) for (const v of VIEWS) {
    await app.go(v);
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
      const b = [...app.$('#main').querySelectorAll('button[data-act]')].find((b) => !skip.test(b.dataset.act) && !b.disabled && !seen.has(JSON.stringify(b.dataset)));
      if (!b) break;
      seen.add(JSON.stringify(b.dataset));
      b.click(); await sleep(5);
      const dlg = app.$('#dlg');
      if (dlg.open) { fill(app.w, app.$('#dlgForm')); app.$('#dlgForm').requestSubmit(); await sleep(10); if (dlg.open) dlg.close(); }
    }
    for (const f of app.$('#main').querySelectorAll('form')) { if (!f.isConnected) continue; fill(app.w, f); f.requestSubmit(); await sleep(5); }
  }
  await app.w.__compass.flush(true);
  const saved = app.w.localStorage.getItem('compass-v1');
  const j = JSON.parse(saved);
  for (const c of ['goals', 'habits', 'routine', 'study', 'gymPlans', 'biz', 'pots', 'trips', 'journal']) assert.ok(Object.keys(j[c]).length > 0, `nothing saved in ${c}`);
  assert.deepEqual(app.errors, []);
  app.close();

  const again = openApp({ data: saved }); await again.ready();
  for (const v of VIEWS) assert.doesNotMatch(await again.go(v), BAD_TEXT, `${v} shows broken text after a restart`);
  assert.deepEqual(again.errors, []);
  again.close();
});

test('unreadable saved data is kept aside and the app still opens', async () => {
  const app = openApp({ data: '{not json' }); await app.ready();
  assert.match(app.$('#banner').textContent, /could not be read/);
  assert.ok(Object.keys(app.w.localStorage).some((k) => k.startsWith('compass-unreadable-')));
  app.close();
});

// ---------- Ask Claude ----------
function apiStub(reply) {
  const calls = [];
  const fetch = async (url, init) => { calls.push({ url, headers: init.headers, body: JSON.parse(init.body) }); return { ok: true, status: 200, json: async () => reply }; };
  return { calls, fetch };
}
const WITH_BIZ = { ...ONBOARDED, biz: { b1: { name: 'Corner shop', line: 'Fresh bread daily', created: '2026-12-01T00:00:00Z' } } };
async function askOnBusiness(app) {
  await app.go('business');
  const btn = app.$('[data-act="ai"]');
  assert.ok(btn, 'Ask Claude button is missing');
  btn.click(); await sleep(60);
  return app.$('[id^="ai-b"]').textContent;
}

test('Ask Claude leaves room for thinking, sets effort and asks for fallbacks', async () => {
  const api = apiStub({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: 'Bake earlier.' }] });
  const app = openApp({ data: WITH_BIZ, key: 'sk-test', fetch: api.fetch }); await app.ready();
  assert.match(await askOnBusiness(app), /Bake earlier\./);
  const { headers, body } = api.calls[0];
  assert.ok(body.max_tokens >= 4000, 'max_tokens too small for a thinking model');
  assert.equal(body.output_config.effort, 'medium');
  assert.equal(body.fallbacks, 'default');
  assert.equal(headers['anthropic-beta'], 'server-side-fallback-2026-07-01');
  assert.deepEqual(app.errors, []);
  app.close();
});

test('Haiku requests are sent without fallbacks, which it does not support', async () => {
  const api = apiStub({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'ok' }] });
  const data = { ...WITH_BIZ, settings: { ...WITH_BIZ.settings, model: 'claude-haiku-5-5' } };
  const app = openApp({ data, key: 'sk-test', fetch: api.fetch }); await app.ready();
  await askOnBusiness(app);
  assert.equal(api.calls[0].body.fallbacks, undefined);
  assert.equal(api.calls[0].headers['anthropic-beta'], undefined);
  app.close();
});

test('a declined request shows a plain message instead of an empty answer', async () => {
  const api = apiStub({ stop_reason: 'refusal', content: [] });
  const app = openApp({ data: WITH_BIZ, key: 'sk-test', fetch: api.fetch }); await app.ready();
  assert.match(await askOnBusiness(app), /declined/);
  app.close();
});

test('an answer that ran out of room says so', async () => {
  const empty = apiStub({ stop_reason: 'max_tokens', content: [{ type: 'thinking', thinking: '' }] });
  let app = openApp({ data: WITH_BIZ, key: 'sk-test', fetch: empty.fetch }); await app.ready();
  assert.match(await askOnBusiness(app), /ran out of room/);
  app.close();
  const partial = apiStub({ stop_reason: 'max_tokens', content: [{ type: 'text', text: 'First half' }] });
  app = openApp({ data: WITH_BIZ, key: 'sk-test', fetch: partial.fetch }); await app.ready();
  assert.match(await askOnBusiness(app), /First half.*cut short/);
  app.close();
});

// ---------- Desktop reminders ----------
function desktop() {
  const sent = [];
  return { sent, native: { platform: 'win32', load: async () => null, save: async () => true, getKey: async () => '', setKey: async () => true, shell: async () => ({}), notify: (t, b) => { sent.push(t); return Promise.resolve(true); } } };
}
async function tickAt(now, routine, lead) {
  const d = desktop();
  const data = { ...ONBOARDED, settings: { ...ONBOARDED.settings, remind: true, remindLead: lead }, routine };
  d.native.load = async () => JSON.stringify(data);
  const app = openApp({ native: d.native, now }); await app.ready();
  for (const t of app.intervals.filter((i) => i.ms === 20000)) t.fn();
  app.close();
  return d.sent;
}

test('desktop reminders fire at the start of a block', async () => {
  const routine = { r1: { title: 'Study', start: '07:00', end: '08:00', days: [] } };
  assert.deepEqual(await tickAt('2026-12-21T07:00:05', routine, 0), ['Study']);
});

test('a reminder set ahead of a just-after-midnight block uses that block\'s day', async () => {
  // A Monday-only block at 00:05 with a 10 minute lead is announced at 23:55 on Sunday.
  const routine = { r1: { title: 'Night shift', start: '00:05', end: '06:00', days: [1] } };
  assert.deepEqual(await tickAt('2026-12-20T23:55:05', routine, 10), ['In 10 min: Night shift'], 'Sunday 23:55 should announce Monday');
  assert.deepEqual(await tickAt('2026-12-21T23:55:05', routine, 10), [], 'Monday 23:55 must not announce a block that is not on Tuesday');
});
