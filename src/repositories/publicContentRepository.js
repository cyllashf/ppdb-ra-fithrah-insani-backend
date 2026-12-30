// src/repositories/publicContentRepository.js
const { pool } = require('../config/database');

async function getInstitutionProfile() {
  const [rows] = await pool.execute(
    `SELECT
       id,
       institution_name,
       full_name,
       ministry,
       npsn,
       accreditation,
       academic_year,
       active_period,
       address,
       phone,
       email,
       service_hours,
       headmaster,
       hero_title,
       hero_subtitle,
       hero_description,
       hero_image_url,
       hero_cta_text,
       hero_cta_link,
       hero_secondary_text,
       hero_secondary_link,
       updated_at
     FROM institution_profiles
     WHERE id = 1
     LIMIT 1`
  );
  return rows[0] || null;
}

async function getAllSettings() {
  const [rows] = await pool.execute(
    `SELECT
       setting_key,
       setting_value,
       value_type,
       description
     FROM ppdb_settings
     ORDER BY setting_key ASC`
  );
  return rows;
}

async function getActiveInfoCards() {
  const [rows] = await pool.execute(
    `SELECT
       id,
       icon_key,
       card_title,
       card_content,
       theme_variant,
       badge_label,
       sort_order
     FROM info_cards
     WHERE is_active = 1
     ORDER BY sort_order ASC, id ASC`
  );
  return rows;
}

async function getActiveSteps() {
  const [rows] = await pool.execute(
    `SELECT
       id,
       step_number,
       step_label,
       step_description,
       sort_order
     FROM registration_steps
     WHERE is_active = 1
     ORDER BY sort_order ASC, step_number ASC`
  );
  return rows;
}

async function getActivePrograms() {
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
       sort_order
     FROM program_classes
     WHERE is_active = 1
     ORDER BY sort_order ASC, id ASC`
  );
  return rows;
}

async function getActiveSchedules() {
  const [rows] = await pool.execute(
    `SELECT
       id,
       stage_title,
       date_label,
       status_label,
       sort_order
     FROM ppdb_schedules
     WHERE is_active = 1
     ORDER BY sort_order ASC, id ASC`
  );
  return rows;
}

async function getActiveRequirements() {
  const [rows] = await pool.execute(
    `SELECT
       id,
       requirement_text,
       is_mandatory,
       sort_order
     FROM ppdb_requirements
     WHERE is_active = 1
     ORDER BY sort_order ASC, id ASC`
  );
  return rows;
}

module.exports = {
  getInstitutionProfile,
  getAllSettings,
  getActiveInfoCards,
  getActiveSteps,
  getActivePrograms,
  getActiveSchedules,
  getActiveRequirements,
};
