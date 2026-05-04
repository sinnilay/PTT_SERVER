interface UdpPacketdata{
      cmd:any,
      seqno:number,
      //length:string,
      data:Buffer
     
}
export function UdpPacket(UdpPacketdata:UdpPacketdata) {
    let {cmd,seqno,data} = UdpPacketdata
    const packetLength = 1 + 4 + 4+ data.length;
    const packet = Buffer.alloc(packetLength);
    const bufferlengthPacket=Buffer.alloc(4);
    const bufferseq=Buffer.alloc(4);
    bufferseq.writeInt32LE(seqno);
    bufferlengthPacket.writeInt32LE(data.length);
    let offset = 0;
    packet[offset++] = cmd;
    bufferlengthPacket.copy(packet,offset);
    offset+=4;
    bufferseq.copy(packet,offset)
    offset+=4;
    data.copy(packet,offset)
    return packet;
}

// export function ParsePacket(packet:any) {
//     const cmdIndex=0;
//     const lengthstartIndex=1;
//     const sequencestartIndex=4;
//     const datastartIndex=8;
//     const ParsedData={
//         cmd:0,
//         data:Buffer
//     }

//     ParsedData.cmd=packet[cmdIndex];
//     ParsedData.data.copyBytesFrom

// }

export function ParsePacket(packet: any) {

    const cmdIndex = 0;
    const lengthStartIndex = 1;
    const sequenceStartIndex = 5;
    const dataStartIndex = 9;

    const ParsedData:any = {
        cmd: 0,
        length: 0,
        seqno: 0,
        data: Buffer.alloc(0)
    };

    // 1 byte command
    ParsedData.cmd = packet[0];

    // 4 byte length
    ParsedData.length = packet.readUInt32LE(lengthStartIndex);

    // 4 byte sequence number
    ParsedData.seqno = packet.readUInt32LE(sequenceStartIndex);

    // remaining data
    ParsedData.data = packet.subarray(dataStartIndex);

    return ParsedData;
}