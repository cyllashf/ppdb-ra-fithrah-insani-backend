// src/services/announcementService.js
const AppError = require('../utils/AppError');
const announcementRepository = require('../repositories/announcementRepository');

const VALID_CATEGORIES = ['Jadwal', 'Informasi', 'PPDB'];
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function formatDateOnly(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    return value.slice(0, 10);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function formatAnnouncement(row) {
  return {
    id: row.id,
    date: row.published_date_text,
    publishedAt: formatDateOnly(row.published_at),
    category: row.category,
    title: row.title,
    summary: row.summary,
    bodyContent: row.body_content ?? '',
    isPublished: Boolean(row.is_published),
  };
}

function parseAnnouncementId(rawId) {
  const parsed = Number.parseInt(rawId, 10);
  if (Number.isNaN(parsed) || parsed <= 0 || String(parsed) !== String(rawId).trim()) {
    throw new AppError('ID pengumuman tidak valid.', {
      statusCode: 400,
      errorCode: 'BAD_REQUEST',
    });
  }
  return parsed;
}

async function listPublishedAnnouncements(categoryParam) {
  const rawCategory = typeof categoryParam === 'string' ? categoryParam.trim() : '';
  let categoryFilter = undefined;

  if (rawCategory && rawCategory !== 'Semua') {
    if (!VALID_CATEGORIES.includes(rawCategory)) {
      throw new AppError(`Kategori pengumuman harus salah satu dari: ${VALID_CATEGORIES.join(', ')}.`, {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
        errors: {
          category: `Kategori '${rawCategory}' tidak valid.`,
        },
      });
    }
    categoryFilter = rawCategory;
  }

  const rows = await announcementRepository.listPublished({ category: categoryFilter });
  return rows.map(formatAnnouncement);
}

async function getPublishedAnnouncementById(rawId) {
  const id = parseAnnouncementId(rawId);
  const row = await announcementRepository.findById(id, { onlyPublished: true });
  if (!row) {
    throw new AppError('Pengumuman tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'ANNOUNCEMENT_NOT_FOUND',
    });
  }
  return formatAnnouncement(row);
}

async function createAnnouncement(payload = {}, userId) {
  const title = typeof payload.title === 'string' ? payload.title.trim() : '';
  const summary = typeof payload.summary === 'string' ? payload.summary.trim() : '';
  const bodyContent = typeof payload.bodyContent === 'string' ? payload.bodyContent.trim() : '';
  const category = typeof payload.category === 'string' ? payload.category.trim() : 'Informasi';
  const publishedDateText =
    typeof payload.publishedDateText === 'string' && payload.publishedDateText.trim()
      ? payload.publishedDateText.trim()
      : new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  const publishedAt =
    typeof payload.publishedAt === 'string' && payload.publishedAt.trim()
      ? payload.publishedAt.trim()
      : new Date().toISOString().slice(0, 10);
  const isPublished = payload.isPublished === undefined ? true : Boolean(payload.isPublished);

  const errors = {};
  if (!title) errors.title = 'Judul pengumuman wajib diisi.';
  if (!summary) errors.summary = 'Ringkasan pengumuman wajib diisi.';
  if (!VALID_CATEGORIES.includes(category)) {
    errors.category = `Kategori harus salah satu dari: ${VALID_CATEGORIES.join(', ')}.`;
  }
  if (!DATE_REGEX.test(publishedAt)) {
    errors.publishedAt = 'Format tanggal terbit harus YYYY-MM-DD.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validasi data pengumuman gagal.', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors,
    });
  }

  const created = await announcementRepository.create({
    publishedDateText,
    publishedAt,
    category,
    title,
    summary,
    bodyContent: bodyContent || null,
    isPublished,
    userId,
  });

  return formatAnnouncement(created);
}

async function updateAnnouncement(rawId, payload = {}, userId) {
  const id = parseAnnouncementId(rawId);
  const existing = await announcementRepository.findById(id, { onlyPublished: false });
  if (!existing) {
    throw new AppError('Pengumuman tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'ANNOUNCEMENT_NOT_FOUND',
    });
  }

  const updates = {};
  const errors = {};

  if (payload.title !== undefined) {
    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    if (!title) errors.title = 'Judul pengumuman tidak boleh kosong.';
    else updates.title = title;
  }

  if (payload.summary !== undefined) {
    const summary = typeof payload.summary === 'string' ? payload.summary.trim() : '';
    if (!summary) errors.summary = 'Ringkasan pengumuman tidak boleh kosong.';
    else updates.summary = summary;
  }

  if (payload.bodyContent !== undefined) {
    updates.bodyContent = typeof payload.bodyContent === 'string' ? payload.bodyContent.trim() || null : null;
  }

  if (payload.category !== undefined) {
    const category = typeof payload.category === 'string' ? payload.category.trim() : '';
    if (!VALID_CATEGORIES.includes(category)) {
      errors.category = `Kategori harus salah satu dari: ${VALID_CATEGORIES.join(', ')}.`;
    } else {
      updates.category = category;
    }
  }

  if (payload.publishedDateText !== undefined) {
    const text = typeof payload.publishedDateText === 'string' ? payload.publishedDateText.trim() : '';
    if (!text) errors.publishedDateText = 'Label tanggal terbit tidak boleh kosong.';
    else updates.publishedDateText = text;
  }

  if (payload.publishedAt !== undefined) {
    const dateVal = typeof payload.publishedAt === 'string' ? payload.publishedAt.trim() : '';
    if (!DATE_REGEX.test(dateVal)) errors.publishedAt = 'Format tanggal terbit harus YYYY-MM-DD.';
    else updates.publishedAt = dateVal;
  }

  if (payload.isPublished !== undefined) {
    updates.isPublished = Boolean(payload.isPublished);
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validasi pembaruan pengumuman gagal.', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors,
    });
  }

  const updated = await announcementRepository.updateById(id, updates, userId);
  return formatAnnouncement(updated);
}

async function deleteAnnouncement(rawId) {
  const id = parseAnnouncementId(rawId);
  const deleted = await announcementRepository.deleteById(id);
  if (!deleted) {
    throw new AppError('Pengumuman tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'ANNOUNCEMENT_NOT_FOUND',
    });
  }
  return { id, deleted: true };
}

module.exports = {
  listPublishedAnnouncements,
  getPublishedAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
