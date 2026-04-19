// Using require() ensures CommonJS output which Electron preload requires
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  udpLogin: (data: any) => ipcRenderer.invoke('udp-login', data),
});

