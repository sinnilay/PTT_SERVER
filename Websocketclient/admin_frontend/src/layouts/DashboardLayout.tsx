import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Map as MapIcon, LogOut, Activity } from 'lucide-react';

interface DashboardLayoutProps {
  setAuth: (val: boolean) => void;
}

export default function DashboardLayout({ setAuth }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const username = localStorage.getItem('username') || 'Admin';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    setAuth(false);
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'View Users Map', path: '/dashboard/map', icon: MapIcon },
  ];

  return (
    <div className="flex h-screen bg-dark-900 text-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-dark-800 border-r border-dark-700 flex flex-col transition-all">
        {/* Header */}
        <div className="h-16 flex items-center px-6 border-b border-dark-700 bg-dark-800/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary-500/20 flex items-center justify-center text-primary-400">
              <Activity size={20} />
            </div>
            <span className="font-bold text-lg tracking-wide text-white">PTT Admin</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                  isActive
                    ? 'bg-primary-600/10 text-primary-400 font-medium'
                    : 'text-slate-400 hover:bg-dark-700/50 hover:text-slate-200'
                }`}
                end={item.path === '/dashboard'} // exact match for root dashboard
              >
                <Icon
                  size={20}
                  className={`${
                    isActive ? 'text-primary-500' : 'text-slate-500 group-hover:text-slate-300'
                  } transition-colors`}
                />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        {/* User Profile & Logout */}
        <div className="p-4 border-t border-dark-700">
          <div className="flex items-center justify-between px-2 py-3 bg-dark-900/50 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-700 flex items-center justify-center text-sm font-bold text-slate-300">
                {username.charAt(0).toUpperCase()}
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-medium text-slate-200">{username}</span>
                <span className="text-xs text-slate-500">Administrator</span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-dark-900">
        <div className="flex-1 overflow-auto p-6">
          {/* Subtle background glow */}
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-900/20 rounded-full blur-[100px] pointer-events-none"></div>
          
          <div className="relative z-10 h-full">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
