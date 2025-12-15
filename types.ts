export interface ProcessedPage {
  original: string; // Data URL
  processed: string; // Data URL
  id: string;
}

export interface ProcessingOptions {
  threshold: number; // 0-100
  filterStrength: number; // 0-100
  removeShadows: boolean;
  cleanEdges: boolean; // New option for masking border noise
}
