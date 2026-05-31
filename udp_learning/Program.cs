//// See https://aka.ms/new-console-template for more information
//Console.WriteLine("Hello, World!");

using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Data;
using System.Globalization;
using System.Net.WebSockets;
using System.Text;
using udp_learning;
class Program
{
    public static ConcurrentDictionary<string, User> ActiveUsers = new ConcurrentDictionary<string, User>();
    public static String pass;
    public static Timer liveTimer;
    static void Main(string[] args)
    {

        Console.WriteLine("THE UDP SERVER LOADING...........");
        DatabaseInitializer dbInt = new DatabaseInitializer();
        
       
        while(true)
        {
            Console.WriteLine("Enter your mysql password::");
            String dbpassword = Console.ReadLine();
            pass=dbpassword;
            try
            {
                dbInt.Initialize(dbpassword);
                break;
            }
            catch (Exception ex)
            {
                Console.WriteLine("Error initializing database: " + ex.Message);
                
            }
        }
        udpprocess udp = new udpprocess(pass:pass);
        Websocket.init();
        InitLiveStatusTimer();
        // readAppUsersFromDatabase();
        Console.ReadLine();

        //udp.init();
        //bool check = true;
        //while (check)
        //{
        //    string input = Console.ReadLine();
        //    if (input == "send")
        //    {
        //        udp.init();
        //    }
        //    else check = false;
        //}


    }
    private static void InitLiveStatusTimer()
    {
        liveTimer = new Timer(LiveStatusCallback, null, 0, 1000);
    }
    //private static void LiveStatusCallback(object state)
    //{
    //    foreach(WebSocket client in Websocket.clients)
    //    {
    //        byte[] message = Encoding.UTF8.GetBytes("sending via the websocket");

    //        await client.SendAsync(
    //            new ArraySegment<byte>(message),
    //            WebSocketMessageType.Text,
    //            true,
    //            CancellationToken.None
    //        );
    //    }
    //}

    private static async void LiveStatusCallback(object state)
    {
        if(Websocket.clients.Count == 0)
        {
            Console.WriteLine("NO WEBSOCKET CLIENTS AVAILBLE ..");
            return;
        }
        try {
            foreach (WebSocket client in Websocket.clients)
            {
                if (client.State == WebSocketState.Open)
                {
                    string datastring = Pttmanager.GetLiveUsersDataString();
                    byte[] message = Encoding.UTF8.GetBytes(datastring);

                    await client.SendAsync(
                        new ArraySegment<byte>(message),
                        WebSocketMessageType.Text,
                        true,
                        CancellationToken.None
                    );
                }
            }
        }
        catch(Exception ex)
        {
            Console.WriteLine("issue", ex);
        }
    }
    public static void readAppUsersFromDatabase()
    {
        string connStr = $"server=localhost;database=pttusers;uid=root;pwd={pass};";
        MySqlService db = new MySqlService(connStr);
        try {
        var ds = db.ExecuteSelect("SELECT * FROM users");
            //Console.WriteLine("App Users:", ds);
            foreach (DataRow row in ds.Rows)
            {
                var localport = Convert.ToInt32(row["localport"]);
                var username = row["username"].ToString();
                var password = row["password"].ToString();
                var user = new User(username,password,localport, pass);

                //foreach (DataColumn col in ds.Columns)
                //{
                //    Console.Write($"{col.ColumnName}: {row[col]}  ");
                //}
                // Console.WriteLine();
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine("Error reading from database: " + ex.Message);
            return;
        }
      
    }
}
