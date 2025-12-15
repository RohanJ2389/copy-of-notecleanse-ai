// Lazy load jsPDF
import { jsPDF } from 'jspdf';

export const generatePDF = async (images: string[], filename: string): Promise<void> => {
  // If we were using CDN injection for jsPDF, we'd handle it here similar to pdf.ts
  // Assuming 'jspdf' is available in the environment as per "Tech Stack"
  // If standard import works:
  
  if (images.length === 0) return;

  // Initialize with first image dimensions
  // We need to load the image to get dimensions
  const getDims = (url: string): Promise<{w: number, h: number}> => {
      return new Promise((resolve) => {
          const i = new Image();
          i.onload = () => resolve({w: i.width, h: i.height});
          i.src = url;
      });
  };

  const firstDims = await getDims(images[0]);
  const pdf = new jsPDF({
    orientation: firstDims.w > firstDims.h ? 'l' : 'p',
    unit: 'px',
    format: [firstDims.w, firstDims.h]
  });

  for (let i = 0; i < images.length; i++) {
    if (i > 0) {
        const dims = await getDims(images[i]);
        pdf.addPage([dims.w, dims.h], dims.w > dims.h ? 'l' : 'p');
    }
    
    const dims = await getDims(images[i]);
    pdf.addImage(images[i], 'JPEG', 0, 0, dims.w, dims.h);
  }

  pdf.save(filename);
};