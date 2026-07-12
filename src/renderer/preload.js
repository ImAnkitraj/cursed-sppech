const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  transcribeAudio: (samples) => ipcRenderer.invoke('transcribe-audio', samples),
  insertIntoActiveApp: (text) => ipcRenderer.invoke('insert-into-active-app', text),
  insertIntoActiveAppStream: (text) => ipcRenderer.invoke('insert-into-active-app-stream', text),
  reportStatus: (payload) => ipcRenderer.invoke('report-status', payload),
  onPushToTalkStart: (handler) => {
    ipcRenderer.on('push-to-talk-start', handler);
  },
  onPushToTalkStop: (handler) => {
    ipcRenderer.on('push-to-talk-stop', handler);
  },
  onPushToTalkCancel: (handler) => {
    ipcRenderer.on('push-to-talk-cancel', handler);
  },
  onStatusUpdate: (handler) => {
    ipcRenderer.on('status-update', (_event, payload) => {
      handler(payload);
    });
  }
});
