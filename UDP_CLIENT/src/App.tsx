import { useState } from 'react';
import { LoginPage } from './components/LoginPage';
import { Dashboard } from './components/Dashboard';

import './index.css';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState<{ username: string; port: number } | null>(null);

  const handleLoginSuccess = (username: string, port: number) => {
    setUserData({ username, port });
    setIsLoggedIn(true);
  };

  const handleDisconnect = () => {
    setIsLoggedIn(false);
    setUserData(null);
  };

  if (isLoggedIn && userData) {
    return (
      <Dashboard 
        username={userData.username} 
        port={userData.port} 
        onDisconnect={handleDisconnect} 
      />
    );
  }

  return <LoginPage onLoginSuccess={handleLoginSuccess} />;
}

export default App;
