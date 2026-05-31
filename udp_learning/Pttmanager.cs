using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace udp_learning
{
    internal class Pttmanager
    {
        public static ConcurrentDictionary<string, Pttuser> LiveUsers = new ConcurrentDictionary<string, Pttuser>();

        public static void UpdateUserStatus(string username, bool isConnected)
        {
            LiveUsers.AddOrUpdate(
                username,
                // Add
                new Pttuser(username) { IsConnected = isConnected, LastUpdated = DateTime.Now },
                // Update
                (key, existingUser) =>
                {
                    existingUser.IsConnected = isConnected;
                    existingUser.LastUpdated = DateTime.Now;
                    return existingUser;
                }
            );
        }

        public static void UpdateUserGps(string username, double lat, double lng)
        {
            LiveUsers.AddOrUpdate(
                username,
                // Add
                new Pttuser(username) { Latitude = lat, Longitude = lng, LastUpdated = DateTime.Now, IsConnected = true },
                // Update
                (key, existingUser) =>
                {
                    existingUser.Latitude = lat;
                    existingUser.Longitude = lng;
                    existingUser.LastUpdated = DateTime.Now;
                    return existingUser;
                }
            );
        }

        public static List<Pttuser> GetAllLiveUsers()
        {
            // Returns a snapshot of all active users
            return LiveUsers.Values.Where(u => u.IsConnected).ToList();
        }

        public static string GetLiveUsersDataString()
        {
            var liveUsers = GetAllLiveUsers();
            if (liveUsers.Count == 0) return "[]";

            // Format as a JSON array: [{"username":"nilay","cord1":0,"cord2":0}, ...]
            var userStrings = liveUsers.Select(u => $"{{\"username\":\"{u.Username}\",\"cord1\":{u.Latitude},\"cord2\":{u.Longitude}}}");
            return $"[{string.Join(",", userStrings)}]";
        }
    }
}
