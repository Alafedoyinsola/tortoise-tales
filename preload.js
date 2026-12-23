const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tales', {
  start: () => ipcRenderer.invoke('listen:start'),
  stop: () => ipcRenderer.invoke('listen:stop'),
  onSignal: (fn) => ipcRenderer.on('signal', (_e, s) => fn(s)),
  simPoke: (kind, data) => ipcRenderer.send('sim:poke', kind, data),
});
