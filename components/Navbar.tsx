import React from 'react';

interface NavbarProps {
  onReset: () => void;
  showReset: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onReset, showReset }) => {
  return (
    <nav className="w-full py-4 px-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={showReset ? onReset : undefined}>
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            NoteCleanse AI
          </span>
        </div>
        
        {showReset && (
          <button 
            onClick={onReset}
            className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
          >
            Start Over
          </button>
        )}
      </div>
    </nav>
  );
};