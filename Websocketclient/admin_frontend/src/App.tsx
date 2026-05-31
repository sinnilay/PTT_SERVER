import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Login';
import DashboardLayout from './layouts/DashboardLayout';
import LiveUsers from './pages/LiveUsers';
import MapView from './pages/MapView';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      setIsAuthenticated(true);
    }
  }, []);

  return (
    <Router>
      <Routes>
        {/* Login Route */}
        <Route 
          path="/login" 
          element={
            !isAuthenticated ? 
            <Login setAuth={setIsAuthenticated} /> : 
            <Navigate to="/dashboard" />
          } 
        />

        {/* Protected Dashboard Routes */}
        <Route 
          path="/dashboard" 
          element={
            isAuthenticated ? 
            <DashboardLayout setAuth={setIsAuthenticated} /> : 
            <Navigate to="/login" />
          }
        >
          {/* Default dashboard view */}
          <Route index element={<LiveUsers />} />
          {/* Map view */}
          <Route path="map" element={<MapView />} />
        </Route>

        {/* Redirect any unknown route to login or dashboard */}
        <Route path="*" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} />} />
      </Routes>
    </Router>
  );
}

export default App;
