using System;
using System.Collections.Generic;
using System.Data;
using System.Net;
using System.Net.Sockets;
using System.Text;
using MySql.Data.MySqlClient;

namespace udp_learning
{
    internal class udpprocess
    {
        private System.Timers.Timer? durationTimer;
        string ip = "";
       // int port = 8080;
        bool isConnected = false;
        public byte CANNECT_COMMAND=0x81;
        public byte CANNECT_COMMAND_REPLY=0x82;
        public byte HEALTH_REQUEST_COMMAND=0x83;
        public byte HEATH_REQUEST_COMMAND_REPLY=0x84;
        public byte loginRequestCommand = 0x21;
        public byte loginRequestCommand_Reply = 0x22;
        public byte login_failed = 0x23;
        private bool isRunning=true;
        public DateTime heathCheckTime;
        public int healthRequestInterval = 30; // in seconds
        public Action<udpPacket> ProcessPacket;
        private int CONNECTION_RETRY_TIME =3000; // 1 second in milliseconds
       // IPEndPoint localIpaddr = new IPEndPoint(IPAddress.Any, 0);
        private UdpClient udpclient;
        private IPEndPoint remoteIpaddr;
        bool isuser;
        String dbpass = "";
        // private int localport = 8
        public udpprocess(int port=5051 ,bool _isuser=false,String pass="")
        {
            Console.WriteLine($"Hello from the udpprocess class::: {port}");
            dbpass = pass;
            udpclient = new UdpClient(port);
            //Console.WriteLine("Enter the remote IP address:");
            //ip = Console.ReadLine();
            //  remoteIpaddr = new IPEndPoint(IPAddress.Any, port);
            //      if (isuser)  InitDurationTimer();
            // InitDurationTimer();
            isuser = _isuser;
            StartListening();
        }
        public void AssignDelegates( Action<udpPacket> processPacket)
         {
            ProcessPacket = processPacket;
     
         }
        //public void DurationTimerCallback() 
        //{
        //    if(!isConnected)
        //    {
        //        Console.WriteLine("Attempting to connect...");
        //        Send_Command_Packet(CANNECT_COMMAND);
        //        // Here you would add your connection logic
        //        // For example, you could try to send a test message or check the connection status
        //        // If the connection is successful, set isConnected to true
        //    }
        //    else
        //    {
        //        if((DateTime.Now - heathCheckTime).TotalSeconds > healthRequestInterval)
        //        {
        //            Console.WriteLine("timeout of the heathcheck time.Device gets discannected");
        //            isConnected =false; // Mark as disconnected until we receive a reply
        //        }
        //        else
        //        {
        //            Console.WriteLine("sending health request command.");
        //            Send_Command_Packet(HEALTH_REQUEST_COMMAND);
        //            isConnected = true;
        //        }
        //        //Console.WriteLine("Already connected.");
        //        // Optionally, you could stop the timer if you only want to attempt connection once
        //        // durationTimer.Stop();

        //    }
        //}
        //private void InitDurationTimer()
        //{
        //    // Initialize the timer (disabled by default)
        //    durationTimer = new System.Timers.Timer(CONNECTION_RETRY_TIME); // 1 second interval
        //    durationTimer.Elapsed += (s, e) => DurationTimerCallback();
        //    durationTimer.AutoReset = true; // Ensure it runs continuous
        //    durationTimer.Enabled = true;
        //}

        private async void StartListening()
        {

            while (isRunning)
            {
                try
                {
                    var result = await udpclient.ReceiveAsync();
                    udpPacket udpPacket = new udpPacket();
                    udpPacket.parsePacket(result.Buffer);
                    //byte[] data = result.Buffer;
                    Console.WriteLine($"recived on :: data {udpPacket.cmd}");

                    //CANNECT_COMMAND
                    // if (data.Length > 0)
                    // {
                    // byte command = data[0];
                    // Console.WriteLine($"Received command: 0x{command:X2}");
                    Console.WriteLine($"Received command: 0x{udpPacket.cmd:X2}");
                    if (udpPacket.cmd == CANNECT_COMMAND)
                        {
                            remoteIpaddr = new IPEndPoint(result.RemoteEndPoint.Address, result.RemoteEndPoint.Port);
                            //Console.WriteLine("Received ACK (0x82)");
                            //heathCheckTime = DateTime.Now;
                            //isConnected = true;
                            Console.WriteLine($"isuser {isuser}");
                            ProcessPacket?.Invoke(udpPacket);
                            // don't fall through to other forwarding code for the same packet
                            continue;

                        }
                        if (isuser)
                        {

                            ProcessPacket?.Invoke(udpPacket);
                        }
                        //if (udpPacket.cmd == CANNECT_COMMAND_REPLY)
                        //{
                        //    Console.WriteLine("Received ACK (0x82)");
                        //    heathCheckTime= DateTime.Now;
                        //    isConnected = true;
                        //}
                        //if (command == CANNECT_COMMAND)
                        //{
                        //    remoteIpaddr = new IPEndPoint(result.RemoteEndPoint.Address, result.RemoteEndPoint.Port);
                        //    //Console.WriteLine("Received ACK (0x82)");
                        //    //heathCheckTime = DateTime.Now;
                        //    //isConnected = true;
                        //    ProcessPacket(data);
                        //}
                        if (udpPacket.cmd == loginRequestCommand)
                        {
                            remoteIpaddr=new IPEndPoint(result.RemoteEndPoint.Address, result.RemoteEndPoint.Port);
                            Console.WriteLine($"Received login request from {remoteIpaddr}");
                            authenticatebyusername(udpPacket.data);
                            //ProcessPacket(data);
                        }
                       // if (command == HEATH_REQUEST_COMMAND_REPLY)
                       // {
                           // heathCheckTime = DateTime.Now;
                          //  Console.WriteLine("Received heathreply (0x84)");
                           // isConnected = true;
                       // }
                    
                }
                catch (ObjectDisposedException)
                {
                    // Expected when closing
                    break;
                }
                catch (Exception ex)
                {
                   Console.WriteLine($"Error receiving data: {ex.Message}");
                }


            }
        }

        //private void authenticatebyusername(byte[] data)
        //{
        //    try
        //    {
        //        int index = 0;
        //        int usernameLength = data[index];
        //        index += 1;
        //        string username = Encoding.UTF8.GetString(data, index, usernameLength);
        //        index += usernameLength;
        //        int passwordLength = data[index];
        //        index += 1;
        //        string password = Encoding.UTF8.GetString(data, index, passwordLength);

        //        var db = new MySqlService("server=localhost;database=pttusers;uid=root;pwd=nilay@8318;");
        //        var ds = db.ExecuteSelect("SELECT * FROM users WHERE username = @username", new MySqlParameter("@username", username));
        //        if (ds.Rows.Count > 0)
        //        {
        //            string storedPassword = ds.Rows[0]["password"].ToString();
        //            int localport = Convert.ToInt32(ds.Rows[0]["localport"]);
        //            if (storedPassword == password)
        //            {
        //                Console.WriteLine("Authentication successful");
        //                //Send_Packet(HEATH_REQUEST_COMMAND_REPLY); // Send success response
        //            }
        //            else
        //            {
        //                Console.WriteLine("Authentication failed: Incorrect password");
        //                // Optionally, send a failure response here
        //            }
        //        }
        //        else
        //        {
        //            Console.WriteLine("Authentication failed: User not found");
        //            // Optionally, send a failure response here
        //        }
        //    }
        //    catch (Exception ex)
        //    {
        //        Console.WriteLine($"Error authenticating user: {ex.Message}");
        //    }
        //}


        private void authenticatebyusername(byte[] data)
        {
            try
            {
                string f_data=Encoding.UTF8.GetString(data);
                string[] data_part=f_data.Split(' ');
                string password = data_part[0];
                string username = data_part[1];
                //int index = 0;

                //byte command = data[index]; // 0x21
                //index += 1;

                //int usernameLength = data[index];
                //index += 1;

                //string username = Encoding.UTF8.GetString(data, index, usernameLength);
                //index += usernameLength;

                //int passwordLength = data[index];
                //index += 1;

                //string password = Encoding.UTF8.GetString(data, index, passwordLength);

                Console.WriteLine($"Username: {username}, Password: {password}");

                var db = new MySqlService($"server=localhost;database=pttusers;uid=root;pwd={dbpass};");
                var ds = db.ExecuteSelect(
                    "SELECT * FROM users WHERE username = @username",
                    new MySqlParameter("@username", username)
                );

                if (ds.Rows.Count > 0)
                {
                    string storedPassword = ds.Rows[0]["password"].ToString();
                    int localport = Convert.ToInt32(ds.Rows[0]["localport"]);

                    if (storedPassword == password)
                    {
                        Console.WriteLine("✅ Authentication successful");
                        var user = new User(username, storedPassword, localport, dbpass);
                        Program.ActiveUsers[username] = user;
                        SendLoginSuccess(username, localport);
                    }
                    else
                    {
                        Console.WriteLine("❌ Wrong password");
                        SendLoginFailed();
                    }
                }
                else
                {
                    Console.WriteLine("❌ User not found");
                    SendLoginFailed();
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error: {ex.Message}");
            }
        }

        private void SendLoginSuccess(string username, int port)
        {
            string data_to_send=username + " " + (port);
            udpPacket s_udpPacket = new udpPacket();
            s_udpPacket.cmd = 0x22;
            s_udpPacket.length = data_to_send.Length;
            s_udpPacket.seqno= 0;
            s_udpPacket.data= Encoding.UTF8.GetBytes(data_to_send);
            //byte[] usernameBytes = Encoding.UTF8.GetBytes(username);
            //byte[] portBytes = BitConverter.GetBytes((ushort)port);

            //byte[] packet = new byte[1 + 1 + usernameBytes.Length + 2];

            //int index = 0;

            //packet[index++] = loginRequestCommand_Reply; // 0x22
            //packet[index++] = (byte)usernameBytes.Length;

            //Array.Copy(usernameBytes, 0, packet, index, usernameBytes.Length);
            //index += usernameBytes.Length;

            //Array.Copy(portBytes, 0, packet, index, 2);

            udpclient.Send(s_udpPacket.Tobytearray(), s_udpPacket.udpPacketLength, remoteIpaddr);

            Console.WriteLine("Login success response sent");
        }

        private void SendLoginFailed()
        {
            //byte[] packet = new byte[1];
            //packet[0] = login_failed; // 0x23
            udpPacket s_udpPacket = new udpPacket();
            s_udpPacket.cmd = 0x23;
            s_udpPacket.length= 0;
            s_udpPacket.seqno= 0;
            s_udpPacket.data = new byte[0];

            udpclient.Send(s_udpPacket.Tobytearray(), s_udpPacket.udpPacketLength, remoteIpaddr);

            Console.WriteLine("Login failed response sent");
        }
        public void Send_Packet(byte[] packet,byte cmd)
        {
           
        
            //byte[] buffer = new byte[1];
            //buffer[0] = command;
            //if (localport)
            //{
            //    remoteIpaddr = new IPEndPoint(IPAddress.Parse(ip), localport);
            //    udpclient.Send(buffer, buffer.Length, remoteIpaddr);
            //}
            udpclient.Send(packet, packet.Length, remoteIpaddr);
            Console.WriteLine($"{cmd}data send sucessfully");
           
        }

        public void close (){
            isRunning = false;
            udpclient.Close(); 
        }
    }
}
