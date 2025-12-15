import React, { useState } from 'react';
import { generateContent } from '../services/geminiService';

interface Props {
  image: string; // Base64 Data URL
}

export const GeminiEnhancer: React.FC<Props> = ({ image }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleAnalyze = async () => {
    setIsLoading(true);
    setResult(null);
    try {
      const summary = await generateContent(image, "Analyze this handwritten note. Summarize the key points clearly in bullet points. If the handwriting is illegible, say so.");
      setResult(summary);
    } catch (error) {
      setResult("Error: Failed to analyze. Please check your configuration.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-2 opacity-10 pointer-events-none">
            <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8Z"/></svg>
        </div>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full text-left"
      >
        <h3 className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Ask Gemini AI
        </h3>
        <svg className={`w-5 h-5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="mt-4 space-y-4 animate-fade-in">
          {!result && (
            <>
              <button
                onClick={handleAnalyze}
                disabled={isLoading}
                className="w-full py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-all"
              >
                {isLoading ? 'Analyzing...' : 'Summarize Page'}
              </button>
            </>
          )}

          {result && (
            <div className="bg-slate-900/50 rounded-lg p-3 max-h-60 overflow-y-auto border border-slate-700">
              <div className="prose prose-invert prose-sm">
                <div className="whitespace-pre-wrap text-sm text-slate-300">{result}</div>
              </div>
              <button 
                onClick={() => setResult(null)}
                className="mt-3 text-xs text-indigo-400 hover:text-indigo-300"
              >
                Analyze Another
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};