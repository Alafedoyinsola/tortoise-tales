const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const { Listener, SimListener } = require('./lib/signals');

const SIM = process.argv.includes('--sim');

function readKey() {
  if (process.env.PRESAGE_API_KEY) return process.env.PRESAGE_API_KEY;
  try {
    const m = fs.readFileSync(path.join(__dirname, '.env'), 'utf8').match(/^PRESAGE_API_KEY=(.*)$/m);
    return m ? m[1].trim() : '';
  } catch { return ''; }
}

let win, listener;

function forward(l) {
  for (const kind of ['face', 'blink', 'talk', 'pulse', 'breath', 'hrv', 'status', 'error']) {
    l.on(kind, (data) => win && !win.isDestroyed() && win.webContents.send('signal', { kind, ...data }));
  }
}

app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 1280, height: 720, backgroundColor: '#07090f', title: 'Tortoise Tales',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'src', 'index.html'), { query: { sim: SIM ? '1' : '0' } });

  // Developer self-test: TT_SHOTS=<folder> saves a window snapshot every few seconds and logs the console.
  if (process.env.TT_SHOTS) {
    const dir = process.env.TT_SHOTS; fs.mkdirSync(dir, { recursive: true });
    win.webContents.on('console-message', (e) => console.log('[page]', e.message || e));
    let n = 0;
    setInterval(async () => {
      if (win.isDestroyed()) return;
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(dir, `shot-${String(n++).padStart(3, '0')}.jpg`), img.toJPEG(70));
    }, Number(process.env.TT_EVERY || 5000));
    if (process.env.TT_AUTOSTART) win.webContents.once('did-finish-load', () => setTimeout(() => win.webContents.executeJavaScript("document.getElementById('btnStart').click()", true), 1500));
    // in the simulator, pretend the listener talks for 1.5 s every 5 s
    if (SIM && process.env.TT_AUTOSTART) setInterval(() => { if (listener?.poke) { listener.poke('talk', { on: true }); setTimeout(() => listener?.poke('talk', { on: false }), 1500); } }, 5000);
  }

  ipcMain.handle('listen:start', async () => {
    if (listener) return { ok: true };
    const key = readKey();
    if (!SIM && !key) return { ok: false, error: 'No Presage API key. Put PRESAGE_API_KEY=... in the .env file.' };
    listener = SIM ? new SimListener() : new Listener({ apiKey: key });
    forward(listener);
    try { listener.start(); return { ok: true, sim: SIM }; }
    catch (e) { listener = null; return { ok: false, error: String(e.message || e) }; }
  });
  ipcMain.handle('listen:stop', async () => { if (listener) { const l = listener; listener = null; await l.stop(); } return { ok: true }; });
  ipcMain.on('sim:poke', (_e, kind, data) => { if (SIM && listener?.poke) listener.poke(kind, data || {}); });
});

app.on('window-all-closed', async () => { if (listener) await listener.stop(); app.quit(); });
