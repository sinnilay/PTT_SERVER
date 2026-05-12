//// See https://aka.ms/new-console-template for more information
//Console.WriteLine("Hello, World!");

using System;
using System.Collections.Generic;
using System.Collections.Concurrent;
using System.Data;
using System.Globalization;
using udp_learning;
class Program
{
    public static ConcurrentDictionary<string, User> ActiveUsers = new ConcurrentDictionary<string, User>();
    public static String pass;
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
