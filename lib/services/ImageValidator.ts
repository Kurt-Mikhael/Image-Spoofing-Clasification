import { IFaceDetector, ISpoofingClassifier, IImageValidator, 
         BoundingBox, ClassificationResult, ValidationResult } from '../interfaces';

// Implementation of ImageValidator with security checks
// Single Responsibility: Only validates image files
export class ImageValidator implements IImageValidator {
  private readonly maxSizeBytes: number;
  private readonly allowedTypes: string[];

  constructor(maxSizeMB: number = 10, allowedTypes: string[] = ['image/jpeg', 'image/png', 'image/webp']) {
    this.maxSizeBytes = maxSizeMB * 1024 * 1024;
    this.allowedTypes = allowedTypes;
  }

  validate(file: File): ValidationResult {
    // Check file type
    if (!this.allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: `Invalid file type. Allowed: ${this.allowedTypes.join(', ')}`
      };
    }

    // Check file size
    if (file.size > this.maxSizeBytes) {
      return {
        isValid: false,
        error: `File too large. Max size: ${this.maxSizeBytes / (1024 * 1024)}MB`
      };
    }

    // Check for empty file
    if (file.size === 0) {
      return {
        isValid: false,
        error: 'File is empty'
      };
    }

    return { isValid: true };
  }

  // Additional security: sanitize filename
  sanitizeFilename(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .replace(/_{2,}/g, '_')
      .substring(0, 100);
  }
}
