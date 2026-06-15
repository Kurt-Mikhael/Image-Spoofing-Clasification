import { ISpoofingClassifier, BoundingBox, ClassificationResult } from '../interfaces';

// DTO for detection response
export interface DetectionResponse {
  imageWidth: number;
  imageHeight: number;
  detections: Array<{
    boundingBox: BoundingBox;
    classification: ClassificationResult & {
      label: string;
      color: string;
    };
  }>;
  modelUsed: string;
  device: string;
}

// Service for API communication
// Supports both local API and Hugging Face API
export class SpoofingDetectionService implements ISpoofingClassifier {
  private readonly apiEndpoint: string;
  private readonly hfApiUrl: string | null;
  private readonly hfApiToken: string | null;
  private useHuggingFace: boolean;

  constructor(apiEndpoint: string = '/api/detect') {
    this.apiEndpoint = apiEndpoint;
    // Check if we should use Hugging Face API
    this.hfApiUrl = process.env.NEXT_PUBLIC_HF_API_URL || null;
    this.hfApiToken = process.env.NEXT_PUBLIC_HF_API_TOKEN || null;
    this.useHuggingFace = !!this.hfApiUrl;
  }

  async detect(file: File): Promise<DetectionResponse> {
    // Use Hugging Face if configured
    if (this.useHuggingFace && this.hfApiUrl) {
      return this.detectWithHuggingFace(file);
    }
    
    // Otherwise use local API
    return this.detectLocal(file);
  }

  private async detectLocal(file: File): Promise<DetectionResponse> {
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(this.apiEndpoint, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Detection failed');
    }

    return response.json();
  }

  private async detectWithHuggingFace(file: File): Promise<DetectionResponse> {
    if (!this.hfApiUrl) {
      throw new Error('Hugging Face API URL not configured');
    }

    const formData = new FormData();
    formData.append('image', file);

    const headers: Record<string, string> = {};
    if (this.hfApiToken) {
      headers['Authorization'] = `Bearer ${this.hfApiToken}`;
    }

    const response = await fetch(this.hfApiUrl, {
      method: 'POST',
      body: formData,
      headers,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'HF Detection failed');
    }

    // Parse HF response
    const hfResult = await response.json();
    
    if (typeof hfResult === 'string') {
      return JSON.parse(hfResult);
    }
    
    return hfResult;
  }

  // Not used directly but required by interface
  async classify(imagePath: string, boundingBox?: BoundingBox): Promise<ClassificationResult> {
    throw new Error('Use detect() method instead');
  }
}
