using MySql.Data.MySqlClient;
using System;

namespace udp_learning
{
    class DatabaseInitializer
    {
        private string serverConn;
        private string dbConn;

        public void Initialize(string password)
        {
            serverConn = $"server=localhost;user=root;password={password};";
            dbConn= $"server=localhost;user=root;password={password};database=pttusers;";
            CreateDatabase();
            CreateTable();
        }

        private void CreateDatabase()
        {
            try
            {
                using (var conn = new MySqlConnection(serverConn))
                {
                    conn.Open();

                    string query = "CREATE DATABASE IF NOT EXISTS pttusers;";
                    using (var cmd = new MySqlCommand(query, conn))
                    {
                        cmd.ExecuteNonQuery();
                    }

                   // Console.WriteLine("✅ Database ensured.");
                }
            }
            catch(Exception ex)
            {
                Console.WriteLine("DB Error: " + ex.Message);
                throw;
            }
        }

        private void CreateTable()
        {
            try
            {
                using (var conn = new MySqlConnection(dbConn))
                {
                    conn.Open();

                    string query = @"
                CREATE TABLE IF NOT EXISTS users (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    username VARCHAR(100) NOT NULL,
                    password VARCHAR(100) NOT NULL,
                    localport INT NOT NULL
                );";

                    using (var cmd = new MySqlCommand(query, conn))
                    {
                        cmd.ExecuteNonQuery();
                    }

                   // Console.WriteLine("✅ Table ensured.");
                }
            }
            catch(Exception ex)
            {
                Console.WriteLine("DB Error: " + ex.Message);
                throw;
            }
        }
    }
}