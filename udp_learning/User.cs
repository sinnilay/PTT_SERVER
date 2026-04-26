using System;
using System.Collections.Generic;
using System.Net.Sockets;
using System.Text;

namespace udp_learning
{
    internal class User
    {
        private System.Timers.Timer? durationTimer;
        public string username;
        public string password;
        public int localport;
        public byte CANNECT_COMMAND = 0x81;
        public byte CANNECT_COMMAND_REPLY = 0x82;
        bool isConnected = false;
        public byte HEALTH_REQUEST_COMMAND = 0x83;
        public byte HEALTH_REQUEST_REPLY = 0x84;
        udpprocess udp;
        public DateTime heathCheckTime;
        public int healthRequestInterval = 30;
        public User(string username, string password, int localport)
        {
            this.username = username;
            this.password = password; 
            this.localport = localport;
            udp = new udpprocess(localport,true);
            udp.AssignDelegates(this.processUdpPacket);
        }

        public void processUdpPacket(byte data)
        {

            if (data == CANNECT_COMMAND)
            {
                udpPacket s_udpPacket = new udpPacket();
                s_udpPacket.cmd = CANNECT_COMMAND_REPLY;
                s_udpPacket.seqno = 01;
                s_udpPacket.length = 0;
                s_udpPacket.data= new byte[0];

                udp.Send_Packet(s_udpPacket.Tobytearray(), CANNECT_COMMAND_REPLY) ; // Send a reply indicating successful connection
                isConnected = true;
                heathCheckTime = DateTime.Now;
                InitDurationTimer(); // Start the timer to manage connection duration and health checks
            }
            if (data == HEALTH_REQUEST_REPLY)
            {
                Console.WriteLine($"Received health Reply for user {username} on port {localport}");
                heathCheckTime = DateTime.Now;
            }

            // Process the incoming UDP packet
            // This is a placeholder for your actual packet processing logic
            //Console.WriteLine($"Received packet for user {username} on port {localport}");
        }
        public void DurationTimerCallback()
        {
            if (!isConnected)
            {
                Console.WriteLine($"{username}.. Discannected...");
                udp.close();
                try
                {
                    durationTimer?.Stop();
                    durationTimer?.Dispose();
                }
                catch (Exception ex)
                {
                    // Log and swallow — timer disposal should not crash the callback thread
                    Console.WriteLine($"Failed to stop/dispose durationTimer for {username}: {ex.Message}");
                }
                durationTimer = null;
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


    }
}
