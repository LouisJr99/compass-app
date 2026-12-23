// Compass desktop shell (Windows, macOS, Linux).
// The whole app lives in ../www; this file gives it a native window, safe local storage,
// file dialogs for backups, an encrypted API-key store, a tray icon and launch-at-login.
const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage, Tray, Menu, nativeImage, Notification } = require('electron');
const path = require('path');
const fs = require('fs');

const APP_ID = 'app.compasslife.companion';
const isWin = process.platform === 'win32';
const isMac = process.platform === 'darwin';
let win = null, tray = null, quitting = false, keepInTray = false;

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
if (isWin) app.setAppUserModelId(APP_ID);

const dataDir = () => app.getPath('userData');
const dataFile = () => path.join(dataDir(), 'compass-data.json');
const keyFile = () => path.join(dataDir(), 'compass-key.bin');
const prefFile = () => path.join(dataDir(), 'compass-shell.json');

function readPrefs() { try { return JSON.parse(fs.readFileSync(prefFile(), 'utf8')); } catch { return {}; } }
function writePrefs(p) { try { fs.writeFileSync(prefFile(), JSON.stringify(p)); } catch {} }

// Atomic write: write a temp file, keep the previous version as .bak, then rename.
function atomicWrite(file, text) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text, 'utf8');
  if (fs.existsSync(file)) { try { fs.copyFileSync(file, file + '.bak'); } catch {} }
  fs.renameSync(tmp, file);
}

function createWindow() {
  const prefs = readPrefs();
  const b = prefs.bounds || {};
  win = new BrowserWindow({
    width: b.width || 1320, height: b.height || 860, x: b.x, y: b.y,
    minWidth: 380, minHeight: 620,
    backgroundColor: '#0e0a07',
    title: 'Compass',
    icon: path.join(__dirname, 'icon.png'),
    show: false,
    titleBarStyle: isMac ? 'hiddenInset' : 'hidden',
    titleBarOverlay: isMac ? undefined : { color: '#0b0807', symbolColor: '#f5ecdd', height: 38 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
      devTools: !app.isPackaged
    }
  });
  if (prefs.maximized) win.maximize();
  Menu.setApplicationMenu(isMac ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  win.once('ready-to-show', () => win.show());

  // Links to websites open in the real browser; the app itself never navigates away.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });

  const saveBounds = () => { if (!win || win.isDestroyed()) return; const p = readPrefs(); p.maximized = win.isMaximized(); if (!p.maximized && !win.isMinimized()) p.bounds = win.getBounds(); writePrefs(p); };
  win.on('resize', saveBounds); win.on('move', saveBounds);
  win.on('close', (e) => {
    saveBounds();
    if (keepInTray && !quitting) { e.preventDefault(); win.hide(); if (isWin && tray && !readPrefs().trayHinted) { tray.displayBalloon?.({ title: 'Compass is still running', content: 'Reminders keep working. Right-click the tray icon to quit.', iconType: 'info' }); const p = readPrefs(); p.trayHinted = true; writePrefs(p); } }
  });
}

function ensureTray(on) {
  keepInTray = on;
  if (on && !tray) {
    const img = nativeImage.createFromPath(path.join(__dirname, 'tray.png')).resize({ width: 16, height: 16 });
    tray = new Tray(img);
    tray.setToolTip('Compass');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Open Compass', click: () => { win.show(); win.focus(); } },
      { type: 'separator' },
      { label: 'Quit', click: () => { quitting = true; app.quit(); } }
    ]));
    tray.on('click', () => { win.isVisible() ? win.focus() : win.show(); });
  } else if (!on && tray) { tray.destroy(); tray = null; }
}

// ---------- IPC ----------
ipcMain.handle('data:load', () => {
  for (const f of [dataFile(), dataFile() + '.bak']) {
    try { const t = fs.readFileSync(f, 'utf8'); JSON.parse(t); return t; } catch {}
  }
  return null;
});
ipcMain.handle('data:save', (_e, text) => {
  if (typeof text !== 'string' || text.length > 50 * 1024 * 1024) return false;
  fs.mkdirSync(dataDir(), { recursive: true });
  atomicWrite(dataFile(), text);
  return true;
});
ipcMain.handle('key:get', () => {
  try { const buf = fs.readFileSync(keyFile()); return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : buf.toString('utf8'); } catch { return ''; }
});
ipcMain.handle('key:set', (_e, key) => {
  try {
    if (!key) { if (fs.existsSync(keyFile())) fs.unlinkSync(keyFile()); return true; }
    const buf = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(String(key)) : Buffer.from(String(key), 'utf8');
    fs.writeFileSync(keyFile(), buf); return true;
  } catch { return false; }
});
ipcMain.handle('file:save', async (_e, name, text) => {
  const r = await dialog.showSaveDialog(win, { title: 'Save backup', defaultPath: path.join(app.getPath('documents'), String(name || 'compass-backup.json')), filters: [{ name: 'Compass backup', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, String(text), 'utf8');
  return r.filePath;
});
ipcMain.handle('file:open', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Restore backup', properties: ['openFile'], filters: [{ name: 'Compass backup', extensions: ['json'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const st = fs.statSync(r.filePaths[0]);
  if (st.size > 50 * 1024 * 1024) throw new Error('File too large');
  return fs.readFileSync(r.filePaths[0], 'utf8');
});
// The Anthropic API is called from here so the app never depends on browser CORS rules.
ipcMain.handle('ai:ask', async (_e, body) => {
  let key = '';
  try { const buf = fs.readFileSync(keyFile()); key = safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : buf.toString('utf8'); } catch {}
  if (!key) return { ok: false, status: 401, error: 'No API key saved' };
  try {
    const headers = { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' };
    // Server-side fallbacks (a safety decline is retried on a suitable model) need their beta header.
    if (body && body.fallbacks) headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, json: j, error: j?.error?.message };
  } catch (err) { return { ok: false, status: 0, error: String(err && err.message || err) }; }
});
ipcMain.handle('shell:settings', (_e, s) => {
  if (typeof s?.tray === 'boolean') ensureTray(s.tray);
  if (typeof s?.openAtLogin === 'boolean' && app.isPackaged) app.setLoginItemSettings({ openAtLogin: s.openAtLogin, openAsHidden: s.openAtLogin && s.tray });
  return { openAtLogin: app.getLoginItemSettings().openAtLogin, version: app.getVersion(), platform: process.platform };
});
ipcMain.handle('notify', (_e, title, body) => {
  if (!Notification.isSupported()) return false;
  const n = new Notification({ title: String(title).slice(0, 120), body: String(body || '').slice(0, 300), icon: path.join(__dirname, 'icon.png'), silent: false });
  n.on('click', () => { win.show(); win.focus(); });
  n.show(); return true;
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); else win.show(); });
});
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => { if (!isMac) app.quit(); });
