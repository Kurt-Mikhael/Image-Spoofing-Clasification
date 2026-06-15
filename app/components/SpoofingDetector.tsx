'use client';

import { useState, useRef, useCallback } from 'react';
import { ImageValidator } from '@/lib/services/ImageValidator';
import { SpoofingDetectionService } from '@/lib/services/SpoofingDetectionService';
import { DetectionResponse } from '@/lib/services/SpoofingDetectionService';
import { ImageUpload } from './ImageUpload';
import { DetectionResult } from './DetectionResult';
import { WebcamCapture } from './WebcamCapture';

type Mode = 'upload' | 'live';

export default function SpoofingDetector() {
  const [mode, setMode] = useState<Mode>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<DetectionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Services - Dependency Inversion
  const validator = new ImageValidator();
  const detectionService = new SpoofingDetectionService();

  const handleFileSelect = useCallback((file: File) => {
    setResult(null);
    setError(null);

    const validation = validator.validate(file);
    if (!validation.isValid) {
      setError(validation.error || 'Invalid file');
      return;
    }

    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  }, [validator]);

  const handleDetect = useCallback(async () => {
    if (!selectedFile) return;

    setLoading(true);
    setError(null);

    try {
      const detectionResult = await detectionService.detect(selectedFile);
      setResult(detectionResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Detection failed');
    } finally {
      setLoading(false);
    }
  }, [selectedFile, detectionService]);

  const handleLiveDetection = useCallback((detectionResult: DetectionResponse) => {
    setResult(detectionResult);
  }, []);

  const handleReset = useCallback(() => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleModeChange = useCallback((newMode: Mode) => {
    setMode(newMode);
    handleReset();
  }, [handleReset]);

  return (
    <div className="detector-container">
      <div className="detector-header">
        <h1>Face Spoofing Detection</h1>
        <p>Upload an image or use live camera to detect spoofing attacks</p>
      </div>

      <div className="mode-switcher">
        <button
          className={`mode-btn ${mode === 'upload' ? 'active' : ''}`}
          onClick={() => handleModeChange('upload')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          Upload Image
        </button>
        <button
          className={`mode-btn ${mode === 'live' ? 'active' : ''}`}
          onClick={() => handleModeChange('live')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
            <circle cx="12" cy="13" r="4"/>
          </svg>
          Live Scan
        </button>
      </div>

      <div className="detector-content">
        {mode === 'upload' ? (
          !result ? (
            <ImageUpload
              previewUrl={previewUrl}
              onFileSelect={handleFileSelect}
              onDetect={handleDetect}
              loading={loading}
              error={error}
              fileInputRef={fileInputRef}
            />
          ) : (
            <DetectionResult
              result={result}
              previewUrl={previewUrl!}
              onReset={handleReset}
            />
          )
        ) : (
          <WebcamCapture
            onDetectionResult={handleLiveDetection}
            onError={setError}
          />
        )}
      </div>

      {error && mode === 'live' && (
        <div className="error-message live-error">{error}</div>
      )}
    </div>
  );
}
