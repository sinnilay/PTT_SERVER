using MySql.Data.MySqlClient;
using System;
using System.Collections.Generic;
using System.Data;
using System.Text;
using System.Threading.Tasks;
namespace udp_learning
{
    public class MySqlService
    {
        private readonly string _connectionString;

        public MySqlService(string connectionString)
        {
            _connectionString = connectionString;
        }

        // 🔹 Create Connection
        private MySqlConnection GetConnection()
        {
            return new MySqlConnection(_connectionString);
        }

        // =========================================================
        // 🔹 SELECT (SYNC)
        // =========================================================
        public DataTable ExecuteSelect(string query, params MySqlParameter[] parameters)
        {
            using (var conn = GetConnection())
            {
                conn.Open();

                using (var cmd = new MySqlCommand(query, conn))
                {
                    if (parameters != null)
                        cmd.Parameters.AddRange(parameters);

                    using (var adapter = new MySqlDataAdapter(cmd))
                    {
                        DataTable table = new DataTable();
                        adapter.Fill(table);
                        return table;
                    }
                }
            }
        }

        // =========================================================
        // 🔹 SELECT (ASYNC)
        // =========================================================
        public async Task<DataTable> ExecuteSelectAsync(string query, params MySqlParameter[] parameters)
        {
            try
            {
                using (var conn = GetConnection())
                {
                    await conn.OpenAsync();

                    using (var cmd = new MySqlCommand(query, conn))
                    {
                        if (parameters != null)
                            cmd.Parameters.AddRange(parameters);

                        using (var reader = await cmd.ExecuteReaderAsync())
                        {
                            DataTable table = new DataTable();
                            table.Load(reader);
                            return table;
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                // Optional: log here
                Console.WriteLine("DB Error: " + ex.Message);

                throw; // 🔥 IMPORTANT: re-throw original exception
            }
        }

        // =========================================================
        // 🔹 INSERT / UPDATE / DELETE (SYNC)
        // =========================================================
        public int ExecuteNonQuery(string query, params MySqlParameter[] parameters)
        {
            using (var conn = GetConnection())
            {
                conn.Open();

                using (var cmd = new MySqlCommand(query, conn))
                {
                    if (parameters != null)
                        cmd.Parameters.AddRange(parameters);

                    return cmd.ExecuteNonQuery();
                }
            }
        }

        // =========================================================
        // 🔹 INSERT / UPDATE / DELETE (ASYNC)
        // =========================================================
        public async Task<int> ExecuteNonQueryAsync(string query, params MySqlParameter[] parameters)
        {
            using (var conn = GetConnection())
            {
                await conn.OpenAsync();

                using (var cmd = new MySqlCommand(query, conn))
                {
                    if (parameters != null)
                        cmd.Parameters.AddRange(parameters);

                    return await cmd.ExecuteNonQueryAsync();
                }
            }
        }

        // =========================================================
        // 🔹 SCALAR (SYNC) → COUNT, MAX, etc.
        // =========================================================
        public object ExecuteScalar(string query, params MySqlParameter[] parameters)
        {
            using (var conn = GetConnection())
            {
                conn.Open();

                using (var cmd = new MySqlCommand(query, conn))
                {
                    if (parameters != null)
                        cmd.Parameters.AddRange(parameters);

                    return cmd.ExecuteScalar();
                }
            }
        }

        // =========================================================
        // 🔹 SCALAR (ASYNC)
        // =========================================================
        public async Task<object> ExecuteScalarAsync(string query, params MySqlParameter[] parameters)
        {
            using (var conn = GetConnection())
            {
                await conn.OpenAsync();

                using (var cmd = new MySqlCommand(query, conn))
                {
                    if (parameters != null)
                        cmd.Parameters.AddRange(parameters);

                    return await cmd.ExecuteScalarAsync();
                }
            }
        }
    }
}




