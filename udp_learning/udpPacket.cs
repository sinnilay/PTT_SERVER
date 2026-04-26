using System;
using System.Collections.Generic;
using System.Reflection;
using System.Text;

namespace udp_learning
{
    internal class udpPacket
    {
       public byte cmd { get; set; }
       public int length { get; set; }    
       public int seqno { get; set; }
       public byte[] data { get; set; }

    public int udpPacketLength{ get; set; }


        // packet structure:
        // 2 bytes: cmd     
        // 4 bytes: length
        // 4 bytes: seqno
        //N bytes: data
        //[1 byte cmd][4 byte length][4 byte seqno][data]
        //public void parsePacket(byte[] packetBytes)
        //{
        //    if (packetBytes.Length < 10) // Minimum packet size
        //        throw new ArgumentException("Invalid packet: too short.");
        //    cmd = packetBytes[0]; // Assuming cmd is 1 byte
        //    length = BitConverter.ToInt32(packetBytes, 1); // Next 4 bytes for length
        //    seqno = BitConverter.ToInt32(packetBytes, 5); // Next 4 bytes for seqno
        //    if (packetBytes.Length < 10 + length)
        //        throw new ArgumentException("Invalid packet: data length mismatch.");
        //    data = new byte[length];
        //    Array.Copy(packetBytes, 9, data, 0, length); // Copy data bytes
        //}
        public void parsePacket(byte[] packetBytes)
        {
            if (packetBytes.Length < 9)
                throw new ArgumentException("Invalid packet: too short.");

            cmd = packetBytes[0];

            length = BitConverter.ToInt32(packetBytes, 1);

            seqno = BitConverter.ToInt32(packetBytes, 5);

            if (packetBytes.Length < 9 + length)
                throw new ArgumentException("Invalid packet: data length mismatch.");

            data = new byte[length];

            if (length > 0)
            {
                Array.Copy(packetBytes, 9, data, 0, length);
            }
        }

        public byte[] Tobytearray()
        {
            if (data == null)
                data = new byte[0];

            length = data.Length;

            byte[] packet = new byte[9 + length];
            int offset = 0;

            packet[offset++] = cmd;

            Array.Copy(BitConverter.GetBytes(length), 0, packet, offset, 4);
            offset += 4;

            Array.Copy(BitConverter.GetBytes(seqno), 0, packet, offset, 4);
            offset += 4;

            if (length > 0)
            {
                Array.Copy(data, 0, packet, offset, length);
            }

            udpPacketLength = packet.Length;
            return packet;
        }
        //public byte[] Tobytearray()
        //{
        //    byte[] packet=new byte[9+length];
        //    int offset = 0;
        //    packet[offset++] = cmd;
        //    Array.Copy(BitConverter.GetBytes(length), 0, packet, offset, 4);
        //    offset += 4;

        //    Array.Copy(BitConverter.GetBytes(seqno), 0, packet, offset, 4);
        //    offset += 4;


        //    Array.Copy(data, 0, packet, offset, length);
        //    udpPacketLength = packet.Length;
        //    return packet;
        //}

    }
}
