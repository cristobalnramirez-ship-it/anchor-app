const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('anchor', {
  run: (args) => ipcRenderer.invoke('run-anchor', args),
  runPython: (script, arg) => ipcRenderer.invoke('run-python', script, arg),
  selectFile: () => ipcRenderer.invoke('select-file'),
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
});
