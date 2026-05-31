import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import mysql from 'mysql2/promise';
//import * as dgram from 'dgram';
import { fileURLToPath } from 'url';
import { sendcannectreq, udplogin, sendAudioChunk, sendGpsData } from './udplogin';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const OpusScript = require('opusscript');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export let mainWindow: BrowserWindow | null;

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
  mainWindow?.webContents.openDevTools();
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
  const data: any = await udplogin(args);
  // console.log("user is now logged In sucessfully with credentials",args);
  //console.log(data);
  const cannect_req = await sendcannectreq(data.payload.port, ip);
  return data;

});

const opusEncoder = new OpusScript(16000, 1, OpusScript.Application.AUDIO);
let pttSeqNo = 0;

ipcMain.on('ptt-start', (_event, targetUser: string) => {
  pttSeqNo = 0;
  console.log("PTT Started for target:", targetUser);
  const targetBuffer = Buffer.from(targetUser || '', 'utf8');
  sendAudioChunk(0x01, 0, targetBuffer);
  pttSeqNo = 1;
});

ipcMain.on('ptt-data', (_event, data: ArrayBuffer) => {
  const pcmBuffer = Buffer.from(data);
  try {
    const opusBuffer = opusEncoder.encode(pcmBuffer, 960);
    sendAudioChunk(0x01, pttSeqNo++, opusBuffer);
  } catch (err) {
    console.error("Opus encoding error:", err);
  }
});

ipcMain.on('gps-data', (_event, data: any) => {
  //const pcmBuffer = Buffer.from(data);
  try {
    //const opusBuffer = opusEncoder.encode(pcmBuffer, 960);
    const { latitude, longitude } = data;
    let datastring = latitude + "," + longitude;
    const dataBuffer = Buffer.from(datastring, 'utf8');
    sendGpsData(0x25, 0, dataBuffer);
  } catch (err) {
    console.error("Ospus encoding error:", err);
  }
});
ipcMain.on('ptt-stop', () => {
  console.log("PTT Stopped");
  sendAudioChunk(0x00, pttSeqNo, Buffer.alloc(0));
});

ipcMain.handle('get-recordings', async (event, dateString: string) => {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: 'nilay@8318',
      database: 'pttusers',
      port: 3306
    });


    // The dateString is expected to be in format DD_MM_YY matching the table name
    const tableName = dateString;

    // Check if table exists
    const [tables] = await connection.query(`SHOW TABLES LIKE ?`, [tableName]);
    if ((tables as any[]).length === 0) {
      await connection.end();
      return []; // No recordings for this date
    }

    const [rows] = await connection.query(`SELECT id, filename, timestamp FROM \`${tableName}\``);
    await connection.end();
    return rows;
  } catch (err) {
    console.error('Error fetching recordings:', err);
    throw err;
  }
});

ipcMain.handle('get-audio-file', async (event, filename: string) => {
  try {
    const filePath = path.join('C:\\Records', filename);
    if (!fs.existsSync(filePath)) {
      throw new Error('File not found');
    }

    const rawData = fs.readFileSync(filePath);

    // Prepend WAV header (16kHz, 16-bit, mono)
    const header = Buffer.alloc(44);
    const dataSize = rawData.length;

    header.write('RIFF', 0);
    header.writeUInt32LE(36 + dataSize, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16); // Subchunk1Size
    header.writeUInt16LE(1, 20);  // AudioFormat (PCM)
    header.writeUInt16LE(1, 22);  // NumChannels (1)
    header.writeUInt32LE(16000, 24); // SampleRate
    header.writeUInt32LE(16000 * 2, 28); // ByteRate
    header.writeUInt16LE(2, 32);  // BlockAlign
    header.writeUInt16LE(16, 34); // BitsPerSample
    header.write('data', 36);
    header.writeUInt32LE(dataSize, 40); // Subchunk2Size

    const wavBuffer = Buffer.concat([header, rawData]);
    // Electron's ipcMain.handle can return Buffer directly which is serialized correctly across IPC
    return wavBuffer;
  } catch (err) {
    console.error('Error reading audio file:', err);
    throw err;
  }
});
