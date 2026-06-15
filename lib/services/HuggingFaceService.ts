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

// Service for Hugging Face API
export class HuggingFaceDetectionService implements ISpoofingClassifier {
  private readonly apiUrl: string;
  private readonly apiToken: string | null;

  constructor() {
    // Hugging Face Space URL
    // Format: https://username-space-name.hf.space/api/predict
    this.apiUrl = process.env.NEXT_PUBLIC_HF_API_URL || 'https://huggingface.co/api/inference/MikeyWeilds/spoofing';
    this.apiToken = process.env.NEXT_PUBLIC_HF_API_TOKEN || null;
  }

  async detect(file: File): Promise<DetectionResponse> {
    const formData = new FormData();
    formData.append('image', file);

    const headers: Record<string, string> = {};
    if (this.apiToken) {
      headers['Authorization'] = `Bearer ${this.apiToken}`;
    }

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        body: formData,
        headers,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'HF Detection failed');
      }

      const result = await response.json();
      
      // Handle different response formats
      if (typeof result === 'string') {
        return JSON.parse(result);
      }
      
      return result;
    } catch (error) {
      console.error('HF API Error:', error);
      throw error;
    }
  }

  async classify(imagePath: string, boundingBox?: BoundingBox): Promise<ClassificationResult> {
    throw new Error('Use detect() method instead');
  }
}
