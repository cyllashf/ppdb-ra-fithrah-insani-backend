// src/repositories/masterDataRepository.js
const { pool } = require('../config/database');
const publicContentRepository = require('./publicContentRepository');

const INSTITUTION_UPDATABLE_COLUMNS = Object.freeze({
  name: 'institution_name',
  fullName: 'full_name',
  ministry: 'ministry',
  npsn: 'npsn',
  accreditation: 'accreditation',
  year: 'academic_year',
  period: 'active_period',
  address: 'address',
  phone: 'phone',
  email: 'email',
  hours: 'service_hours',
  headmaster: 'headmaster',
  heroTitle: 'hero_title',
  heroSubtitle: 'hero_subtitle',
  heroDescription: 'hero_description',
  heroImageUrl: 'hero_image_url',
  heroCtaText: 'hero_cta_text',
  heroCtaLink: 'hero_cta_link',
  heroSecondaryText: 'hero_secondary_text',
  heroSecondaryLink: 'hero_secondary_link',
});

async function updateInstitutionProfile(fields, userId) {
  const assignments = [];
  const params = [];

  for (const [key, column] of Object.entries(INSTITUTION_UPDATABLE_COLUMNS)) {
    if (Object.prototype.hasOwnProperty.call(fields, key) && fields[key] !== undefined) {
      assignments.push(`${column} = ?`);
      params.push(fields[key]);
    }
  }

  if (assignments.length > 0) {
    assignments.push('updated_by_user_id = ?');
    params.push(userId ?? null);
    await pool.execute(
      `UPDATE institution_profiles SET ${assignments.join(', ')} WHERE id = 1`,
      params
    );
  }

  return publicContentRepository.getInstitutionProfile();
}

async function findProgramById(id) {
  const [rows] = await pool.execute(
    `SELECT
       id,
       program_code,
       program_name,
       age_range,
       teacher_ratio,
       curriculum_focus,
       quota_label,
       quota_capacity,
       sort_order,
       is_active
     FROM program_classes
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

const PROGRAM_UPDATABLE_COLUMNS = Object.freeze({
  name: 'program_name',
  age: 'age_range',
  ratio: 'teacher_ratio',
  focus: 'curriculum_focus',
  quota: 'quota_label',
  quotaCapacity: 'quota_capacity',
  sortOrder: 'sort_order',
  isActive: 'is_active',
});

async function updateProgramById(id, fields) {
  const assignments = [];
  const params = [];

  for (const [key, column] of Object.entries(PROGRAM_UPDATABLE_COLUMNS)) {
    if (Object.prototype.hasOwnProperty.call(fields, key) && fields[key] !== undefined) {
      assignments.push(`${column} = ?`);
      params.push(key === 'isActive' ? (fields[key] ? 1 : 0) : fields[key]);
    }
  }

  if (assignments.length > 0) {
    params.push(id);
    await pool.execute(
      `UPDATE program_classes SET ${assignments.join(', ')} WHERE id = ?`,
      params
    );
  }

  return findProgramById(id);
}

async function findScheduleById(id) {
  const [rows] = await pool.execute(
    `SELECT
       id,
       stage_title,
       date_label,
       status_label,
       sort_order,
       is_active
     FROM ppdb_schedules
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

const SCHEDULE_UPDATABLE_COLUMNS = Object.freeze({
  stage: 'stage_title',
  date: 'date_label',
  status: 'status_label',
  sortOrder: 'sort_order',
  isActive: 'is_active',
});

async function updateScheduleById(id, fields) {
  const assignments = [];
  const params = [];

  for (const [key, column] of Object.entries(SCHEDULE_UPDATABLE_COLUMNS)) {
    if (Object.prototype.hasOwnProperty.call(fields, key) && fields[key] !== undefined) {
      assignments.push(`${column} = ?`);
      params.push(key === 'isActive' ? (fields[key] ? 1 : 0) : fields[key]);
    }
  }

  if (assignments.length > 0) {
    params.push(id);
    await pool.execute(
      `UPDATE ppdb_schedules SET ${assignments.join(', ')} WHERE id = ?`,
      params
    );
  }

  return findScheduleById(id);
}

async function findSettingByKey(settingKey) {
  const [rows] = await pool.execute(
    `SELECT
       id,
       setting_key,
       setting_value,
       value_type,
       description
     FROM ppdb_settings
     WHERE setting_key = ?
     LIMIT 1`,
    [settingKey]
  );
  return rows[0] || null;
}

async function updateSettingValue(settingKey, settingValue, userId) {
  await pool.execute(
    `UPDATE ppdb_settings
     SET setting_value = ?, updated_by_user_id = ?
     WHERE setting_key = ?`,
    [settingValue, userId ?? null, settingKey]
  );
  return findSettingByKey(settingKey);
}

module.exports = {
  updateInstitutionProfile,
  findProgramById,
  updateProgramById,
  findScheduleById,
  updateScheduleById,
  findSettingByKey,
  updateSettingValue,
};
