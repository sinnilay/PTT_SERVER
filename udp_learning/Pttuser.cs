using System;
using System.Collections.Generic;
using System.Text;

namespace udp_learning
{
    internal class Pttuser
    {
        public string Username { get; set; }
        public bool IsConnected { get; set; }
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public DateTime LastUpdated { get; set; }

        public Pttuser(string username)
        {
            Username = username;
            IsConnected = false;
            Latitude = 0;
            Longitude = 0;
            LastUpdated = DateTime.Now;
        }
    }
}
