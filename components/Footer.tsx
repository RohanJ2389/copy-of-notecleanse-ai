import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full py-6 text-center text-slate-600 text-sm border-t border-slate-800 mt-auto">
      <p>NoteCleanse AI &copy; {new Date().getFullYear()}</p>
      <p className="mt-1 text-xs">Built with React, PDF.js, and Google Gemini.</p>
    </footer>
  );
};