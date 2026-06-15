// Interface for detection result - Single Responsibility
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectionResult {
  className: string;
  confidence: number;
  boundingBox: BoundingBox;
  label: string;
}

export interface SpoofingClass {
  id: string;
  name: string;
  label: string;
  description: string;
  color: string;
}

export interface ProcessedImage {
  id: string;
  originalPath: string;
  width: number;
  height: number;
}
