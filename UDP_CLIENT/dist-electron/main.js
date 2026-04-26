import { BrowserWindow, app, ipcMain } from "electron";
import * as path from "path";
import * as dgram from "dgram";
import { fileURLToPath } from "url";
//#region electron/udplogin.ts
function udplogin(logindata) {
	const { ip, port, username, password } = logindata;
	return new Promise((resolve) => {
		const client = dgram.createSocket("udp4");
		let hasResponded = false;
		const timeout = setTimeout(() => {
			if (!hasResponded) {
				hasResponded = true;
				client.close();
				resolve({
					success: false,
					message: "Connection Timeout. Server did not respond."
				});
			}
		}, 3e3);
		const data = password + " " + username;
		const dataBuffer = Buffer.from(data, "utf8");
		const packetLength = 9 + dataBuffer.length;
		const packet = Buffer.alloc(packetLength);
		const bufferlemgthPacket = Buffer.alloc(4);
		const bufferseq = Buffer.alloc(4);
		bufferseq.writeInt32LE(2);
		bufferlemgthPacket.writeInt32LE(dataBuffer.length);
		let offset = 0;
		packet[offset++] = 33;
		bufferlemgthPacket.copy(packet, offset);
		offset += 4;
		bufferseq.copy(packet, offset);
		offset += 4;
		dataBuffer.copy(packet, offset);
		client.on("message", (msg, rinfo) => {
			if (hasResponded) return;
			const cmd = msg[0];
			if (cmd === 34) {
				hasResponded = true;
				clearTimeout(timeout);
				client.close();
				let receivedUsername = "";
				let assignedPort = 0;
				try {
					const usernameLen = msg[1];
					receivedUsername = msg.subarray(2, 2 + usernameLen).toString("utf8");
					assignedPort = msg.readUInt16LE(2 + usernameLen);
				} catch (e) {
					console.error("Error parsing 0x22 packet", e);
				}
				resolve({
					success: true,
					message: "Login Successful",
					payload: {
						username: receivedUsername,
						port: assignedPort
					}
				});
			} else if (cmd === 35) {
				hasResponded = true;
				clearTimeout(timeout);
				client.close();
				resolve({
					success: false,
					message: "Login Failed: Invalid Credentials"
				});
			}
		});
		client.on("error", (err) => {
			if (!hasResponded) {
				hasResponded = true;
				clearTimeout(timeout);
				client.close();
				resolve({
					success: false,
					message: err.message
				});
			}
		});
		client.send(packet, port, ip, (err) => {
			if (err) {
				if (!hasResponded) {
					hasResponded = true;
					clearTimeout(timeout);
					client.close();
					resolve({
						success: false,
						message: err.message
					});
				}
			}
		});
	});
}
//#endregion
//#region electron/main.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var mainWindow;
function createWindow() {
	mainWindow = new BrowserWindow({
		width: 900,
		height: 600,
		webPreferences: { preload: path.join(__dirname, "preload.js") },
		title: "PTT SOFTWARE",
		autoHideMenuBar: true
	});
	if (process.env.VITE_DEV_SERVER_URL) mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
	else mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
}
app.whenReady().then(() => {
	createWindow();
	app.on("activate", () => {
		if (BrowserWindow.getAllWindows().length === 0) createWindow();
	});
});
app.on("window-all-closed", () => {
	if (process.platform !== "darwin") app.quit();
});
function browserverwindow() {
	return mainWindow?.webContents;
}
ipcMain.handle("udp-login", async (event, args) => {
	const { ip, port, username, password } = args;
	console.log(ip, port, username, password);
	return await udplogin(args);
});
//#endregion
export { browserverwindow };
