# Face Spoofing Detection - Next.js App

## Setup Instructions

### Prerequisites
- Node.js 18+ (for Next.js)
- Python 3.9+ with PyTorch, timm, opencv-python, Pillow

### Python Dependencies
```bash
pip install torch torchvision timm opencv-python Pillow numpy
```

### Next.js Setup
```bash
npm install
npm run dev
```

## Architecture

### SOLID Principles Applied
1. **Single Responsibility**: Each component/service has one job
   - `ImageValidator` - only validates images
   - `SpoofingDetectionService` - only handles API calls
   - `ImageUpload` - only handles upload UI
   - `DetectionResult` - only displays results
   - `WebcamCapture` - only handles webcam and live scanning

2. **Open/Closed**: Extensible through interfaces
   - `IFaceDetector` - can swap face detection implementations
   - `ISpoofingClassifier` - can swap classification models
   - `IImageValidator` - can add different validation strategies

3. **Liskov Substitution**: Any implementation of interface can be used
   - `SpoofingDetectionService` implements `ISpoofingClassifier`
   - `ImageValidator` implements `IImageValidator`

4. **Interface Segregation**: Small, focused interfaces
   - `IFaceDetector` only has `detect()`
   - `ISpoofingClassifier` only has `classify()`
   - `IImageValidator` only has `validate()`

5. **Dependency Inversion**: Depend on abstractions
   - Components depend on interfaces, not concrete implementations
   - Services injected via constructor

### Security Measures
- Input validation (file type, size)
- Filename sanitization
- Rate limiting (5 requests/minute)
- Security headers (X-Content-Type-Options, X-Frame-Options, etc.)
- Path validation for Python script execution
- Timeout on inference (2 minutes)
- Temporary file cleanup
- No arbitrary code execution

## Model Details
- **Backbone**: DINOv3 ViT-Large
- **Head**: Multi-Sample Dropout Linear (MSD)
- **Input**: 320x320 RGB image
- **Classes**: 6 (realperson, fake_printed, fake_screen, fake_mask, fake_mannequin, fake_unknown)
- **Face Detection**: OpenCV Haar Cascade (bounding box generation)

## Application Modes

### 1. Upload Mode
- Drag & drop or click to upload image
- Supports JPEG, PNG, WebP (max 10MB)
- Single-shot detection with detailed results

### 2. Live Scan Mode
- Real-time webcam feed with bounding box overlay
- Automatic frame capture every 2 seconds
- Live indicator with current detection status
- Start/Stop camera and scanning controls

## API Endpoint
- **POST** `/api/detect`
- **Form Data**: `image` (File)
- **Response**: Detection results with bounding boxes and classifications

## Design
- Simplistic color scheme (blues, grays, clean whites)
- Responsive layout
- Accessible components
- Clean typography
- Canvas overlay for bounding boxes
- Mode switcher (Upload / Live Scan)
