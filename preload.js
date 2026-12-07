'use strict';

const { contextBridge, ipcRenderer } = require('electron');

// The window can only ask for two things: pick a folder, and apply a plan the
// person has already seen.
contextBridge.exposeInMainWorld('tarteebBridge', {
  chooseFolder: () => ipcRenderer.invoke('choose-folder'),
  applyRenames: (folder, renames) => ipcRenderer.invoke('apply-renames', folder, renames),
});
