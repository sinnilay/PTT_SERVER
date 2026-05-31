import * as dgram from 'dgram';
import { UdpPacket, ParsePacket } from './UdpPacket';
import { mainWindow } from './main';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const OpusScript = require('opusscript');
const opusDecoder = new OpusScript(16000, 1, OpusScript.Application.AUDIO);

const status = {
  isconnected: false
};

let resetTimer: NodeJS.Timeout | null = null;
let activeClient: dgram.Socket | null = null;
let activePort: number | null = null;
let activeIp: string | null = null;

function updateConnectionStatus() {
  // whenever packet received / login success / heartbeat success
  status.isconnected = true;
  console.log("CONNECTED ->", status.isconnected);

  // if old timer running, remove it
  if (resetTimer) {
    clearTimeout(resetTimer);
  }

  // create new 10 sec timer
  resetTimer = setTimeout(() => {
    status.isconnected = false;
    console.log("AUTO RESET TO FALSE AFTER 10 SEC ->", status.isconnected);
  }, 10000);
}
interface logindata {
  ip: string,
  port: number,
  username: string,
  password: string

}
export function udplogin(logindata: logindata) {
  const { ip, port, username, password } = logindata;
  return new Promise((resolve) => {
    const client = dgram.createSocket('udp4');
    let hasResponded = false;

    // Timeout logic after 3 seconds
    const timeout = setTimeout(() => {
      if (!hasResponded) {
        hasResponded = true;
        client.close();
        resolve({ success: false, message: 'Connection Timeout. Server did not respond.' });
      }
    }, 3000);
    const data = password + " " + username;
    const dataBuffer = Buffer.from(data, 'utf8');
    const udpData =
    {
      cmd: 0x21,
      seqno: 1,
      data: dataBuffer
    }
    let packettoSend = UdpPacket(udpData)
    // const userBuffer = Buffer.from(username, 'utf8');
    // const passBuffer = Buffer.from(password, 'utf8');
    //const packetLength = 1 + 4 + 4+ dataBuffer.length;
    // const packet = Buffer.alloc(packetLength);
    // const bufferlemgthPacket=Buffer.alloc(4);
    // const bufferseq=Buffer.alloc(4);
    // bufferseq.writeInt32LE(2);
    // bufferlemgthPacket.writeInt32LE(dataBuffer.length);
    // let offset = 0;
    // packet[offset++] = 0x21; // LOGIN_REQUEST command
    // bufferlemgthPacket.copy(packet,offset);
    // offset+=4;
    // bufferseq.copy(packet,offset)
    // offset+=4;
    // dataBuffer.copy(packet,offset)
    // packet[offset++] = userBuffer.length;
    //userBuffer.copy(packet, offset);
    // offset += userBuffer.length;

    //packet[offset++] = passBuffer.length;
    //passBuffer.copy(packet, offset);

    client.on('message', (msg, _rinfo) => {
      if (hasResponded) return;
      let S_packet = ParsePacket(msg);
      console.log("S_packet from the udp server", S_packet);

      const cmd = S_packet.cmd;
      if (cmd === 0x22) { // LOGIN_SUCCESS command
        hasResponded = true;
        console.log("true comes in");

        clearTimeout(timeout);
        client.close();

        let receivedUsername = '';
        let assignedPort = 0;
        const datastring = S_packet.data.toString("utf8");
        const splitdata = datastring.split(" ");
        receivedUsername = splitdata[0];
        assignedPort = splitdata[1];
        console.log(datastring);

        // try {
        //   const usernameLen = msg[1];
        //   receivedUsername = msg.subarray(2, 2 + usernameLen).toString('utf8');
        //   // C# typically sends little-endian for 2-byte ushorts
        //   assignedPort = msg.readUInt16LE(2 + usernameLen);
        // } catch (e) {
        //   console.error('Error parsing 0x22 packet', e);
        // }

        resolve({ success: true, message: 'Login Successful', payload: { username: receivedUsername, port: assignedPort } });
      } else if (cmd === 0x23) { // LOGIN_FAILED command
        hasResponded = true;
        clearTimeout(timeout);
        client.close();
        resolve({ success: false, message: 'Login Failed: Invalid Credentials' });
      }
    });

    client.on('error', (err) => {
      if (!hasResponded) {
        hasResponded = true;
        clearTimeout(timeout);
        client.close();
        resolve({ success: false, message: err.message });
      }
    });

    client.send(packettoSend, port, ip, (err) => {
      if (err) {
        if (!hasResponded) {
          hasResponded = true;
          clearTimeout(timeout);
          client.close();
          resolve({ success: false, message: err.message });
        }
      }
    });
  });
}
export function sendcannectreq(port: number, ip: string) {
  return new Promise((resolve) => {
    const client = dgram.createSocket('udp4');
    activeClient = client;
    activePort = port;
    activeIp = ip;
    const data = " ";
    const dataBuffer = Buffer.from(data, 'utf8');
    // let hasResponded = false;
    //    const timeout = setTimeout(() => {
    //   if (!hasResponded) {
    //     hasResponded = true;
    //     client.close();
    //     resolve({ success: false, message: 'Connection Timeout. Server did not respond.' });
    //   }
    // }, 3000);
    const udpData =
    {
      cmd: 0x81,
      seqno: 1,
      data: dataBuffer
    }
    let packettoSend = UdpPacket(udpData)
    client.send(packettoSend, port, ip, (err) => {
      // if (err) {
      //   if (!hasResponded) {
      //     hasResponded = true;
      //     clearTimeout(timeout);
      //     client.close();
      //     resolve({ success: false, message: err.message });
      //   }
      // }
    });
    let packet_count = 0;
    client.on('message', (msg, info) => {

      let S_packet = ParsePacket(msg);
      //console.log(S_packet);
      if (S_packet.cmd == 0x01) {
        if (S_packet.seqno > 0 && S_packet.data.length > 0) {
          try {
            const pcmData = opusDecoder.decode(S_packet.data);
            mainWindow?.webContents.send('incoming-audio', pcmData);
          } catch (err) {
            console.error("Opus decoding error:", err);
          }
        }
      } else if (S_packet.cmd == 0x00) {
        mainWindow?.webContents.send('incoming-audio-end');
      } else if (S_packet.cmd == 0x41) {
        const usersString = S_packet.data.toString("utf8");
        let activeUsers: string[] = [];
        if (usersString.trim().length > 0) {
          activeUsers = usersString.split(',');
        }
        mainWindow?.webContents.send('active-users', activeUsers);
      } else if (S_packet.cmd == 0x82) resolve(S_packet)
      else if (S_packet.cmd == 0x83) {

        updateConnectionStatus()
        if (packet_count == 0) {
          packet_count += 1;
          setInterval(() => {
            console.log("sending to frontend", status);

            mainWindow?.webContents.send('connection-status', status)
          }, 6000);
        }
        const data = " ";
        const dataBuffer = Buffer.from(data, 'utf8');
        const udpData =
        {
          cmd: 0x84,
          seqno: 1,
          data: dataBuffer
        }
        let packetsend = UdpPacket(udpData)
        client.send(packetsend, port, ip, (err) => {
          if (err) console.log("error sending the data");

        })
      }



    })
  })
}

export function sendAudioChunk(cmd: number, seqno: number, dataBuffer: Buffer) {
  if (!activeClient || !activePort || !activeIp) {
    console.warn("Attempted to send audio chunk but UDP client is not connected.");
    return;
  }
  const udpData = { cmd, seqno, data: dataBuffer };
  const packetToSend = UdpPacket(udpData);
  activeClient.send(packetToSend, activePort, activeIp, (err) => {
    if (err) console.error("Error sending audio chunk:", err);
  });
}

export function sendGpsData(cmd: number, seqno: number, dataBuffer: Buffer) {
  if (!activeClient || !activePort || !activeIp) {
    console.warn("Attempted to send audio chunk but UDP client is not connected.");
    return;
  }
  const udpData = { cmd, seqno, data: dataBuffer };
  const packetToSend = UdpPacket(udpData);
  activeClient.send(packetToSend, activePort, activeIp, (err) => {
    if (err) console.error("Error sending audio chunk:", err);
  });
}