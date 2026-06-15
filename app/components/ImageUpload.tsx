'use client';

import { useCallback, useState } from 'react';

interface ImageUploadProps {
  previewUrl: string | null;
  onFileSelect: (file: File) => void;
  onDetect: () => void;
  loading: boolean;
  error: string | null;
  fileInputRef: React.RefObject<HTMLInputElement>;
}

export function ImageUpload({
  previewUrl,
  onFileSelect,
  onDetect,
  loading,
  error,
  fileInputRef,
}: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        onFileSelect(files[0]);
      }
    },
    [onFileSelect]
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        onFileSelect(files[0]);
      }
    },
    [onFileSelect]
  );

  return (
    <div className="upload-section">
      <div
        className={`upload-area ${isDragging ? 'dragging' : ''} ${previewUrl ? 'has-preview' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        {previewUrl ? (
          <div className="preview-container">
            <img src={previewUrl} alt="Preview" className="preview-image" />
            <div className="preview-overlay">
              <span>Click to change image</span>
            </div>
          </div>
        ) : (
          <div className="upload-placeholder">
            <svg
              className="upload-icon"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <p className="upload-text">Drag & drop an image here</p>
            <p className="upload-subtext">or click to browse</p>
            <p className="upload-hint">Supports: JPG, PNG, WebP (max 10MB)</p>
          </div>
        )}
      </div>

      {error && <div className="error-message">{error}</div>}

      {previewUrl && (
        <button
          className="detect-button"
          onClick={(e) => {
            e.stopPropagation();
            onDetect();
          }}
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="spinner"></span>
              Analyzing...
            </>
          ) : (
            'Detect Spoofing'
          )}
        </button>
      )}
    </div>
  );
}
