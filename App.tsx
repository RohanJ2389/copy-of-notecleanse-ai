import React, { useState, Suspense } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProcessingDashboard } from './components/ProcessingDashboard';
import { Footer } from './components/Footer';

// State to track the uploaded file and current processing stage
export type AppState = 'IDLE' | 'PROCESSING' | 'REVIEW' | 'ERROR';

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [appState, setAppState] = useState<AppState>('IDLE');
  const [pages, setPages] = useState<string[]>([]); // Original images (Data URLs)

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setAppState('PROCESSING');
  };

  const handleReset = () => {
    setFile(null);
    setPages([]);
    setAppState('IDLE');
  };

  const handleProcessingComplete = (extractedPages: string[]) => {
    setPages(extractedPages);
    setAppState('REVIEW');
  };

  const handleError = () => {
    setAppState('ERROR');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-50 selection:bg-indigo-500 selection:text-white">
      <ErrorBoundary>
        <Navbar onReset={handleReset} showReset={appState !== 'IDLE'} />
        
        <main className="flex-grow flex flex-col items-center justify-center p-4 sm:p-6 w-full max-w-7xl mx-auto">
          {appState === 'IDLE' && (
            <Hero onFileSelect={handleFileSelect} />
          )}

          {(appState === 'PROCESSING' || appState === 'REVIEW') && file && (
            <ProcessingDashboard
              file={file}
              initialPages={pages}
              onProcessingComplete={handleProcessingComplete}
              onBack={handleReset}
              isProcessing={appState === 'PROCESSING'}
            />
          )}

          {appState === 'ERROR' && (
            <div className="text-center p-12 bg-slate-800 rounded-xl border border-red-500/30 shadow-2xl">
              <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold mb-2">Something went wrong</h2>
              <p className="text-slate-400 mb-6 max-w-md">We couldn't process that PDF. It might be password protected, corrupted, or too complex.</p>
              <button 
                onClick={handleReset}
                className="px-6 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors font-medium"
              >
                Try Another File
              </button>
            </div>
          )}
        </main>
        
        <Footer />
      </ErrorBoundary>
    </div>
  );
};

export default App;