import * as dgram from 'dgram';

interface logindata{
      ip:string,
      port:number,
      username:string,
      password:string
     
}
export function udplogin(logindata:logindata) {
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

    const userBuffer = Buffer.from(username, 'utf8');
    const passBuffer = Buffer.from(password, 'utf8');
    const packetLength = 1 + 1 + userBuffer.length + 1 + passBuffer.length;
    const packet = Buffer.alloc(packetLength);

    let offset = 0;
    packet[offset++] = 0x21; // LOGIN_REQUEST command
    packet[offset++] = userBuffer.length;
    userBuffer.copy(packet, offset);
    offset += userBuffer.length;

    packet[offset++] = passBuffer.length;
    passBuffer.copy(packet, offset);

    client.on('message', (msg, rinfo) => {
      if (hasResponded) return;

      const cmd = msg[0];
      if (cmd === 0x22) { // LOGIN_SUCCESS command
        hasResponded = true;
        clearTimeout(timeout);
        client.close();

        let receivedUsername = '';
        let assignedPort = 0;
        try {
          const usernameLen = msg[1];
          receivedUsername = msg.subarray(2, 2 + usernameLen).toString('utf8');
          // C# typically sends little-endian for 2-byte ushorts
          assignedPort = msg.readUInt16LE(2 + usernameLen);
        } catch (e) {
          console.error('Error parsing 0x22 packet', e);
        }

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

    client.send(packet, port, ip, (err) => {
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