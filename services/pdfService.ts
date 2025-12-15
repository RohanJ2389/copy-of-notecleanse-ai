// We avoid top-level imports of heavy libraries
import * as pdfjsLibType from 'pdfjs-dist';

// Define the shape of the global PDFJS lib if loaded via script
declare global {
  interface Window {
    pdfjsLib: typeof pdfjsLibType;
  }
}

let pdfJsLibPromise: Promise<typeof pdfjsLibType> | null = null;

const PDFJS_VERSION = '4.10.38';

const loadPdfJs = async (): Promise<typeof pdfjsLibType> => {
  if (pdfJsLibPromise) return pdfJsLibPromise;

  pdfJsLibPromise = new Promise(async (resolve, reject) => {
    // 1. Try dynamic import (works in standard Vite/Webpack envs if installed)
    try {
        // We use import() to get the module. 
        // In native ESM, 'lib' is a Module Namespace Object.
        // We destructure to get the named exports we need to configure.
        const lib = await import('pdfjs-dist');
        
        // Configure worker. 
        // CRITICAL: We use CDNJS for the worker because it provides a reliable, standalone file.
        // esm.sh sometimes bundles code that might conflict inside a worker environment.
        if (lib.GlobalWorkerOptions) {
             lib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.mjs`;
        }
        
        resolve(lib);
        return;
    } catch (e) {
        console.warn("Dynamic import of pdfjs-dist failed, falling back to CDN script injection", e);
    }

    // 2. Fallback: Script injection (Works in pure browser envs if import map fails)
    if (window.pdfjsLib) {
      resolve(window.pdfjsLib);
      return;
    }

    const script = document.createElement('script');
    script.src = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`;
    script.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;
        resolve(window.pdfjsLib);
      } else {
        reject(new Error('PDF.js failed to load from CDN'));
      }
    };
    script.onerror = () => reject(new Error('Network error loading PDF.js'));
    document.head.appendChild(script);
  });

  return pdfJsLibPromise!;
};

export const convertPDFToImages = async (
  file: File, 
  onProgress: (progress: number) => void
): Promise<string[]> => {
  const pdfjs = await loadPdfJs();
  
  const arrayBuffer = await file.arrayBuffer();
  
  // Use cMapUrl to ensure fonts load correctly (fixes "bad reading" or blank text issues)
  const loadingTask = pdfjs.getDocument({ 
    data: arrayBuffer,
    cMapUrl: `https://unpkg.com/pdfjs-dist@${PDFJS_VERSION}/cmaps/`,
    cMapPacked: true,
  });
  
  loadingTask.onProgress = (p) => {
    if (p.total > 0) {
      onProgress(p.loaded / p.total);
    }
  };

  const pdf = await loadingTask.promise;
  const pageImages: string[] = [];
  const totalPages = pdf.numPages;

  // Use an offscreen canvas for rendering
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });

  if (!context) throw new Error("Canvas context unavailable");

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    // Render at a reasonable scale (2.0 is good for quality)
    const viewport = page.getViewport({ scale: 2.0 });
    
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    // Reset transform to ensure clean render state
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);

    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    };

    // RenderPage returns a RenderTask which has a promise
    // Cast to any to avoid type mismatch with 'RenderParameters' which sometimes expects 'canvas' property in types
    await page.render(renderContext as any).promise;

    pageImages.push(canvas.toDataURL('image/jpeg', 0.8));
    onProgress(i / totalPages); // Update progress based on pages processed
  }

  return pageImages;
};