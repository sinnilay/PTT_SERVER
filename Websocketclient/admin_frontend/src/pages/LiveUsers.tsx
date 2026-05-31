import { useEffect, useState } from 'react';
import { Users, Signal, Navigation } from 'lucide-react';

interface LiveUser {
  username: string;
  cord1: number; // Latitude
  cord2: number; // Longitude
}

export default function LiveUsers() {
  const [users, setUsers] = useState<LiveUser[]>([]);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');

  useEffect(() => {
    let ws: WebSocket;
    let reconnectTimer: number;

    const connect = () => {
      setWsStatus('connecting');
      ws = new WebSocket('ws://localhost:5000/ws/');

      ws.onopen = () => {
        setWsStatus('connected');
        console.log('Connected to PTT WebSocket server');
      };

      ws.onmessage = (event) => {
        try {
          // Check if data looks like our array of users
          if (event.data.startsWith('[')) {
            const data: LiveUser[] = JSON.parse(event.data);
            setUsers(data);
          }
        } catch (error) {
          console.error('Error parsing websocket data:', error);
        }
      };

      ws.onclose = () => {
        setWsStatus('disconnected');
        // Attempt to reconnect after 3 seconds
        reconnectTimer = setTimeout(connect, 3000) as unknown as number;
      };

      ws.onerror = (err) => {
        console.error('WebSocket error:', err);
        ws.close();
      };
    };

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, []);

  return (
    <div className="flex flex-col h-full space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="text-primary-500" />
            Live Network Status
          </h1>
          <p className="text-slate-400 text-sm mt-1">Real-time overview of connected PTT operators</p>
        </div>
        
        {/* Connection Status Badge */}
        <div className={`px-4 py-2 rounded-full flex items-center gap-2 text-sm font-medium border ${
          wsStatus === 'connected' 
            ? 'bg-green-500/10 text-green-400 border-green-500/20' 
            : wsStatus === 'connecting'
            ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
            : 'bg-red-500/10 text-red-400 border-red-500/20'
        }`}>
          <div className={`w-2 h-2 rounded-full ${
            wsStatus === 'connected' ? 'bg-green-400 animate-pulse' : 
            wsStatus === 'connecting' ? 'bg-yellow-400' : 'bg-red-400'
          }`}></div>
          {wsStatus === 'connected' ? 'Live Connection' : 
           wsStatus === 'connecting' ? 'Connecting...' : 'Disconnected'}
        </div>
      </div>

      {/* Grid Content */}
      {users.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-dark-700 rounded-2xl bg-dark-800/20">
          <Signal size={48} className="text-slate-600 mb-4" />
          <h3 className="text-xl font-medium text-slate-300">No Active Users</h3>
          <p className="text-slate-500 mt-2 text-center max-w-sm">
            Waiting for operators to connect to the PTT network. Data will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 overflow-y-auto pb-4">
          {users.map((user, index) => (
            <div 
              key={`${user.username}-${index}`}
              className="bg-dark-800 border border-dark-700 rounded-2xl p-5 hover:border-primary-500/50 hover:shadow-[0_0_20px_rgba(14,165,233,0.15)] transition-all duration-300 group relative overflow-hidden"
            >
              {/* Decorative gradient */}
              <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary-500/5 rounded-full blur-2xl group-hover:bg-primary-500/10 transition-colors"></div>
              
              <div className="flex items-start justify-between relative z-10">
                <div className="flex items-center gap-4">
                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-blue-600/20 flex items-center justify-center border border-primary-500/20 group-hover:scale-105 transition-transform">
                    <span className="text-lg font-bold text-primary-400 uppercase">
                      {user.username.substring(0, 2)}
                    </span>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold text-white tracking-wide">
                      {user.username}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-green-400 font-medium mt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
                      Online now
                    </div>
                  </div>
                </div>
              </div>

              {/* Coordinates Section */}
              <div className="mt-5 pt-5 border-t border-dark-700/50 relative z-10">
                <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
                  <Navigation size={14} className="text-primary-500" />
                  <span>Current Coordinates</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-dark-900/50 rounded-lg p-3 border border-dark-700/50">
                    <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">LAT (Cord1)</div>
                    <div className="text-slate-200 font-mono text-sm">{user.cord1.toFixed(6)}</div>
                  </div>
                  <div className="bg-dark-900/50 rounded-lg p-3 border border-dark-700/50">
                    <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">LNG (Cord2)</div>
                    <div className="text-slate-200 font-mono text-sm">{user.cord2.toFixed(6)}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
