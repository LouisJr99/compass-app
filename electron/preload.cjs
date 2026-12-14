// A small, explicit bridge between the app page and the desktop shell. Nothing else is exposed.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('compassNative', {
  platform: process.platform,
  load: () => ipcRenderer.invoke('data:load'),
  save: (text) => ipcRenderer.invoke('data:save', text),
  getKey: () => ipcRenderer.invoke('key:get'),
  setKey: (key) => ipcRenderer.invoke('key:set', key),
  saveFile: (name, text) => ipcRenderer.invoke('file:save', name, text),
  openFile: () => ipcRenderer.invoke('file:open'),
  ask: (body) => ipcRenderer.invoke('ai:ask', body),
  shell: (settings) => ipcRenderer.invoke('shell:settings', settings),
  notify: (title, body) => ipcRenderer.invoke('notify', title, body)
});
