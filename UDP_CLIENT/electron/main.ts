import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import * as dgram from 'dgram';
import { fileURLToPath } from 'url';
import { udplogin } from './udplogin';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
    title: 'PTT SOFTWARE',
    autoHideMenuBar: true,
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();
 
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

export function browserverwindow() {
  return mainWindow?.webContents
}
// UDP Login Implementa~tion
ipcMain.handle('udp-login', async (event, args) => {
  const { ip, port, username, password } = args;
  console.log(ip, port, username, password);
  return await udplogin(args);
});
