import React, { useEffect, useState, useRef, useCallback } from 'react';
import { convertPDFToImages } from '../services/pdfService';
import { processImage } from '../services/imageProcessor';
import { generatePDF } from '../services/pdfGenerator';
import { ProcessedPage, ProcessingOptions } from '../types';
import { GeminiEnhancer } from './GeminiEnhancer';

interface DashboardProps {
  file: File;
  initialPages: string[];
  onProcessingComplete: (pages: string[]) => void;
  onBack: () => void;
  isProcessing: boolean;
}

export const ProcessingDashboard: React.FC<DashboardProps> = ({ 
  file, 
  initialPages,
  onProcessingComplete, 
  onBack,
  isProcessing 
}) => {
  const [processedPages, setProcessedPages] = useState<ProcessedPage[]>([]);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [statusText, setStatusText] = useState('Initializing...');
  const [options, setOptions] = useState<ProcessingOptions>({
    threshold: 60, // Default slightly higher for the new adaptive algo
    filterStrength: 50,
    removeShadows: true,
    cleanEdges: true
  });
  const [isExporting, setIsExporting] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Initial PDF Load
  useEffect(() => {
    if (!isProcessing || initialPages.length > 0) return;

    const loadPDF = async () => {
      try {
        setStatusText('Reading PDF pages...');
        const pages = await convertPDFToImages(file, (progress) => {
          setLoadingProgress(Math.round(progress * 50)); // First 50% is loading
        });
        onProcessingComplete(pages);
      } catch (err) {
        console.error(err);
        alert('Failed to load PDF');
        onBack();
      }
    };
    loadPDF();
  }, [file, isProcessing, initialPages, onProcessingComplete, onBack]);

  // Image Processing Effect
  useEffect(() => {
    if (initialPages.length === 0) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    const runProcessing = async () => {
      setStatusText('Applying filters...');
      const results: ProcessedPage[] = [];
      
      for (let i = 0; i < initialPages.length; i++) {
        if (signal.aborted) return;
        
        const original = initialPages[i];
        // Process sequentially to keep UI responsive
        const processed = await processImage(original, options);
        
        results.push({
          id: `page-${i}`,
          original,
          processed
        });

        // 50% to 100% is processing
        setLoadingProgress(50 + Math.round(((i + 1) / initialPages.length) * 50));
      }
      
      if (!signal.aborted) {
        setProcessedPages(results);
        setStatusText('Done');
      }
    };

    runProcessing();
    
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [initialPages, options]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const images = processedPages.map(p => p.processed);
      await generatePDF(images, "Cleaned_Notes.pdf");
    } catch (e) {
      alert("Error generating PDF");
    } finally {
      setIsExporting(false);
    }
  };

  const handleAutoThreshold = () => {
    setOptions(prev => ({
      ...prev,
      threshold: 65, // Sweet spot for adaptive threshold
      removeShadows: true,
      cleanEdges: true
    }));
  };

  if (processedPages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center w-full py-20 animate-pulse">
        <div className="w-24 h-24 relative mb-8">
          <div className="absolute inset-0 border-4 border-indigo-500/30 rounded-full"></div>
          <div 
            className="absolute inset-0 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin"
            style={{ transform: `rotate(${loadingProgress * 3.6}deg)` }}
          ></div>
          <div className="absolute inset-0 flex items-center justify-center font-bold text-xl text-indigo-400">
            {loadingProgress}%
          </div>
        </div>
        <h3 className="text-xl font-medium text-white mb-2">{statusText}</h3>
        <p className="text-slate-400">Please wait while we cleanse your notes...</p>
      </div>
    );
  }

  const currentPage = processedPages[previewIndex];

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in-up">
      {/* Sidebar Controls */}
      <div className="lg:col-span-3 space-y-6">
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg">
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
            Cleanse Settings
          </h3>
          
          <div className="space-y-5">
            {/* Shadow Removal Toggle */}
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-300">
                Shadow Removal
              </label>
              <button
                onClick={() => setOptions(o => ({...o, removeShadows: !o.removeShadows}))}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-800 ${options.removeShadows ? 'bg-indigo-600' : 'bg-slate-600'}`}
              >
                <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform duration-200 ${options.removeShadows ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>

             {/* Clean Edges Toggle */}
             <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-300">
                Clean Edges (Crop)
              </label>
              <button
                onClick={() => setOptions(o => ({...o, cleanEdges: !o.cleanEdges}))}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-800 ${options.cleanEdges ? 'bg-indigo-600' : 'bg-slate-600'}`}
              >
                <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform duration-200 ${options.cleanEdges ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>

            {/* Threshold Slider */}
            <div>
              <div className="flex items-center justify-between mb-2">
                 <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Threshold
                </label>
                <span className="text-xs font-mono text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded">
                  {options.threshold}
                </span>
              </div>
             
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={options.threshold}
                onChange={(e) => setOptions(o => ({...o, threshold: parseInt(e.target.value)}))}
                className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400"
              />
               <div className="flex justify-between mt-2">
                  <p className="text-[10px] text-slate-500">More Detail</p>
                  <button 
                    onClick={handleAutoThreshold}
                    className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    AUTO
                  </button>
                  <p className="text-[10px] text-slate-500">Cleaner</p>
               </div>
            </div>
          </div>
        </div>

        <button
          onClick={handleExport}
          disabled={isExporting}
          className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2"
        >
          {isExporting ? (
             <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
               <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
               <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
             </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          )}
          Download PDF
        </button>

        <GeminiEnhancer image={currentPage.processed} />
      </div>

      {/* Main Preview */}
      <div className="lg:col-span-9 flex flex-col gap-4">
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 min-h-[500px] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Previewing Page {previewIndex + 1} of {processedPages.length}</h2>
            <div className="flex gap-2">
              <button 
                onClick={() => setPreviewIndex(Math.max(0, previewIndex - 1))}
                disabled={previewIndex === 0}
                className="p-2 hover:bg-slate-700 rounded-lg disabled:opacity-50 transition-colors"
              >
                ← Prev
              </button>
              <button 
                onClick={() => setPreviewIndex(Math.min(processedPages.length - 1, previewIndex + 1))}
                disabled={previewIndex === processedPages.length - 1}
                className="p-2 hover:bg-slate-700 rounded-lg disabled:opacity-50 transition-colors"
              >
                Next →
              </button>
            </div>
          </div>
          
          <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-slate-400 uppercase">Before</span>
              <div className="relative aspect-[3/4] bg-slate-900 rounded-lg overflow-hidden border border-slate-700 shadow-inner">
                <img 
                  src={currentPage.original} 
                  alt="Original" 
                  className="absolute inset-0 w-full h-full object-contain"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-indigo-400 uppercase">After (Cleaned)</span>
              <div className="relative aspect-[3/4] bg-white rounded-lg overflow-hidden border border-indigo-500/30 shadow-2xl">
                <img 
                  src={currentPage.processed} 
                  alt="Processed" 
                  className="absolute inset-0 w-full h-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Thumbnail Strip */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {processedPages.map((page, idx) => (
            <button
              key={page.id}
              onClick={() => setPreviewIndex(idx)}
              className={`flex-shrink-0 w-20 aspect-[3/4] rounded-md overflow-hidden border-2 transition-all ${
                previewIndex === idx ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-700 opacity-60 hover:opacity-100'
              }`}
            >
              <img src={page.processed} alt={`Thumb ${idx}`} className="w-full h-full object-cover bg-white" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};