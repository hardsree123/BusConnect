import React from 'react';
import { UserRole } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  userRole: UserRole;
  onToggleRole: () => void;
  onNavigateHome: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, userRole, onToggleRole, onNavigateHome }) => {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="bg-indigo-600 text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div 
            className="flex items-center space-x-2 cursor-pointer" 
            onClick={onNavigateHome}
          >
            <span className="material-symbols-rounded text-3xl">directions_bus</span>
            <h1 className="text-xl font-bold tracking-tight">BusConnect</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="text-xs font-medium bg-indigo-500 px-3 py-1 rounded-full uppercase tracking-wider">
              {userRole === UserRole.OWNER ? 'Operator Panel' : 'Passenger View'}
            </span>
            <button
              onClick={onToggleRole}
              className="p-2 rounded-full hover:bg-indigo-500 transition-colors"
              title="Switch Role"
            >
              <span className="material-symbols-rounded">swap_horiz</span>
            </button>
          </div>
        </div>
      </header>
      
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6">
        {children}
      </main>

      <footer className="bg-gray-100 py-6 text-center text-sm text-gray-500 border-t">
        <p>© 2024 BusConnect PWA MVP. All rights reserved.</p>
      </footer>
    </div>
  );
};
