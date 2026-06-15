'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { DetectionResponse } from '@/lib/services/SpoofingDetectionService';

interface WebcamCaptureProps {
  onDetectionResult: (result: DetectionResponse) => void;
  onError: (error: string) => void;
}

export function WebcamCapture({ onDetectionResult, onError }: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isProcessingRef = useRef(false);

  const [isLoading, setIsLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [lastResult, setLastResult] = useState<DetectionResponse | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Start webcam and auto-scan
  const startWebcam = useCallback(async () => {
    try {
      setIsLoading(true);
      setCameraError(null);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      setCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          setIsLoading(false);
        };
      }
    } catch (err) {
      console.error('Camera error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setCameraError(`Failed to access webcam: ${errorMessage}. Please ensure camera permissions are granted.`);
      onError(`Failed to access webcam: ${errorMessage}`);
      setIsLoading(false);
      setCameraActive(false);
    }
  }, [onError]);

  // Stop webcam
  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setIsLoading(false);
    setLastResult(null);
    isProcessingRef.current = false;
    setIsProcessing(false);
  }, []);

  // Capture frame and send to API
  const captureAndDetect = useCallback(async () => {
    if (isProcessingRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== 4) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    isProcessingRef.current = true;
    setIsProcessing(true);

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.85);
    });

    if (!blob) {
      isProcessingRef.current = false;
      setIsProcessing(false);
      return;
    }

    const formData = new FormData();
    formData.append('image', blob, 'webcam-frame.jpg');

    try {
      const response = await fetch('/api/detect', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const result: DetectionResponse = await response.json();
        setLastResult(result);
        onDetectionResult(result);
      } else {
        const errorData = await response.json();
        console.error('API error:', errorData);
      }
    } catch (err) {
      console.error('Network error:', err);
    } finally {
      isProcessingRef.current = false;
      setIsProcessing(false);
    }
  }, [onDetectionResult]);

  // Auto-scanning interval: starts immediately when camera is active
  useEffect(() => {
    if (cameraActive) {
      // First capture immediately
      captureAndDetect();
      // Then every 4 seconds (optimized for faster inference)
      intervalRef.current = setInterval(captureAndDetect, 4000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [cameraActive, captureAndDetect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return (
    <div className="webcam-container">
      <div className="webcam-wrapper">
        {!cameraActive && !isLoading && (
          <div className="webcam-placeholder">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" color="var(--text-light)">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            <p>Camera is off</p>
            <span>Click "Start Camera" to begin</span>
          </div>
        )}

        {isLoading && (
          <div className="webcam-loading">
            <div className="spinner"></div>
            <p>Initializing camera...</p>
          </div>
        )}

        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="webcam-video"
          style={{ display: cameraActive && !isLoading ? 'block' : 'none' }}
        />

        <canvas
          ref={canvasRef}
          style={{ display: 'none' }}
        />
      </div>

      {cameraError && (
        <div className="error-message">{cameraError}</div>
      )}

      <div className="webcam-controls">
        {!cameraActive ? (
          <button className="webcam-btn start" onClick={startWebcam} disabled={isLoading}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            Start Camera
          </button>
        ) : (
          <button className="webcam-btn end" onClick={stopWebcam} disabled={isLoading}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <line x1="9" y1="9" x2="15" y2="15"/>
              <line x1="15" y1="9" x2="9" y2="15"/>
            </svg>
            Stop Camera
          </button>
        )}
      </div>

      <div className="live-status">
        <div className="live-indicator">
          {isProcessing ? (
            <>
              <span className="live-dot processing"></span>
              <span className="live-indicator-text">Analyzing...</span>
            </>
          ) : (
            <>
              <span className="live-dot"></span>
              <span className="live-indicator-text">LIVE</span>
            </>
          )}
        </div>
        <div className="live-detection">
          {lastResult && lastResult.detections[0] ? (
            <span
              className="live-class"
              style={{
                color: lastResult.detections[0].classification.className === 'realperson'
                  ? '#27ae60'
                  : '#e74c3c'
              }}
            >
              {lastResult.detections[0].classification.className === 'realperson'
                ? 'Real Person'
                : `Spoofing: ${lastResult.detections[0].classification.label}`}
            </span>
          ) : (
            <span className="live-class" style={{ color: '#7f8c8d' }}>
              Waiting for detection...
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
