import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Map as MapIcon, Users } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Vite/React
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

interface LiveUser {
  username: string;
  cord1: number; // Latitude
  cord2: number; // Longitude
}

export default function MapView() {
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
      };

      ws.onmessage = (event) => {
        try {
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
        reconnectTimer = setTimeout(connect, 3000) as unknown as number;
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, []);

  // Center map on the first user, or default to a global view (e.g., center of US or Europe)
  const defaultCenter: [number, number] = users.length > 0 && users[0].cord1 !== 0 
    ? [users[0].cord1, users[0].cord2] 
    : [20, 0]; // Global center

  return (
    <div className="flex flex-col h-full space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <MapIcon className="text-primary-500" />
            Global Operator Map
          </h1>
          <p className="text-slate-400 text-sm mt-1">Real-time geographical tracking of PTT operators</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-dark-800 border border-dark-700 px-4 py-2 rounded-xl text-sm font-medium text-slate-300">
            <Users size={16} className="text-primary-400" />
            <span>{users.length} Active Operators</span>
          </div>
          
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
            {wsStatus === 'connected' ? 'Live' : 
             wsStatus === 'connecting' ? 'Connecting...' : 'Disconnected'}
          </div>
        </div>
      </div>

      {/* Map Container */}
      <div className="flex-1 rounded-2xl overflow-hidden border border-dark-700 shadow-2xl relative bg-dark-800">
        <MapContainer 
          center={defaultCenter} 
          zoom={users.length > 0 ? 5 : 2} 
          style={{ height: '100%', width: '100%', zIndex: 10 }}
        >
          {/* Dark themed map tiles (CartoDB Dark Matter) */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />

          {users.map((user, index) => {
            // Check if coordinates are valid (not just exactly 0,0 unless that's intended, but Leaflet handles 0,0 fine)
            if (user.cord1 == null || user.cord2 == null) return null;
            
            return (
              <Marker 
                key={`${user.username}-${index}`} 
                position={[user.cord1, user.cord2]}
              >
                <Popup className="custom-popup">
                  <div className="font-sans">
                    <strong className="block text-primary-600 text-lg">{user.username}</strong>
                    <div className="text-slate-600 mt-1 text-sm">
                      <div>Lat: {user.cord1.toFixed(4)}</div>
                      <div>Lng: {user.cord2.toFixed(4)}</div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
