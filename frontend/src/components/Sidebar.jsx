import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  Upload, 
  Layers, 
  Terminal, 
  LogOut, 
  LayoutDashboard,
  Brain,
  Sliders
} from 'lucide-react';

export default function Sidebar({ user, onLogout }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Upload Content', path: '/dashboard/upload', icon: Upload },
    { name: 'AI Preview & Process', path: '/dashboard/preview', icon: Layers },
    { name: 'Monitoring & Logs', path: '/dashboard/logs', icon: Terminal },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0 h-screen sticky top-0">
      <div className="flex flex-col">
        {/* Logo / Header */}
        <div className="p-6 flex items-center space-x-3 border-b border-slate-850">
          <div className="bg-brand-500 text-white p-2 rounded-lg">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-white font-extrabold text-lg tracking-tight">AutoPublish</h1>
            <span className="text-[10px] text-brand-400 font-semibold uppercase tracking-wider">AI Content Hub</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-4 space-y-1.5 flex-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => 
                `flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-brand-600/15 text-brand-400 border-l-2 border-brand-500 shadow-inner' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* User profile & Logout */}
      <div className="p-4 border-t border-slate-850 bg-slate-900/50">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-9 h-9 rounded-full bg-brand-500/20 text-brand-400 font-bold flex items-center justify-center text-sm border border-brand-500/30 uppercase">
            {user?.name ? user.name[0] : 'U'}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-white truncate">{user?.name || 'Authorized User'}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email || 'user@example.com'}</p>
          </div>
        </div>
        
        <button
          onClick={handleLogout}
          className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-950/20 transition-all border border-transparent hover:border-red-900/30"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
