using System;
using System.Collections.Generic;
using System.Text;

namespace udp_learning
{
    internal class User
    {
        public string username;
        public string password;
        public int localport;
       

        public User(string username, string password, int localport)
        {
            this.username = username;
            this.password = password;
            this.localport = localport;
            udpprocess udp = new udpprocess(localport,true);
            udp.AssignDelegates(this.processUdpPacket);
        }

        public void processUdpPacket(byte[] packet)
        {
            // Process the incoming UDP packet
            // This is a placeholder for your actual packet processing logic
            Console.WriteLine($"Received packet for user {username} on port {localport}");
        }
      

    }
}
