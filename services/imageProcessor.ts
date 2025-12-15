import { ProcessingOptions } from '../types';

export const processImage = async (
  dataUrl: string, 
  options: ProcessingOptions
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      try {
        // 1. Setup Canvas
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          throw new Error('Canvas context unavailable');
        }

        const width = img.width;
        const height = img.height;
        canvas.width = width;
        canvas.height = height;

        // Draw original
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;

        // 2. High-Quality Background Estimation (Shadow Removal)
        let backgroundData: Uint8ClampedArray | null = null;
        
        if (options.removeShadows) {
            // Calculate a sampling scale roughly 1/32th of the image dimension
            const sampleSize = Math.max(32, Math.min(width, height) / 32);
            const smallW = Math.ceil(width / sampleSize);
            const smallH = Math.ceil(height / sampleSize);
            
            const smallCanvas = document.createElement('canvas');
            smallCanvas.width = smallW;
            smallCanvas.height = smallH;
            const smallCtx = smallCanvas.getContext('2d');
            
            if (smallCtx) {
                // Downscale (Average pixels)
                smallCtx.drawImage(img, 0, 0, smallW, smallH);
                
                // Upscale (Bilinear/Bicubic Interpolation)
                const blurCanvas = document.createElement('canvas');
                blurCanvas.width = width;
                blurCanvas.height = height;
                const blurCtx = blurCanvas.getContext('2d', { willReadFrequently: true });
                if (blurCtx) {
                    blurCtx.imageSmoothingEnabled = true;
                    blurCtx.imageSmoothingQuality = 'high';
                    blurCtx.drawImage(smallCanvas, 0, 0, width, height);
                    backgroundData = blurCtx.getImageData(0, 0, width, height).data;
                }
            }
        }

        // 3. Precompute Gamma/Contrast LUT
        // Goal: Darken mid-tones (handwriting) by ~5-10% without crushing blacks.
        // Gamma range target: 0.78 - 0.85 equivalent.
        // Base start at 1.1 to ensure mild darkening even at low strength.
        const gammaExponent = 1.1 + (options.filterStrength / 100) * 0.5; 
        
        const lut = new Uint8Array(256);
        for (let i = 0; i < 256; i++) {
            const normalized = i / 255;
            // Gamma curve: val = input ^ exponent
            let val = Math.pow(normalized, gammaExponent);
            // Map back to 0-255
            lut[i] = Math.min(255, Math.max(0, val * 255));
        }

        // 4. Soft White Cutoff
        // Relaxed formula: 255 - threshold * 0.25.
        // This keeps the cutoff high (closer to 255), so fewer light gray pixels are snapped to white.
        // Preserves faint pencil and light ink.
        const whiteCutoff = 255 - (options.threshold * 0.25);

        // --- Pass 1: Normalize & Apply LUT ---
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i+1];
          const b = data[i+2];
          
          // Calculate Luminance (Perceptual Grayscale)
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;

          // Normalize Lighting (Ratio-based)
          // Divide pixel by background to flatten illumination.
          let normalized = lum;
          if (backgroundData) {
            const bgLum = (backgroundData[i] * 0.299 + backgroundData[i+1] * 0.587 + backgroundData[i+2] * 0.114);
            // Protect against div by zero, assume minimal ambient light of 10
            normalized = (lum / Math.max(bgLum, 10)) * 255;
          }
          
          // Clamp
          let val = Math.max(0, Math.min(255, normalized));

          // Apply Gamma LUT (Darkens mid-tones)
          val = lut[Math.floor(val)];

          // Soft Threshold
          // Only snap strictly background noise to white.
          if (val > whiteCutoff) {
              val = 255; 
          } 

          // Write back grayscale
          data[i] = val;
          data[i+1] = val;
          data[i+2] = val;
        }

        // --- Pass 2: Light Despeckle (Remove Isolated Noise) ---
        // Only remove single pixels that are surrounded by pure white.
        // This preserves text (continuous) but removes scanner dust.
        const stride = width * 4;
        // Iterate avoiding borders
        for (let y = 1; y < height - 1; y++) {
             for (let x = 1; x < width - 1; x++) {
                 const idx = (y * width + x) * 4;
                 
                 // If pixel is not white
                 if (data[idx] < 255) {
                     // Check 4 neighbors
                     const up = data[idx - stride];
                     const down = data[idx + stride];
                     const left = data[idx - 4];
                     const right = data[idx + 4];

                     // If all neighbors are white, it's isolated noise.
                     if (up === 255 && down === 255 && left === 255 && right === 255) {
                         data[idx] = 255;
                         data[idx+1] = 255;
                         data[idx+2] = 255;
                     }
                 }
             }
        }

        ctx.putImageData(imageData, 0, 0);

        // -- Clean Edges (Conservative Crop Frame) --
        // Reduced to 0.5% margin to prevent losing vertical lines or marginalia.
        if (options.cleanEdges) {
            const marginX = width * 0.005; // 0.5% margin (Very conservative)
            const marginY = height * 0.005;
            
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, marginY); // Top
            ctx.fillRect(0, height - marginY, width, marginY); // Bottom
            ctx.fillRect(0, 0, marginX, height); // Left
            ctx.fillRect(width - marginX, 0, marginX, height); // Right
        }

        // Export as JPEG with high quality
        resolve(canvas.toDataURL('image/jpeg', 0.9));

      } catch (e) {
        reject(e);
      }
    };
    img.onerror = (e) => reject(new Error('Failed to load image for processing'));
    img.src = dataUrl;
  });
};