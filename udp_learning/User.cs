using System;
using System.Collections.Generic;
using System.Net.Sockets;
using System.Text;
using System.IO;
using MySql.Data.MySqlClient;
using Concentus.Enums;
using Concentus.Structs;
namespace udp_learning
{
    internal class User
    {
        private System.Timers.Timer? durationTimer;
        private System.Timers.Timer? infoTimer;
        public string username;
        public string password;
        public int localport;
        public byte CANNECT_COMMAND = 0x81;
        public byte CANNECT_COMMAND_REPLY = 0x82;
        bool isConnected = false;
        public byte HEALTH_REQUEST_COMMAND = 0x83;
        public byte HEALTH_REQUEST_REPLY = 0x84;
        public byte GPS_COMMAND = 0x25;
        udpprocess udp;
        public DateTime heathCheckTime;
        public int healthRequestInterval = 30;
        private string dbpass;
        private FileStream currentAudioStream = null;
        private string currentFileName = "";
        private OpusDecoder opusDecoder = null;
        public string currentTargetUsername = null;

        public User(string username, string password, int localport, string dbpass)
        {
            this.username = username;
            this.password = password; 
            this.localport = localport;
            this.dbpass = dbpass;
            udp = new udpprocess(localport,true, dbpass);
            udp.AssignDelegates(this.processUdpPacket);
        }

        public void processUdpPacket(udpPacket packet)
        {
            byte data = packet.cmd;

            if (data == CANNECT_COMMAND)
            {
                udpPacket s_udpPacket = new udpPacket();
                s_udpPacket.cmd = CANNECT_COMMAND_REPLY;
                s_udpPacket.seqno = 01;
                s_udpPacket.length = 0;
                s_udpPacket.data= new byte[0];

                udp.Send_Packet(s_udpPacket.Tobytearray(), CANNECT_COMMAND_REPLY) ; // Send a reply indicating successful connection
                isConnected = true;
                Pttmanager.UpdateUserStatus(this.username, true);
                heathCheckTime = DateTime.Now;
                InitDurationTimer(); // Start the timer to manage connection duration and health checks
                InitInfoTimer();
            }
            else if (data == HEALTH_REQUEST_REPLY)
            {
                Console.WriteLine($"Received health Reply for user {username} on port {localport}");
                heathCheckTime = DateTime.Now;
            }
            else if (data == 0x01)
            {
                if (packet.seqno == 0)
                {
                    string dateStr = DateTime.Now.ToString("dd_MM_yy");
                    string timeStr = DateTime.Now.ToString("HHmmss");
                    currentFileName = $"rec_{timeStr}.raw";

                    InsertIntoDatabase(dateStr, currentFileName);

                    string dir = @"C:\Records";
                    if (!Directory.Exists(dir))
                        Directory.CreateDirectory(dir);

                    string path = Path.Combine(dir, currentFileName);
                    currentAudioStream = new FileStream(path, FileMode.Create, FileAccess.Write);

                    // Extract target username from the payload
                    if (packet.data != null && packet.data.Length > 0)
                    {
                        currentTargetUsername = Encoding.UTF8.GetString(packet.data);
                        Console.WriteLine($"[Audio Session] Source: {username}, Target: {currentTargetUsername}");
                    }
                    else
                    {
                        currentTargetUsername = null;
                    }

                    // Initialize Opus Decoder. 
                    // Note: Assuming 16kHz Mono. If frontend sends 48kHz, change 16000 to 48000.
                    opusDecoder = new OpusDecoder(16000, 1);
                }

                else if (packet.seqno > 0)
                {
                    if (currentAudioStream != null && packet.data != null && packet.data.Length > 0 && opusDecoder != null)
                    {
                        try
                        {
                            // 5760 is the maximum possible frame size for Opus (120ms at 48kHz)
                            short[] outputBuffer = new short[5760];
                            
                            // Decode Opus packet into PCM short[]
                            int decodedSamples = opusDecoder.Decode(packet.data, 0, packet.data.Length, outputBuffer, 0, outputBuffer.Length, false);

                            if (decodedSamples > 0)
                            {
                                // Convert short[] (PCM) to byte[] (Raw bytes)
                                byte[] pcmBytes = new byte[decodedSamples * 2];
                                Buffer.BlockCopy(outputBuffer, 0, pcmBytes, 0, pcmBytes.Length);

                                // Write decoded PCM to file
                                currentAudioStream.Write(pcmBytes, 0, pcmBytes.Length);
                            }
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"Opus Decode Error: {ex.Message}");
                        }
                    }

                    // Forward the exact audio packet to the target user if they exist
                    //if (!string.IsNullOrEmpty(currentTargetUsername) && Program.ActiveUsers.TryGetValue(currentTargetUsername, out User targetUser))
                    //{
                    //    targetUser.SendUdpPacket(packet.Tobytearray(), packet.cmd);
                    //}
                    
                    if (!string.IsNullOrEmpty(currentTargetUsername))
                    {
                        if (currentTargetUsername.Equals("all", StringComparison.OrdinalIgnoreCase)) // IF SENDER WANT TO BROADCASE TO ALL THEN THIS BLOCK WILL RUN
                        {
                            foreach (var kvp in Program.ActiveUsers)
                            {
                                User targetUser = kvp.Value;

                                // Skip sender
                                if (targetUser.username == username)
                                    continue;

                                targetUser.SendUdpPacket(packet.Tobytearray(), packet.cmd);
                            }

                            Console.WriteLine($"[Broadcast] {username} -> ALL");
                        }
                        else
                        {
                            if (Program.ActiveUsers.TryGetValue(currentTargetUsername, out User targetUser))
                            {
                                targetUser.SendUdpPacket(packet.Tobytearray(), packet.cmd);

                                Console.WriteLine($"[Private] {username} -> {currentTargetUsername}");
                            }
                        }
                    }
                }
            }
            else if (data == 0x00)
            {
                if (currentAudioStream != null)
                {
                    currentAudioStream.Flush();
                    currentAudioStream.Close();
                    currentAudioStream.Dispose();
                    currentAudioStream = null;
                }
                opusDecoder = null;

                // Forward the stop command to the target user
                if (!string.IsNullOrEmpty(currentTargetUsername) && Program.ActiveUsers.TryGetValue(currentTargetUsername, out User targetUser))
                {
                    targetUser.SendUdpPacket(packet.Tobytearray(), packet.cmd);
                }
                currentTargetUsername = null;
            }
            else if (data == GPS_COMMAND)
            {
                // Parse GPS data from client. Assumes packet.data contains comma separated "lat,lng" string.
                if (packet.data != null && packet.data.Length > 0)
                {
                    try
                    {
                        string gpsData = Encoding.UTF8.GetString(packet.data);
                        string[] parts = gpsData.Split(',');
                        if (parts.Length == 2 && double.TryParse(parts[0], out double lat) && double.TryParse(parts[1], out double lng))
                        {
                            Pttmanager.UpdateUserGps(this.username, lat, lng);
                            Console.WriteLine($"Updated GPS for {username}: {lat}, {lng}");
                        }
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"Error parsing GPS data: {ex.Message}");
                    }
                }
            }
        }

        public void SendUdpPacket(byte[] packetBytes, byte cmd)
        {
            if (udp != null)
            {
                udp.Send_Packet(packetBytes, cmd);
            }
        }

        private void InsertIntoDatabase(string dateStr, string filename)
        {
            try
            {
                var db = new MySqlService($"server=localhost;database=pttusers;uid=root;pwd={dbpass};");
                
                string createTableQuery = $@"
                    CREATE TABLE IF NOT EXISTS `{dateStr}` (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        filename VARCHAR(255) NOT NULL,
                        timestamp DATETIME NOT NULL
                    )";
                db.ExecuteNonQuery(createTableQuery);

                string insertQuery = $"INSERT INTO `{dateStr}` (filename, timestamp) VALUES (@filename, @timestamp)";
                var parameters = new MySqlParameter[]
                {
                    new MySqlParameter("@filename", filename),
                    new MySqlParameter("@timestamp", DateTime.Now)
                };
                db.ExecuteNonQuery(insertQuery, parameters);
                Console.WriteLine($"Inserted record for {filename} into `{dateStr}`");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error inserting into database: {ex.Message}");
            }
        }
        public void DurationTimerCallback()
        {
            if (!isConnected)
            {
                Pttmanager.UpdateUserStatus(this.username, false);
                Console.WriteLine($"{username}.. Discannected...");
                udp.close();
                try
                {
                    durationTimer?.Stop();
                    durationTimer?.Dispose();
                    infoTimer?.Stop();
                    infoTimer?.Dispose();
                }
                catch (Exception ex)
                {
                    // Log and swallow — timer disposal should not crash the callback thread
                    Console.WriteLine($"Failed to stop/dispose durationTimer for {username}: {ex.Message}");
                }
                durationTimer = null;
                infoTimer = null;
                // Send_Command_Packet(CANNECT_COMMAND);
                // Here you would add your connection logic
                // For example, you could try to send a test message or check the connection status
                // If the connection is successful, set isConnected to true
            }
            else
            {
                if ((DateTime.Now - heathCheckTime).TotalSeconds > healthRequestInterval)
                {
                    Console.WriteLine("timeout of the heathcheck time.Device gets discannected");
                    isConnected = false; // Mark as disconnected until we receive a reply
                    Pttmanager.UpdateUserStatus(this.username, false);
                }
                else
                {
                    Console.WriteLine("sending health request command.");
                    udpPacket s_udpPacket=new udpPacket();
                    s_udpPacket.cmd = HEALTH_REQUEST_COMMAND;
                    s_udpPacket.seqno = 02;
                    s_udpPacket.length = 0;
                    s_udpPacket.data = new byte[0];

                    udp.Send_Packet(s_udpPacket.Tobytearray(),HEALTH_REQUEST_COMMAND);
                    isConnected = true;
                }
                //Console.WriteLine("Already connected.");
                // Optionally, you could stop the timer if you only want to attempt connection once
                // durationTimer.Stop();

            }
        }
        private void InitDurationTimer()
        {
            // Initialize the timer (disabled by default)
            durationTimer = new System.Timers.Timer(3000); // 1 second interval
            durationTimer.Elapsed += (s, e) => DurationTimerCallback();
            durationTimer.AutoReset = true; // Ensure it runs continuous
            durationTimer.Enabled = true;
        }

        private void InitInfoTimer()
        {
            infoTimer = new System.Timers.Timer(5000); // 5 seconds interval
            infoTimer.Elapsed += (s, e) => InfoTimerCallback();
            infoTimer.AutoReset = true; 
            infoTimer.Enabled = true;
        }

        private void InfoTimerCallback()
        {
            if (isConnected)
            {
                List<string> activeUsernames = new List<string>();
                var liveUsers = Pttmanager.GetAllLiveUsers();
                foreach (var user in liveUsers)
                {
                    if (user.Username != this.username)
                    {
                        activeUsernames.Add(user.Username);
                    }
                }
                
                string userList = string.Join(",", activeUsernames);
                byte[] data = Encoding.UTF8.GetBytes(userList);

                udpPacket infoPacket = new udpPacket();
                infoPacket.cmd = 0x41;
                infoPacket.seqno = 0;
                infoPacket.length = (short)data.Length;
                infoPacket.data = data;

                udp.Send_Packet(infoPacket.Tobytearray(), 0x41);
            }
        }
    }
}
