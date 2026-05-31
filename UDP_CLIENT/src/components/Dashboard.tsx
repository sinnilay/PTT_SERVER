import React, { useEffect, useState, useRef } from 'react';

interface DashboardProps {
  username: string;
  port: number;
  onDisconnect: () => void;
}

interface Recording {
  id: number;
  filename: string;
  timestamp: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ username, port, onDisconnect }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [activeTab, setActiveTab] = useState<'ptt' | 'recordings'>('ptt');
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [playingFile, setPlayingFile] = useState<string | null>(null);
  const [targetUser, setTargetUser] = useState('');
  const [isReceiving, setIsReceiving] = useState(false);
  const [activeUsers, setActiveUsers] = useState<string[]>([]);
  const [location,setlocation] = useState<any>(null)
  const audioContextRefReceiver = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const receivingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const startRecording = async () => {
    if (!isConnected) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      window.electronAPI.startPtt(targetUser);
      setIsRecording(true);

      let audioBuffer = new Int16Array(0);

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const pcm16 = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          let s = Math.max(-1, Math.min(1, inputData[i]));
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }
        
        // Append to buffer
        const newBuffer = new Int16Array(audioBuffer.length + pcm16.length);
        newBuffer.set(audioBuffer);
        newBuffer.set(pcm16, audioBuffer.length);
        audioBuffer = newBuffer;

        // Extract 960-sample chunks (60ms at 16kHz)
        while (audioBuffer.length >= 960) {
          const frame = audioBuffer.slice(0, 960);
          audioBuffer = audioBuffer.slice(960);
          window.electronAPI.sendPttData(frame.buffer);
        }
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
    } catch (err) {
      console.error("Error accessing microphone:", err);
    }
  };

  const stopRecording = () => {
    if (!isRecording) return;
    
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    
    window.electronAPI.stopPtt();
    setIsRecording(false);
  };

  const fetchRecordings = async () => {
    try {
      const [year, month, day] = selectedDate.split('-');
      const shortYear = year.slice(2);
      const tableName = `${day}_${month}_${shortYear}`;
      const data = await window.electronAPI.getRecordings(tableName);
      setRecordings(data);
    } catch (err) {
      console.error("Failed to fetch recordings:", err);
      setRecordings([]);
    }
  };

  useEffect(() => {
    if (activeTab === 'recordings') {
      fetchRecordings();
    }
  }, [activeTab, selectedDate]);

  const playRecording = async (filename: string) => {
    try {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      setPlayingFile(filename);
      const arrayBuffer = await window.electronAPI.getAudioFile(filename);
      const blob = new Blob([arrayBuffer], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      
      const audio = new Audio(url);
      audioPlayerRef.current = audio;
      audio.play();
      audio.onended = () => setPlayingFile(null);
    } catch (err) {
      console.error("Failed to play recording:", err);
      setPlayingFile(null);
    }
  };

  const getlocation=()=>{
    if(!navigator.geolocation){
      console.log("No Geolocation found");
      return
    }
   
    
    if(!isConnected){
      console.log("discannected");
      return
      
    }
    navigator.geolocation.getCurrentPosition((pos)=>{
        const newLocation = {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      accuracy: pos.coords.accuracy
    };

    window.electronAPI.sendGpsData({
      latitude:String(newLocation.latitude),
      longitude:String(newLocation.longitude)
    });
     console.log("LIVE LOCATION:", newLocation);

    setlocation(newLocation);

      })

     
  }

 useEffect(() => {

  const interval = setInterval(() => {
    getlocation();
  }, 6000);

  return () => clearInterval(interval);

}, [isConnected]);
  useEffect(()=>{
  window.electronAPI.onConnectionStatus((data:any)=>{
    console.log('Connection status data:', data);
    if (typeof data === 'boolean') {
      setIsConnected(data);
    } else if (data && typeof data === 'object') {
      setIsConnected(data.isconnected ?? data.isConnected ?? false);
    }
  
  

  });

  window.electronAPI.onIncomingAudio((pcmData: Uint8Array) => {
    setIsReceiving(true);
    
    if (receivingTimeoutRef.current) {
      clearTimeout(receivingTimeoutRef.current);
    }
    receivingTimeoutRef.current = setTimeout(() => {
      setIsReceiving(false);
      nextPlayTimeRef.current = 0;
    }, 1000);

    if (!audioContextRefReceiver.current) {
      audioContextRefReceiver.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      nextPlayTimeRef.current = audioContextRefReceiver.current.currentTime;
    }
    
    const audioContext = audioContextRefReceiver.current;
    const pcm16 = new Int16Array(pcmData.buffer, pcmData.byteOffset, pcmData.byteLength / 2);
    const float32Data = new Float32Array(pcm16.length);
    for (let i = 0; i < pcm16.length; i++) {
      float32Data[i] = pcm16[i] / 32768.0;
    }

    const buffer = audioContext.createBuffer(1, float32Data.length, 16000);
    buffer.getChannelData(0).set(float32Data);

    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext.destination);

    const currentTime = audioContext.currentTime;
    if (nextPlayTimeRef.current < currentTime) {
      nextPlayTimeRef.current = currentTime + 0.06; // 60ms jitter buffer
    }
    
    source.start(nextPlayTimeRef.current);
    nextPlayTimeRef.current += buffer.duration;
  });

  window.electronAPI.onIncomingAudioEnd(() => {
    setIsReceiving(false);
    nextPlayTimeRef.current = 0;
    if (receivingTimeoutRef.current) {
      clearTimeout(receivingTimeoutRef.current);
    }
  });

  if (window.electronAPI.onActiveUsers) {
    window.electronAPI.onActiveUsers((users: string[]) => {
      setActiveUsers(users);
    });
  }

  return () => {
    if (receivingTimeoutRef.current) {
      clearTimeout(receivingTimeoutRef.current);
    }
  };
},[])
  return (
    <div className="dashboard-shell min-h-screen w-full overflow-hidden font-sans text-white">
      <div className="relative z-10 flex min-h-screen flex-col px-5 py-5 sm:px-8">
        <header className="dashboard-topbar animate-slideUp">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#13c89a] text-[#04100e] shadow-lg shadow-emerald-950/30">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5-3c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/45">PTT Software</p>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Command Dashboard</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-right sm:block">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/35">Signed in</p>
              <p className="text-sm font-semibold text-white">{username}</p>
            </div>
            <button
              className="rounded-lg border border-red-300/20 bg-red-500/10 px-4 py-2 text-sm font-bold text-red-100 transition hover:border-red-300/45 hover:bg-red-500/20"
              onClick={onDisconnect}
            >
              Disconnect
            </button>
          </div>
        </header>

        <div className="flex justify-center gap-4 mt-6">
          <button
            onClick={() => setActiveTab('ptt')}
            className={`px-6 py-2 rounded-full font-bold transition-all ${
              activeTab === 'ptt'
                ? 'bg-[#13c89a] text-[#04100e] shadow-[0_0_15px_rgba(19,200,154,0.4)]'
                : 'bg-white/5 text-white/60 hover:bg-white/10'
            }`}
          >
            Push To Talk
          </button>
          <button
            onClick={() => setActiveTab('recordings')}
            className={`px-6 py-2 rounded-full font-bold transition-all ${
              activeTab === 'recordings'
                ? 'bg-[#13c89a] text-[#04100e] shadow-[0_0_15px_rgba(19,200,154,0.4)]'
                : 'bg-white/5 text-white/60 hover:bg-white/10'
            }`}
          >
            Recordings
          </button>
        </div>

        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-8 py-6">
          {activeTab === 'ptt' ? (
            <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              {/* Left Column: PTT Controls */}
              <div className="flex flex-col gap-8 w-full max-w-md mx-auto md:ml-auto md:mr-0">
                <div className="dashboard-card animate-slideUp2 w-full text-center">
                  <p className="dashboard-label">Local Port</p>
                  <p className="mt-3 text-4xl font-black text-emerald-300">{port}</p>
                  <p className="mt-2 text-sm font-bold flex items-center justify-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${isConnected ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]'}`}></span>
                    <span className={isConnected ? 'text-emerald-400' : 'text-red-400'}>
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </p>
                </div>

                <div className={`dashboard-panel animate-slideUp3 w-full flex flex-col items-center transition-all ${isReceiving ? 'border-[#13c89a]/50 shadow-[0_0_20px_rgba(19,200,154,0.15)] bg-[#13c89a]/5' : ''}`}>
                  <div className="text-center mb-6">
                    <p className="dashboard-label">{isReceiving ? 'Incoming Broadcast...' : 'Broadcast Control'}</p>
                    <h3 className={`mt-2 text-3xl font-black ${isReceiving ? 'text-[#13c89a] animate-pulse' : ''}`}>
                      {isReceiving ? 'Receiving Audio' : 'Push to Talk'}
                    </h3>
                  </div>

                  <div className="w-full max-w-xs mb-8">
                    <label htmlFor="targetUser" className="block text-sm font-semibold text-white/70 mb-2 text-center">Target Username</label>
                    <input
                      type="text"
                      id="targetUser"
                      value={targetUser}
                      onChange={(e) => setTargetUser(e.target.value)}
                      placeholder="Enter user to broadcast to..."
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#13c89a] transition-colors text-center"
                      disabled={isRecording || isReceiving}
                    />
                  </div>

                  <button 
                    className={`dashboard-ptt-button pulse-mic mb-8 ${isRecording ? 'bg-red-500/20 border-red-500/50 shadow-[0_0_30px_rgba(239,68,68,0.4)]' : ''}`} 
                    type="button" 
                    aria-label="Push to talk"
                    onMouseDown={startRecording}
                    onMouseUp={stopRecording}
                    onMouseLeave={stopRecording}
                    onTouchStart={startRecording}
                    onTouchEnd={stopRecording}
                  >
                    <svg className="h-20 w-20" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={isRecording ? "#ef4444" : "currentColor"}>
                      <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5-3c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
                    </svg>
                  </button>

                  <div className="w-full max-w-md">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-white/70">Microphone level</span>
                      <span className={`font-bold ${isRecording ? 'text-red-400' : 'text-emerald-200'}`}>
                        {isRecording ? 'Transmitting...' : 'Ready'}
                      </span>
                    </div>
                    <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-[#13c89a] to-[#4fd1ff]" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Connected Users */}
              <div className="flex flex-col w-full max-w-md mx-auto md:mr-auto md:ml-0 h-full">
                <div className="dashboard-card animate-slideUp2 w-full text-center h-full flex flex-col min-h-[400px]">
                  <p className="dashboard-label">Connected Users</p>
                  <div className="mt-4 flex flex-col gap-2 overflow-y-auto pr-1 flex-1 custom-scrollbar">
                    {activeUsers.length > 0 ? (
                      activeUsers.map((user, idx) => (
                        <div 
                          key={idx} 
                          className="flex items-center justify-between bg-white/5 rounded-lg px-4 py-3 border border-white/10 cursor-pointer hover:bg-white/10 hover:border-[#13c89a]/30 transition-all group shrink-0"
                          onClick={() => setTargetUser(user)}
                          title={`Click to target ${user}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#13c89a] to-emerald-600 flex items-center justify-center text-[#04100e] font-bold text-sm">
                              {user.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-semibold text-white group-hover:text-[#13c89a] transition-colors">{user}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-emerald-400">Online</span>
                            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.8)] animate-pulse"></span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-6 border border-dashed border-white/10 rounded-lg bg-black/10">
                        <p className="text-white/40 text-sm italic">No other users online</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="dashboard-panel animate-slideUp2 w-full flex flex-col items-center min-h-[400px]">
              <div className="w-full flex justify-between items-center mb-6">
                <div>
                  <p className="dashboard-label">Database Logs</p>
                  <h3 className="text-2xl font-black">Audio Recordings</h3>
                </div>
                <div className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-lg border border-white/10">
                  <label htmlFor="date-filter" className="text-sm font-semibold text-white/70">Filter Date:</label>
                  <input 
                    type="date" 
                    id="date-filter"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="bg-transparent border-none text-white focus:outline-none cursor-pointer [color-scheme:dark]"
                  />
                </div>
              </div>

              <div className="w-full overflow-x-auto rounded-lg border border-white/10 bg-black/20">
                <table className="w-full text-left text-sm text-white">
                  <thead className="bg-white/5 text-xs uppercase text-white/60">
                    <tr>
                      <th scope="col" className="px-6 py-4 font-bold">ID</th>
                      <th scope="col" className="px-6 py-4 font-bold">File Name</th>
                      <th scope="col" className="px-6 py-4 font-bold">Time</th>
                      <th scope="col" className="px-6 py-4 font-bold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {recordings.length > 0 ? (
                      recordings.map((rec) => (
                        <tr key={rec.id} className="hover:bg-white/5 transition-colors">
                          <td className="px-6 py-4 font-medium text-white/80">#{rec.id}</td>
                          <td className="px-6 py-4 text-emerald-200">{rec.filename}</td>
                          <td className="px-6 py-4 text-white/60">{new Date(rec.timestamp).toLocaleString()}</td>
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => playRecording(rec.filename)}
                              className={`rounded-full p-2 transition-all ${
                                playingFile === rec.filename 
                                  ? 'bg-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.5)]' 
                                  : 'bg-white/10 text-white hover:bg-[#13c89a] hover:text-[#04100e]'
                              }`}
                              title="Play Recording"
                            >
                              {playingFile === rec.filename ? (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                                </svg>
                              ) : (
                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                </svg>
                              )}
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-6 py-8 text-center text-white/40 font-medium">
                          No recordings found for the selected date.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
