//#endregion
//#region electron/preload.ts
var { contextBridge, ipcRenderer } = (/* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, { get: (a, b) => (typeof require !== "undefined" ? require : a)[b] }) : x)(function(x) {
	if (typeof require !== "undefined") return require.apply(this, arguments);
	throw Error("Calling `require` for \"" + x + "\" in an environment that doesn't expose the `require` function. See https://rolldown.rs/in-depth/bundling-cjs#require-external-modules for more details.");
}))("electron");
contextBridge.exposeInMainWorld("electronAPI", {
	udpLogin: (data) => ipcRenderer.invoke("udp-login", data),
	onConnectionStatus: (callback) => {
		ipcRenderer.on("connection-status", (_event, data) => {
			callback(data);
		});
	},
	startPtt: (targetUser) => ipcRenderer.send("ptt-start", targetUser),
	sendPttData: (data) => ipcRenderer.send("ptt-data", data),
	sendGpsData: (data) => ipcRenderer.send("gps-data", data),
	stopPtt: () => ipcRenderer.send("ptt-stop"),
	getRecordings: (dateString) => ipcRenderer.invoke("get-recordings", dateString),
	getAudioFile: (filename) => ipcRenderer.invoke("get-audio-file", filename),
	onIncomingAudio: (callback) => {
		ipcRenderer.on("incoming-audio", (_event, data) => callback(data));
	},
	onIncomingAudioEnd: (callback) => {
		ipcRenderer.on("incoming-audio-end", () => callback());
	},
	onActiveUsers: (callback) => {
		ipcRenderer.on("active-users", (_event, users) => callback(users));
	}
});
//#endregion
