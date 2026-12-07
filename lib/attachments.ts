import type { AttachmentItem, ModelConfig } from './types';

export const MAX_FILE_SIZE_BYTES = 7 * 1024 * 1024;
export const MAX_ATTACHMENTS = 4;
export const MAX_TEXT_LENGTH = 24_000;
export const MAX_IMAGE_DIMENSION = 2048;

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
const ALLOWED_TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'csv',
  'json',
  'py',
  'js',
  'jsx',
  'ts',
  'tsx',
  'cpp',
  'cc',
  'c',
  'h',
  'hpp',
  'java',
  'html',
  'css',
  'sql',
  'sh',
  'yaml',
  'yml',
  'tex',
]);

export function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(blob);
  });
}

function readAsText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read text file'));
    reader.readAsText(blob);
  });
}

function compressImageFile(
  file: File,
  maxDim: number
): Promise<{ dataUrl: string; width: number; height: number; size: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { naturalWidth: w, naturalHeight: h } = img;
      if (!w || !h || w * h > 25_000_000) { reject(new Error('Image dimensions exceed the decoding limit')); return; }
      // Preserve untouched original pixels when the image is already within limits
      // so thin math bars (conjugate overlines, fraction lines, primes, minus signs) never blur.
      if (w <= maxDim && h <= maxDim && file.size <= 1_800_000) {
        readAsDataUrl(file)
          .then((dataUrl) => resolve({ dataUrl, width: w, height: h, size: file.size }))
          .catch(reject);
        return;
      }
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable'));
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      const outputMime = file.type === 'image/png' && w * h < 2_500_000 ? 'image/png' : 'image/jpeg';
      const dataUrl = canvas.toDataURL(outputMime, 0.95);
      const approxBytes = Math.round((dataUrl.length * 3) / 4);
      resolve({ dataUrl, width: w, height: h, size: approxBytes });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image'));
    };
    img.src = url;
  });
}

/**
 * Lightweight client-side text extraction for uncompressed PDF text blocks (fallback for non-PDF-native models).
 * Native PDF-capable models (Gemini, Claude) receive the full base64 PDF directly.
 */
function extractBasicPdfText(buffer: ArrayBuffer): string {
  try {
    const bytes = new Uint8Array(buffer);
    const latin = new TextDecoder('latin1').decode(bytes);
    const matches = latin.match(/\(([^()\\]{3,200})\)\s*Tj/g);
    if (!matches || matches.length === 0) return '';
    const pieces = matches
      .slice(0, 600)
      .map((m) => m.replace(/^\(/, '').replace(/\)\s*Tj$/, '').replace(/\\n/g, '\n'))
      .filter((s) => /[A-Za-z0-9\u0600-\u06FF]/.test(s));
    return pieces.join(' ').trim();
  } catch {
    return '';
  }
}

export async function processStudyFile(
  file: File,
  opts: { compressImages: boolean }
): Promise<{ ok: true; item: AttachmentItem } | { ok: false; error: string }> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      error: `${file.name} exceeds the 7 MB file size limit (${formatBytes(file.size)}).`,
    };
  }

  const ext = getFileExtension(file.name);
  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  if (ALLOWED_IMAGE_MIMES.has(file.type) || ['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    try {
      const signature = new Uint8Array(await file.slice(0,12).arrayBuffer());
      const kind = signature[0] === 137 && signature[1] === 80 && signature[2] === 78 && signature[3] === 71 ? 'image/png' : signature[0] === 255 && signature[1] === 216 && signature[2] === 255 ? 'image/jpeg' : String.fromCharCode(...signature.slice(0,4)) === 'RIFF' && String.fromCharCode(...signature.slice(8,12)) === 'WEBP' ? 'image/webp' : null;
      if (!kind) return { ok:false, error:'Only valid PNG, JPG and WebP images can be attached.' };
      file = new File([file],file.name,{type:kind});
      if (opts.compressImages && typeof document !== 'undefined') {
        const compressed = await compressImageFile(file, MAX_IMAGE_DIMENSION);
        return {
          ok: true,
          item: {
            id,
            name: file.name,
            mimeType: file.type || 'image/jpeg',
            size: compressed.size,
            kind: 'image',
            dataUrl: compressed.dataUrl,
            width: compressed.width,
            height: compressed.height,
          },
        };
      }
      const dataUrl = await readAsDataUrl(file);
      return {
        ok: true,
        item: {
          id,
          name: file.name,
          mimeType: file.type || 'image/png',
          size: file.size,
          kind: 'image',
          dataUrl,
        },
      };
    } catch {
      return { ok: false, error: `Could not read image "${file.name}".` };
    }
  }

  if (file.type === 'application/pdf' || ext === 'pdf') {
    try {
      if (await file.slice(0, 5).text() !== '%PDF-') return { ok:false, error:'Invalid PDF file.' };
      const data = new Blob([file], { type: 'application/pdf' });
      const [dataUrl, arrayBuffer] = await Promise.all([readAsDataUrl(data), file.arrayBuffer()]);
      const extractedText = extractBasicPdfText(arrayBuffer);
      return {
        ok: true,
        item: {
          id,
          name: file.name,
          mimeType: 'application/pdf',
          size: file.size,
          kind: 'pdf',
          dataUrl,
          textContent: extractedText || undefined,
        },
      };
    } catch {
      return { ok: false, error: `Could not read PDF "${file.name}".` };
    }
  }

  if (file.type.startsWith('text/') || ALLOWED_TEXT_EXTENSIONS.has(ext)) {
    try {
      const textContent = (await readAsText(file.slice(0, MAX_TEXT_LENGTH * 4))).slice(0, MAX_TEXT_LENGTH);
      return {
        ok: true,
        item: {
          id,
          name: file.name,
          mimeType: file.type || 'text/plain',
          size: file.size,
          kind: 'text',
          textContent,
        },
      };
    } catch {
      return { ok: false, error: `Could not read file "${file.name}".` };
    }
  }

  return {
    ok: false,
    error: `Unsupported file type: "${file.name}". Supported: PNG, JPG, WebP, PDF, TXT, MD, CSV, JSON, and code files.`,
  };
}

export function checkAttachmentCompatibility(
  attachments: AttachmentItem[],
  model: ModelConfig | null
): { hasImageWarning: boolean; hasPdfWarning: boolean } {
  if (!model || attachments.length === 0) {
    return { hasImageWarning: false, hasPdfWarning: false };
  }
  const hasImages = attachments.some((a) => a.kind === 'image');
  const hasPdfs = attachments.some((a) => a.kind === 'pdf');
  return {
    hasImageWarning: hasImages && !model.capabilities.vision,
    hasPdfWarning: hasPdfs && !model.capabilities.pdf,
  };
}
