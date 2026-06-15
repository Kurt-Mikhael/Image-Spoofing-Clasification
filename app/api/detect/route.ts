import { NextRequest, NextResponse } from 'next/server';
import { writeFile, readFile, unlink } from 'fs/promises';
import { execFile } from 'child_process';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { promisify } from 'util';
import { existsSync } from 'fs';

const execFileAsync = promisify(execFile);

// Rate limiting storage
const requestCounts = new Map<string, { count: number; resetTime: number }>();

// Environment variables with defaults
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || '10485760'); // 10MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const RATE_LIMIT = parseInt(process.env.RATE_LIMIT || '20'); // requests per minute
const RATE_WINDOW = 60 * 1000; // 1 minute

// Hugging Face API configuration
const HF_API_URL = process.env.NEXT_PUBLIC_HF_API_URL || process.env.HF_API_URL;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = requestCounts.get(ip);

  if (!record || now > record.resetTime) {
    requestCounts.set(ip, { count: 1, resetTime: now + RATE_WINDOW });
    return true;
  }

  if (record.count >= RATE_LIMIT) {
    return false;
  }

  record.count++;
  return true;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9.-]/g, '_').replace(/_{2,}/g, '_').substring(0, 100);
}

export async function POST(request: NextRequest) {
  let inputPath: string | null = null;
  let outputPath: string | null = null;

  try {
    const ip = request.headers.get('x-forwarded-for') || 'unknown';

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { message: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return NextResponse.json(
        { message: 'No image file provided' },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { message: 'Invalid file type. Only JPEG, PNG, and WebP are allowed.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { message: 'File too large. Maximum size is 10MB.' },
        { status: 400 }
      );
    }

    const safeName = sanitizeFilename(file.name);
    const uniqueId = randomUUID();
    const tempDir = join(process.cwd(), 'tmp');
    inputPath = join(tempDir, `${uniqueId}_input_${safeName}`);
    outputPath = join(tempDir, `${uniqueId}_output.json`);

    const bytes = await file.arrayBuffer();
    await writeFile(inputPath, Buffer.from(bytes));

    const modelPath = process.env.MODEL_PATH || join(process.cwd(), 'model', 'model.onnx');
    const onnxPath = process.env.ONNX_PATH || join(process.cwd(), 'model', 'model.onnx');
    const scriptPath = join(process.cwd(), 'script', 'inference.py');
    const onnxScriptPath = join(process.cwd(), 'script', 'inference_onnx.py');

    let pythonCommands = process.platform === 'win32' 
      ? ['python', 'python3', 'py'] 
      : ['python3', 'python'];
    
    let lastError: any = null;
    let stdout = '';
    let stderr = '';
    
    // Try ONNX first if available (much faster)
    if (existsSync(onnxPath)) {
      for (const pythonCmd of pythonCommands) {
        try {
          const result = await execFileAsync(pythonCmd, [
            onnxScriptPath,
            '--image', inputPath,
            '--model', onnxPath,
            '--output', outputPath,
          ], {
            timeout: 120000,
            maxBuffer: 10 * 1024 * 1024,
          });
          stdout = result.stdout;
          stderr = result.stderr;
          break;
        } catch (err: any) {
          lastError = err;
        }
      }
    }
    
    // Fallback to PyTorch if ONNX failed
    if (!stdout) {
      for (const pythonCmd of pythonCommands) {
        try {
          const result = await execFileAsync(pythonCmd, [
            scriptPath,
            '--image', inputPath,
            '--model', modelPath,
            '--output', outputPath,
          ], {
            timeout: 120000,
            maxBuffer: 10 * 1024 * 1024,
          });
          stdout = result.stdout;
          stderr = result.stderr;
          break;
        } catch (err: any) {
          lastError = err;
        }
      }
    }
    
    if (!stdout && lastError) {
      throw lastError;
    }

    if (stderr) {
      console.error('[API] Python stderr:', stderr);
    }

    const resultData = await readFile(outputPath, 'utf-8');
    const result = JSON.parse(resultData);

    try {
      if (inputPath) await unlink(inputPath);
      if (outputPath) await unlink(outputPath);
    } catch {}

    if (result.error) {
      return NextResponse.json(
        { message: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json(result);

  } catch (error: any) {
    console.error('[API] Detection error:', error);
    console.error('[API] Error stdout:', error.stdout);
    console.error('[API] Error stderr:', error.stderr);
    console.error('[API] Error code:', error.code);
    console.error('[API] Error signal:', error.signal);
    
    try {
      if (inputPath) await unlink(inputPath);
      if (outputPath) await unlink(outputPath);
    } catch {}

    if (error.stderr && error.stderr.includes('ModuleNotFoundError')) {
      return NextResponse.json(
        { message: 'Python dependency missing. Please run: pip install torch torchvision timm opencv-python Pillow numpy onnxruntime' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: 'Internal server error. Please check server logs.' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
