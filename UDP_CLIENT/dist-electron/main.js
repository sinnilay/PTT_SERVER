import { BrowserWindow, app, ipcMain } from "electron";
import * as path from "path";
import * as fs from "fs";
import mysql from "mysql2/promise";
import { fileURLToPath } from "url";
import * as dgram from "dgram";
import { createRequire } from "node:module";
//#region electron/UdpPacket.ts
function UdpPacket(UdpPacketdata) {
	let { cmd, seqno, data } = UdpPacketdata;
	const packetLength = 9 + data.length;
	const packet = Buffer.alloc(packetLength);
	const bufferlengthPacket = Buffer.alloc(4);
	const bufferseq = Buffer.alloc(4);
	bufferseq.writeInt32LE(seqno);
	bufferlengthPacket.writeInt32LE(data.length);
	let offset = 0;
	packet[offset++] = cmd;
	bufferlengthPacket.copy(packet, offset);
	offset += 4;
	bufferseq.copy(packet, offset);
	offset += 4;
	data.copy(packet, offset);
	return packet;
}
function ParsePacket(packet) {
	const lengthStartIndex = 1;
	const sequenceStartIndex = 5;
	const dataStartIndex = 9;
	const ParsedData = {
		cmd: 0,
		length: 0,
		seqno: 0,
		data: Buffer.alloc(0)
	};
	ParsedData.cmd = packet[0];
	ParsedData.length = packet.readUInt32LE(lengthStartIndex);
	ParsedData.seqno = packet.readUInt32LE(sequenceStartIndex);
	ParsedData.data = packet.subarray(dataStartIndex);
	return ParsedData;
}
//#endregion
//#region electron/udplogin.ts
var OpusScript$1 = createRequire(import.meta.url)("opusscript");
var opusDecoder = new OpusScript$1(16e3, 1, OpusScript$1.Application.AUDIO);
var status = { isconnected: false };
var resetTimer = null;
var activeClient = null;
var activePort = null;
var activeIp = null;
function updateConnectionStatus() {
	status.isconnected = true;
	console.log("CONNECTED ->", status.isconnected);
	if (resetTimer) clearTimeout(resetTimer);
	resetTimer = setTimeout(() => {
		status.isconnected = false;
		console.log("AUTO RESET TO FALSE AFTER 10 SEC ->", status.isconnected);
	}, 1e4);
}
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
		let packettoSend = UdpPacket({
			cmd: 33,
			seqno: 1,
			data: Buffer.from(data, "utf8")
		});
		client.on("message", (msg, _rinfo) => {
			if (hasResponded) return;
			let S_packet = ParsePacket(msg);
			console.log("S_packet from the udp server", S_packet);
			const cmd = S_packet.cmd;
			if (cmd === 34) {
				hasResponded = true;
				console.log("true comes in");
				clearTimeout(timeout);
				client.close();
				let receivedUsername = "";
				let assignedPort = 0;
				const datastring = S_packet.data.toString("utf8");
				const splitdata = datastring.split(" ");
				receivedUsername = splitdata[0];
				assignedPort = splitdata[1];
				console.log(datastring);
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
		client.send(packettoSend, port, ip, (err) => {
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
function sendcannectreq(port, ip) {
	return new Promise((resolve) => {
		const client = dgram.createSocket("udp4");
		activeClient = client;
		activePort = port;
		activeIp = ip;
		let packettoSend = UdpPacket({
			cmd: 129,
			seqno: 1,
			data: Buffer.from(" ", "utf8")
		});
		client.send(packettoSend, port, ip, (err) => {});
		let packet_count = 0;
		client.on("message", (msg, info) => {
			let S_packet = ParsePacket(msg);
			if (S_packet.cmd == 1) {
				if (S_packet.seqno > 0 && S_packet.data.length > 0) try {
					const pcmData = opusDecoder.decode(S_packet.data);
					mainWindow?.webContents.send("incoming-audio", pcmData);
				} catch (err) {
					console.error("Opus decoding error:", err);
				}
			} else if (S_packet.cmd == 0) mainWindow?.webContents.send("incoming-audio-end");
			else if (S_packet.cmd == 65) {
				const usersString = S_packet.data.toString("utf8");
				let activeUsers = [];
				if (usersString.trim().length > 0) activeUsers = usersString.split(",");
				mainWindow?.webContents.send("active-users", activeUsers);
			} else if (S_packet.cmd == 130) resolve(S_packet);
			else if (S_packet.cmd == 131) {
				updateConnectionStatus();
				if (packet_count == 0) {
					packet_count += 1;
					setInterval(() => {
						console.log("sending to frontend", status);
						mainWindow?.webContents.send("connection-status", status);
					}, 6e3);
				}
				let packetsend = UdpPacket({
					cmd: 132,
					seqno: 1,
					data: Buffer.from(" ", "utf8")
				});
				client.send(packetsend, port, ip, (err) => {
					if (err) console.log("error sending the data");
				});
			}
		});
	});
}
function sendAudioChunk(cmd, seqno, dataBuffer) {
	if (!activeClient || !activePort || !activeIp) {
		console.warn("Attempted to send audio chunk but UDP client is not connected.");
		return;
	}
	const packetToSend = UdpPacket({
		cmd,
		seqno,
		data: dataBuffer
	});
	activeClient.send(packetToSend, activePort, activeIp, (err) => {
		if (err) console.error("Error sending audio chunk:", err);
	});
}
function sendGpsData(cmd, seqno, dataBuffer) {
	if (!activeClient || !activePort || !activeIp) {
		console.warn("Attempted to send audio chunk but UDP client is not connected.");
		return;
	}
	const packetToSend = UdpPacket({
		cmd,
		seqno,
		data: dataBuffer
	});
	activeClient.send(packetToSend, activePort, activeIp, (err) => {
		if (err) console.error("Error sending audio chunk:", err);
	});
}
//#endregion
//#region electron/main.ts
var OpusScript = createRequire(import.meta.url)("opusscript");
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
	mainWindow?.webContents.openDevTools();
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
	const data = await udplogin(args);
	await sendcannectreq(data.payload.port, ip);
	return data;
});
var opusEncoder = new OpusScript(16e3, 1, OpusScript.Application.AUDIO);
var pttSeqNo = 0;
ipcMain.on("ptt-start", (_event, targetUser) => {
	pttSeqNo = 0;
	console.log("PTT Started for target:", targetUser);
	sendAudioChunk(1, 0, Buffer.from(targetUser || "", "utf8"));
	pttSeqNo = 1;
});
ipcMain.on("ptt-data", (_event, data) => {
	const pcmBuffer = Buffer.from(data);
	try {
		const opusBuffer = opusEncoder.encode(pcmBuffer, 960);
		sendAudioChunk(1, pttSeqNo++, opusBuffer);
	} catch (err) {
		console.error("Opus encoding error:", err);
	}
});
ipcMain.on("gps-data", (_event, data) => {
	try {
		const { latitude, longitude } = data;
		let datastring = latitude + "," + longitude;
		sendGpsData(37, 0, Buffer.from(datastring, "utf8"));
	} catch (err) {
		console.error("Ospus encoding error:", err);
	}
});
ipcMain.on("ptt-stop", () => {
	console.log("PTT Stopped");
	sendAudioChunk(0, pttSeqNo, Buffer.alloc(0));
});
ipcMain.handle("get-recordings", async (event, dateString) => {
	try {
		const connection = await mysql.createConnection({
			host: "localhost",
			user: "root",
			password: "nilay@8318",
			database: "pttusers",
			port: 3306
		});
		const tableName = dateString;
		const [tables] = await connection.query(`SHOW TABLES LIKE ?`, [tableName]);
		if (tables.length === 0) {
			await connection.end();
			return [];
		}
		const [rows] = await connection.query(`SELECT id, filename, timestamp FROM \`${tableName}\``);
		await connection.end();
		return rows;
	} catch (err) {
		console.error("Error fetching recordings:", err);
		throw err;
	}
});
ipcMain.handle("get-audio-file", async (event, filename) => {
	try {
		const filePath = path.join("C:\\Records", filename);
		if (!fs.existsSync(filePath)) throw new Error("File not found");
		const rawData = fs.readFileSync(filePath);
		const header = Buffer.alloc(44);
		const dataSize = rawData.length;
		header.write("RIFF", 0);
		header.writeUInt32LE(36 + dataSize, 4);
		header.write("WAVE", 8);
		header.write("fmt ", 12);
		header.writeUInt32LE(16, 16);
		header.writeUInt16LE(1, 20);
		header.writeUInt16LE(1, 22);
		header.writeUInt32LE(16e3, 24);
		header.writeUInt32LE(16e3 * 2, 28);
		header.writeUInt16LE(2, 32);
		header.writeUInt16LE(16, 34);
		header.write("data", 36);
		header.writeUInt32LE(dataSize, 40);
		return Buffer.concat([header, rawData]);
	} catch (err) {
		console.error("Error reading audio file:", err);
		throw err;
	}
});
//#endregion
export { browserverwindow, mainWindow };
