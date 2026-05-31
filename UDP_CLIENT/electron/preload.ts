// Using require() ensures CommonJS output which Electron preload requires
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  udpLogin: (data: any) => ipcRenderer.invoke('udp-login', data),
  onConnectionStatus: (callback: (data:any)=>void) => {
        ipcRenderer.on("connection-status", (_event:any, data:any) => {
            callback(data);
        });
    },
  startPtt: (targetUser: string) => ipcRenderer.send('ptt-start', targetUser),
  sendPttData: (data: ArrayBuffer) => ipcRenderer.send('ptt-data', data),
  sendGpsData: (data: ArrayBuffer) => ipcRenderer.send('gps-data', data),
  //
  stopPtt: () => ipcRenderer.send('ptt-stop'),
  getRecordings: (dateString: string) => ipcRenderer.invoke('get-recordings', dateString),
  getAudioFile: (filename: string) => ipcRenderer.invoke('get-audio-file', filename),
  onIncomingAudio: (callback: (data: Uint8Array) => void) => {
    ipcRenderer.on('incoming-audio', (_event: any, data: Uint8Array) => callback(data));
  },
  onIncomingAudioEnd: (callback: () => void) => {
    ipcRenderer.on('incoming-audio-end', () => callback());
  },
  onActiveUsers: (callback: (users: string[]) => void) => {
    ipcRenderer.on('active-users', (_event: any, users: string[]) => callback(users));
  }
});
