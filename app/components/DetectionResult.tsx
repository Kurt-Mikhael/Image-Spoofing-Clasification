'use client';

import { DetectionResponse } from '@/lib/services/SpoofingDetectionService';

interface DetectionResultProps {
  result: DetectionResponse;
  previewUrl: string;
  onReset: () => void;
}

export function DetectionResult({ result, previewUrl, onReset }: DetectionResultProps) {
  const detection = result.detections[0];
  const classification = detection.classification;

  const isSpoofing = classification.className !== 'realperson';

  return (
    <div className="result-section">
      <div className="result-main">
        <div className="canvas-container">
          <img
            src={previewUrl}
            alt="Uploaded"
            className="result-canvas"
            style={{ maxWidth: '100%', height: 'auto' }}
          />
        </div>

        <div className="result-details">
          <div className={`result-verdict ${isSpoofing ? 'spoofing' : 'real'}`}>
            <div className="verdict-icon">
              {isSpoofing ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e74c3c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/>
                  <line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#27ae60" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              )}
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

        </div>
      </div>

      <button className="reset-button" onClick={onReset}>
        Analyze Another Image
      </button>
    </div>
  );
}
