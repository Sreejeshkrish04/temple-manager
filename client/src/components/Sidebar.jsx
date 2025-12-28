import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, TrendingUp, TrendingDown, FileText } from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/income', label: 'Income', icon: TrendingUp },
    { path: '/expense', label: 'Expense', icon: TrendingDown },
    { path: '/reports', label: 'Reports', icon: FileText },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
            onClick={onClose}
        />
      )}

      <aside className={`
        fixed md:fixed top-0 bottom-0 left-0 w-64 h-screen 
        bg-glass-surface backdrop-blur-xl border-r border-white/10 
        shadow-2xl md:shadow-xl z-50 transition-transform duration-300 ease-in-out
        flex flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        md:top-4 md:bottom-4 md:h-[calc(100vh-32px)] md:left-4 md:rounded-3xl md:border
      `}>
        <div className="p-8 flex justify-between items-center">
            <h1 className="text-2xl font-bold font-heading text-transparent bg-clip-text bg-gradient-to-r from-neon-purple to-neon-blue drop-shadow-sm">
                Temple Manager
            </h1>
            {/* Close Button for Mobile */}
            <button onClick={onClose} className="md:hidden text-slate-400 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
      
      <nav className="mt-2 px-4 space-y-3 flex-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => onClose && onClose()} // Close sidebar on nav click (mobile)
            className={({ isActive }) =>
              `flex items-center gap-4 px-5 py-3.5 rounded-2xl transition-all duration-300 font-medium group ${
                isActive
                  ? 'bg-cyan-400/10 text-cyan-300 border border-cyan-400/20 shadow-[0_0_15px_rgba(34,211,238,0.3)]'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white hover:pl-6'
              }`
            }
          >
            <item.icon className={`w-5 h-5 transition-colors ${
                ({ isActive }) => isActive ? 'text-neon-cyan' : 'group-hover:text-neon-purple'
            }`} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      
      <div className="p-6 mt-auto">
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-colors">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-neon-purple to-neon-blue flex items-center justify-center text-white font-bold shadow-lg">
            TM
          </div>
          <div className="overflow-hidden">
            <p className="font-medium text-white truncate">Admin</p>
            <p className="text-xs text-slate-400 truncate">Manager</p>
          </div>
        </div>
      </div>
    </aside>
    </>
  );
};

export default Sidebar;
