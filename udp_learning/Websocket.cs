using System;
using System.Collections.Generic;
using System.Net;
using System.Text;
using System.Net.WebSockets;
using System.Text.Json;
using System.Threading.Tasks;
namespace udp_learning
{
    internal class Websocket
    {
        public static List<WebSocket> clients = new List<WebSocket>();
        public static async Task init()
        {
            HttpListener listener = new HttpListener();

            //Websocket URL
            listener.Prefixes.Add("http://localhost:5000/ws/");
            listener.Start();
            Console.WriteLine("WebSocket Server Started...");
            Console.WriteLine("ws://localhost:5000/ws/");

            while (true) {
                HttpListenerContext context = await listener.GetContextAsync();
                if (context.Request.IsWebSocketRequest)
                {
                    HttpListenerWebSocketContext wsContext = await context.AcceptWebSocketAsync(null);

                    WebSocket socket=wsContext.WebSocket;
                    clients.Add(socket);
                    Console.WriteLine("Client cannected...");

                    _ = Task.Run(()=>HandleClient(socket));
                }
                else
                {
                    context.Response.StatusCode = 400;
                    context.Response.Close();
                }
            }
        }


        static async Task HandleClient(WebSocket socket) {
            byte[] buffer = new byte[1024];
            try
            {
                while (socket.State == WebSocketState.Open) 
                {
                    var result = await socket.ReceiveAsync(new ArraySegment<byte>(buffer),
                     CancellationToken.None);
                    if (result.MessageType == WebSocketMessageType.Close)
                    {
                        Console.WriteLine("Client Disconnected");

                        clients.Remove(socket);

                        await socket.CloseAsync(
                            WebSocketCloseStatus.NormalClosure,
                            "Closed",
                            CancellationToken.None
                        );

                        break;
                    }

                    string clientMessage = Encoding.UTF8.GetString(
                    buffer,
                    0,
                    result.Count
                );

                    // Log message
                    Console.WriteLine($"Message From Client: {clientMessage}");
                }

            }
            catch (Exception ex) {
                Console.WriteLine($"Client Error: {ex.Message}");

                clients.Remove(socket);
            }
        }
    }
}
