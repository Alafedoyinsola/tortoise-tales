const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tales', {
  start: () => ipcRenderer.invoke('listen:start'),
  stop: () => ipcRenderer.invoke('listen:stop'),
  onSignal: (fn) => ipcRenderer.on('signal', (_e, s) => fn(s)),
  recSave: (bytes) => ipcRenderer.invoke('rec:save', bytes),
  simPoke: (kind, data) => ipcRenderer.send('sim:poke', kind, data),
});
