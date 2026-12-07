'use strict';

const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

function readFolder(folder) {
  return fs
    .readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const stats = fs.statSync(path.join(folder, entry.name));
      return {
        name: entry.name,
        size: stats.size,
        modifiedAt: stats.mtime.toISOString(),
      };
    });
}

ipcMain.handle('choose-folder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  if (result.canceled || result.filePaths.length === 0) return null;
  const folder = result.filePaths[0];
  return { folder, files: readFolder(folder) };
});

// Only ever renames inside the folder the person picked, and never over a file
// that is already there.
ipcMain.handle('apply-renames', async (event, folder, renames) => {
  if (!folder || !Array.isArray(renames)) return 0;
  let done = 0;
  for (const row of renames) {
    if (!row || row.from === row.to) continue;
    const from = path.join(folder, row.from);
    const to = path.join(folder, row.to);
    if (path.dirname(to) !== folder) continue;
    if (!fs.existsSync(from) || fs.existsSync(to)) continue;
    fs.renameSync(from, to);
    done += 1;
  }
  return done;
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1160,
    height: 780,
    backgroundColor: '#0f1218',
    webPreferences: {
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'index.html'));

  // SHOT=/path/to.png npm start writes a picture of the window and quits,
  // which is how the README screenshots are made.
  if (process.env.SHOT) {
    win.webContents.once('did-finish-load', async () => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      const image = await win.webContents.capturePage();
      fs.writeFileSync(process.env.SHOT, image.toPNG());
      app.quit();
    });
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
