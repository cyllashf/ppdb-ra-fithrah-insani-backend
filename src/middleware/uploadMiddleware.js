// src/middleware/uploadMiddleware.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');
const {
  DOC_TYPES,
  ALLOWED_DOCUMENT_EXTENSIONS,
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_FILE_SIZE_BYTES,
} = require('../utils/validators');

const PROJECT_ROOT = path.resolve(__dirname, '../..');
const UPLOAD_ROOT_DIR = path.join(PROJECT_ROOT, 'uploads');
const APPLICANTS_UPLOAD_DIR = path.join(UPLOAD_ROOT_DIR, 'applicants');

function ensureUploadDir() {
  fs.mkdirSync(APPLICANTS_UPLOAD_DIR, { recursive: true });
}

function sanitizeOriginalFileName(rawName) {
  const base = path.basename(String(rawName || 'dokumen')).trim();
  const cleaned = base.replace(/[^\w.\-() ]+/g, '_').replace(/\s+/g, '_');
  return cleaned.slice(0, 200) || 'dokumen';
}

function toRelativeStoragePath(absolutePath) {
  return path.relative(PROJECT_ROOT, absolutePath).split(path.sep).join('/');
}

function resolveSafeUploadPath(relativePath) {
  if (!relativePath || typeof relativePath !== 'string') return null;
  const resolved = path.resolve(PROJECT_ROOT, relativePath);
  const allowedPrefix = `${path.resolve(APPLICANTS_UPLOAD_DIR)}${path.sep}`;
  if (!resolved.startsWith(allowedPrefix)) {
    return null;
  }
  return resolved;
}

function deleteFileIfExists(filePath) {
  if (!filePath) return;
  try {
    const resolved = path.isAbsolute(filePath)
      ? filePath
      : resolveSafeUploadPath(filePath);
    if (resolved && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch {
    // Cleanup bersifat best-effort agar tidak menutupi error utama
  }
}

function cleanupUploadedFiles(filesInput) {
  if (!filesInput) return;
  if (filesInput.path) {
    deleteFileIfExists(filesInput.path);
    return;
  }
  if (Array.isArray(filesInput)) {
    for (const file of filesInput) {
      if (file?.path) deleteFileIfExists(file.path);
    }
    return;
  }
  if (typeof filesInput === 'object') {
    for (const list of Object.values(filesInput)) {
      if (Array.isArray(list)) {
        for (const file of list) {
          if (file?.path) deleteFileIfExists(file.path);
        }
      }
    }
  }
}

function matchesMagicBytes(buffer, ext) {
  if (!buffer || buffer.length < 4) return false;
  if (ext === '.pdf') {
    // %PDF
    return buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46;
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    // FF D8 FF
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === '.png') {
    // 89 50 4E 47 0D 0A 1A 0A
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  return false;
}

function validateFileSignature(file) {
  if (!file || !file.path) return false;
  const ext = path.extname(file.originalname || file.filename || '').toLowerCase();
  const fd = fs.openSync(file.path, 'r');
  try {
    const header = Buffer.alloc(8);
    const bytesRead = fs.readSync(fd, header, 0, 8, 0);
    return matchesMagicBytes(header.subarray(0, bytesRead), ext);
  } finally {
    fs.closeSync(fd);
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      ensureUploadDir();
      cb(null, APPLICANTS_UPLOAD_DIR);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const paramDocType = req.params?.docType ? String(req.params.docType).trim().toLowerCase() : '';
    const safeField = DOC_TYPES.includes(file.fieldname)
      ? file.fieldname
      : DOC_TYPES.includes(paramDocType)
        ? paramDocType
        : 'dokumen';
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
    cb(null, `${safeField}-${uniqueSuffix}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = String(file.mimetype || '').toLowerCase();

  if (!ALLOWED_DOCUMENT_EXTENSIONS.includes(ext) || !ALLOWED_DOCUMENT_MIME_TYPES.includes(mime)) {
    return cb(
      new AppError(
        `Format file pada '${file.fieldname}' tidak didukung. Gunakan format PDF, JPG, atau PNG.`,
        {
          statusCode: 422,
          errorCode: 'VALIDATION_ERROR',
          errors: {
            [file.fieldname]: 'Format file harus PDF, JPG, atau PNG.',
          },
        }
      )
    );
  }

  return cb(null, true);
}

const uploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_DOCUMENT_FILE_SIZE_BYTES,
    files: 3,
  },
});

const registrationUploadHandler = uploader.fields([
  { name: 'berkas_kk', maxCount: 1 },
  { name: 'berkas_ktp_orang_tua', maxCount: 1 },
  { name: 'berkas_akta_kelahiran', maxCount: 1 },
]);

function uploadRegistrationDocuments(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return next();
  }
  return registrationUploadHandler(req, res, (err) => {
    if (err) {
      cleanupUploadedFiles(req.files);
      return next(err);
    }
    return next();
  });
}

const singleDocumentUploadHandler = uploader.single('file');

function uploadSingleApplicantDocument(req, res, next) {
  return singleDocumentUploadHandler(req, res, (err) => {
    if (err) {
      cleanupUploadedFiles(req.file);
      return next(err);
    }
    return next();
  });
}

module.exports = {
  UPLOAD_ROOT_DIR,
  APPLICANTS_UPLOAD_DIR,
  sanitizeOriginalFileName,
  toRelativeStoragePath,
  resolveSafeUploadPath,
  deleteFileIfExists,
  cleanupUploadedFiles,
  validateFileSignature,
  uploadRegistrationDocuments,
  uploadSingleApplicantDocument,
};
