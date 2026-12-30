// src/repositories/announcementRepository.js
const { pool } = require('../config/database');

const BASE_SELECT = `
  SELECT
    id,
    published_date_text,
    published_at,
    category,
    title,
    summary,
    body_content,
    is_published,
    created_by_user_id,
    updated_by_user_id,
    created_at,
    updated_at
  FROM announcements
`;

async function listPublished({ category } = {}) {
  if (category) {
    const [rows] = await pool.execute(
      `${BASE_SELECT}
       WHERE is_published = 1 AND category = ?
       ORDER BY published_at DESC, id DESC`,
      [category]
    );
    return rows;
  }

  const [rows] = await pool.execute(
    `${BASE_SELECT}
     WHERE is_published = 1
     ORDER BY published_at DESC, id DESC`
  );
  return rows;
}

async function findById(id, { onlyPublished = false } = {}) {
  if (onlyPublished) {
    const [rows] = await pool.execute(
      `${BASE_SELECT}
       WHERE id = ? AND is_published = 1
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  }

  const [rows] = await pool.execute(
    `${BASE_SELECT}
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function create({
  publishedDateText,
  publishedAt,
  category,
  title,
  summary,
  bodyContent,
  isPublished,
  userId,
}) {
  const [result] = await pool.execute(
    `INSERT INTO announcements (
       published_date_text,
       published_at,
       category,
       title,
       summary,
       body_content,
       is_published,
       created_by_user_id,
       updated_by_user_id
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      publishedDateText,
      publishedAt,
      category,
      title,
      summary,
      bodyContent ?? null,
      isPublished ? 1 : 0,
      userId ?? null,
      userId ?? null,
    ]
  );

  return findById(result.insertId, { onlyPublished: false });
}

// Whitelist pemetaan kolom aman untuk mencegah injection nama kolom
const UPDATABLE_COLUMNS = Object.freeze({
  publishedDateText: 'published_date_text',
  publishedAt: 'published_at',
  category: 'category',
  title: 'title',
  summary: 'summary',
  bodyContent: 'body_content',
  isPublished: 'is_published',
});

async function updateById(id, fields, userId) {
  const assignments = [];
  const params = [];

  for (const [key, column] of Object.entries(UPDATABLE_COLUMNS)) {
    if (Object.prototype.hasOwnProperty.call(fields, key) && fields[key] !== undefined) {
      assignments.push(`${column} = ?`);
      if (key === 'isPublished') {
        params.push(fields[key] ? 1 : 0);
      } else {
        params.push(fields[key]);
      }
    }
  }

  if (assignments.length === 0) {
    return findById(id, { onlyPublished: false });
  }

  assignments.push('updated_by_user_id = ?');
  params.push(userId ?? null);
  params.push(id);

  await pool.execute(
    `UPDATE announcements SET ${assignments.join(', ')} WHERE id = ?`,
    params
  );

  return findById(id, { onlyPublished: false });
}

async function deleteById(id) {
  const [result] = await pool.execute(
    'DELETE FROM announcements WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}

module.exports = {
  listPublished,
  findById,
  create,
  updateById,
  deleteById,
};
