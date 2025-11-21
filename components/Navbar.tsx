import React from 'react';
import { Link } from 'react-router-dom';
import { Link2 } from 'lucide-react';

export const Navbar: React.FC = () => {
  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="bg-indigo-600 p-2 rounded-lg group-hover:bg-indigo-700 transition-colors">
                <Link2 className="h-6 w-6 text-white" />
              </div>
              <span className="ml-2 text-xl font-bold text-slate-900 tracking-tight">TinyLink</span>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <a 
               href="https://github.com" 
               target="_blank" 
               rel="noreferrer"
               className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
            >
              GitHub
            </a>
            <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs">
              US
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};
