import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const ALLOWED_MIME_TYPES = Object.freeze({
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
});

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg']);

function ensureUploadDir() {
  fs.mkdirSync(env.uploadDir, { recursive: true });
}

function hasValidMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return false;
}

function sanitizeDisplayFileName(originalName) {
  const base = path.basename(String(originalName || 'report.pdf'));
  return base.replace(/[^\w.\- ()]/g, '_').slice(0, 160) || 'report.pdf';
}

export const privateFileUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxUploadBytes,
    files: 1,
    fields: 30,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES[file.mimetype] || !ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new AppError('Only PDF, PNG, and JPEG files are permitted', 400));
    }
    cb(null, true);
  },
});

export function savePrivateUploadedFile(file) {
  if (!file) return null;
  const ext = ALLOWED_MIME_TYPES[file.mimetype];
  if (!ext) {
    throw new AppError('Unsupported file MIME type', 400);
  }
  if (!hasValidMagicBytes(file.buffer, file.mimetype)) {
    throw new AppError('Uploaded file contents do not match the declared file type', 400);
  }

  ensureUploadDir();
  const storageKey = `${crypto.randomUUID()}${ext}`;
  const resolvedRoot = path.resolve(env.uploadDir);
  const fullPath = path.resolve(resolvedRoot, storageKey);
  if (!fullPath.startsWith(resolvedRoot + path.sep)) {
    throw new AppError('Invalid file storage path', 400);
  }

  fs.writeFileSync(fullPath, file.buffer, { mode: 0o600 });
  const sha256 = crypto.createHash('sha256').update(file.buffer).digest('hex');

  return {
    storageKey,
    originalName: sanitizeDisplayFileName(file.originalname),
    mimeType: file.mimetype,
    sizeBytes: file.buffer.length,
    sha256,
  };
}

export function resolvePrivateFilePath(storageKey) {
  if (typeof storageKey !== 'string' || !/^[a-f\d\-]{36}\.(pdf|png|jpg)$/i.test(storageKey)) {
    throw new AppError('Invalid stored file identifier', 400);
  }
  const resolvedRoot = path.resolve(env.uploadDir);
  const fullPath = path.resolve(resolvedRoot, storageKey);
  if (!fullPath.startsWith(resolvedRoot + path.sep)) {
    throw new AppError('Forbidden file path', 403);
  }
  return fullPath;
}

export function streamPrivateFile(res, fileStorage) {
  if (!fileStorage?.storageKey) {
    throw new AppError('No binary file is attached to this record', 404);
  }
  const fullPath = resolvePrivateFilePath(fileStorage.storageKey);
  if (!fs.existsSync(fullPath)) {
    throw new AppError('Stored file could not be located', 404);
  }
  const safeName = sanitizeDisplayFileName(fileStorage.originalName);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', fileStorage.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName.replace(/"/g, '')}"`);
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  fs.createReadStream(fullPath).pipe(res);
}

export function createSyntheticPdfBuffer({ title = 'NirogSetu Lab Report', lines = [] } = {}) {
  const safe = (str) =>
    String(str)
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/([()\\])/g, '\\$1');
  const contentLines = [
    'BT',
    '/F1 14 Tf',
    '50 760 Td',
    `(${safe(title)}) Tj`,
    '/F1 10 Tf',
    '0 -22 Td',
    ...lines.flatMap((line) => [`(${safe(line)}) Tj`, '0 -16 Td']),
    'ET',
  ].join('\n');

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
    `5 0 obj << /Length ${Buffer.byteLength(contentLines, 'utf8')} >> stream\n${contentLines}\nendstream endobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}
