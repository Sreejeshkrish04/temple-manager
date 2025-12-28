import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';

const Layout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen flex text-white relative">
            <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
            
            <main className="flex-1 md:ml-[280px] min-h-screen transition-all duration-300 w-full">
                {/* Mobile Header */}
                <div className="md:hidden p-4 flex items-center justify-between bg-glass-surface border-b border-white/10 sticky top-0 z-30 backdrop-blur-md">
                    <h1 className="text-lg font-bold font-heading text-transparent bg-clip-text bg-gradient-to-r from-neon-purple to-neon-blue">
                        Temple Manager
                    </h1>
                    <button 
                        onClick={() => setIsSidebarOpen(true)}
                        className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    >
                        <Menu className="w-6 h-6" />
                    </button>
                </div>

                <div className="max-w-7xl mx-auto p-4 md:p-8 lg:p-12">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default Layout;
