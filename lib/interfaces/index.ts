import { DetectionResult, ProcessedImage } from '../types';

// Interface Segregation & Dependency Inversion
// Abstract interface for face detection - can be implemented with different providers
export interface IFaceDetector {
  detect(imagePath: string): Promise<DetectionResult[]>;
}

// Abstract interface for spoofing classification
export interface ISpoofingClassifier {
  classify(imagePath: string, boundingBox?: BoundingBox): Promise<ClassificationResult>;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ClassificationResult {
  className: string;
  confidence: number;
  allProbabilities: Record<string, number>;
}

// Abstract interface for image validation
export interface IImageValidator {
  validate(file: File): ValidationResult;
}

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}
