// src/utils/validators.js
const GENDERS = Object.freeze(['Laki-laki', 'Perempuan']);

const APPLICANT_STATUSES = Object.freeze([
  'Menunggu',
  'Diproses',
  'Perlu Perbaikan',
  'Diterima',
  'Ditolak',
]);

const DOC_TYPES = Object.freeze([
  'berkas_kk',
  'berkas_ktp_orang_tua',
  'berkas_akta_kelahiran',
]);

const DOC_LABELS = Object.freeze({
  berkas_kk: 'Berkas Kartu Keluarga (KK)',
  berkas_ktp_orang_tua: 'Berkas KTP Orang Tua',
  berkas_akta_kelahiran: 'Berkas Akta Kelahiran',
});

const ALLOWED_DOCUMENT_EXTENSIONS = Object.freeze(['.pdf', '.jpg', '.jpeg', '.png']);
const ALLOWED_DOCUMENT_MIME_TYPES = Object.freeze([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);
const MAX_DOCUMENT_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const DOC_VERIFICATION_STATUSES = Object.freeze([
  'Sedang Ditinjau',
  'Lengkap & Terverifikasi',
  'Perlu Perbaikan (Buram)',
]);

const NIK_REGEX = /^\d{16}$/;
const INDONESIAN_PHONE_REGEX = /^(\+62|62|0)8[1-9][0-9]{6,10}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidNik(value) {
  return typeof value === 'string' && NIK_REGEX.test(value.trim());
}

function isValidIndonesianPhone(value) {
  if (typeof value !== 'string') return false;
  const digits = value.trim().replace(/\D/g, '');
  return INDONESIAN_PHONE_REGEX.test(digits);
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value.trim())) return false;
  const parsed = new Date(`${value.trim()}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value.trim();
}

function isAllowedDocumentFileName(fileName) {
  if (typeof fileName !== 'string') return false;
  const clean = fileName.trim().toLowerCase();
  return ALLOWED_DOCUMENT_EXTENSIONS.some((ext) => clean.endsWith(ext));
}

function formatDateOnly(value) {
  if (!value) return null;
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function normalizePositiveInt(value, fallback, { min = 1, max = 100 } = {}) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

module.exports = {
  GENDERS,
  APPLICANT_STATUSES,
  DOC_TYPES,
  DOC_LABELS,
  ALLOWED_DOCUMENT_EXTENSIONS,
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_FILE_SIZE_BYTES,
  DOC_VERIFICATION_STATUSES,
  isValidNik,
  isValidIndonesianPhone,
  isValidIsoDate,
  isAllowedDocumentFileName,
  formatDateOnly,
  normalizePositiveInt,
};
