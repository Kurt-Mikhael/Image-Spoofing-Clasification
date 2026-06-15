'use client';

import { useRef, useEffect, useState } from 'react';
import { DetectionResponse } from '@/lib/services/SpoofingDetectionService';

interface DetectionResultProps {
  result: DetectionResponse;
  previewUrl: string;
  onReset: () => void;
}

export function DetectionResult({ result, previewUrl, onReset }: DetectionResultProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedDetection, setSelectedDetection] = useState(0);

  const detection = result.detections[selectedDetection];
  const classification = detection.classification;

  // Draw bounding box on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      // Set canvas dimensions
      canvas.width = result.imageWidth;
      canvas.height = result.imageHeight;

      // Draw image
      ctx.drawImage(img, 0, 0);

      // Draw all bounding boxes
      result.detections.forEach((det, idx) => {
        const box = det.boundingBox;
        const isSelected = idx === selectedDetection;
        const color = det.classification.color;

        ctx.strokeStyle = color;
        ctx.lineWidth = isSelected ? 4 : 2;
        ctx.strokeRect(box.x, box.y, box.width, box.height);

        // Draw label background
        const label = det.classification.label;
        const confidence = `${(det.classification.confidence * 100).toFixed(1)}%`;
        const text = `${label} ${confidence}`;
        
        ctx.font = isSelected ? 'bold 16px sans-serif' : '14px sans-serif';
        const textMetrics = ctx.measureText(text);
        const textHeight = 20;
        
        ctx.fillStyle = color;
        ctx.fillRect(
          box.x,
          box.y - textHeight - 4,
          textMetrics.width + 12,
          textHeight + 4
        );

        // Draw label text
        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, box.x + 6, box.y - 6);

        // Draw corner markers for selected
        if (isSelected) {
          const cornerSize = 8;
          ctx.fillStyle = color;
          
          // Top-left
          ctx.fillRect(box.x - 2, box.y - 2, cornerSize, 3);
          ctx.fillRect(box.x - 2, box.y - 2, 3, cornerSize);
          
          // Top-right
          ctx.fillRect(box.x + box.width - cornerSize + 2, box.y - 2, cornerSize, 3);
          ctx.fillRect(box.x + box.width - 2, box.y - 2, 3, cornerSize);
          
          // Bottom-left
          ctx.fillRect(box.x - 2, box.y + box.height - 2, cornerSize, 3);
          ctx.fillRect(box.x - 2, box.y + box.height - cornerSize + 2, 3, cornerSize);
          
          // Bottom-right
          ctx.fillRect(box.x + box.width - cornerSize + 2, box.y + box.height - 2, cornerSize, 3);
          ctx.fillRect(box.x + box.width - 2, box.y + box.height - cornerSize + 2, 3, cornerSize);
        }
      });
    };
    img.src = previewUrl;
  }, [result, previewUrl, selectedDetection]);

  const isSpoofing = classification.className !== 'realperson';

  return (
    <div className="result-section">
      <div className="result-main">
        <div className="canvas-container">
          <canvas
            ref={canvasRef}
            className="result-canvas"
            style={{ maxWidth: '100%', height: 'auto' }}
          />
        </div>

        <div className="result-details">
          <div className={`result-verdict ${isSpoofing ? 'spoofing' : 'real'}`}>
            <div className="verdict-icon">
              {isSpoofing ? '⚠️' : '✓'}
            </div>
            <div className="verdict-text">
              <h2>{classification.label}</h2>
              <p>{isSpoofing ? 'Potential spoofing detected' : 'Authentic face detected'}</p>
            </div>
          </div>

          <div className="confidence-section">
            <h3>Confidence Score</h3>
            <div className="confidence-bar">
              <div
                className="confidence-fill"
                style={{
                  width: `${classification.confidence * 100}%`,
                  backgroundColor: classification.color,
                }}
              />
              <span className="confidence-value">
                {(classification.confidence * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="probabilities-section">
            <h3>All Probabilities</h3>
            {Object.entries(classification.allProbabilities)
              .sort(([, a], [, b]) => b - a)
              .map(([className, prob]) => (
                <div key={className} className="probability-row">
                  <span className="prob-label">
                    {className.replace('_', ' ')}
                  </span>
                  <div className="prob-bar-container">
                    <div
                      className="prob-bar"
                      style={{
                        width: `${prob * 100}%`,
                        backgroundColor: className === classification.className ? classification.color : '#e0e0e0',
                      }}
                    />
                  </div>
                  <span className="prob-value">{(prob * 100).toFixed(1)}%</span>
                </div>
              ))}
          </div>

          {result.detections.length > 1 && (
            <div className="detections-list">
              <h3>Detected Faces</h3>
              {result.detections.map((det, idx) => (
                <button
                  key={idx}
                  className={`detection-item ${idx === selectedDetection ? 'selected' : ''}`}
                  onClick={() => setSelectedDetection(idx)}
                >
                  <span
                    className="detection-color"
                    style={{ backgroundColor: det.classification.color }}
                  />
                  <span className="detection-label">
                    {det.classification.label}
                  </span>
                  <span className="detection-confidence">
                    {(det.classification.confidence * 100).toFixed(1)}%
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="model-info">
            <p>Model: {result.modelUsed}</p>
            <p>Device: {result.device}</p>
          </div>
        </div>
      </div>

      <button className="reset-button" onClick={onReset}>
        Analyze Another Image
      </button>
    </div>
  );
}
