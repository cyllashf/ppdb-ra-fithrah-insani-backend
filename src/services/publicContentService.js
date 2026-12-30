// src/services/publicContentService.js
const AppError = require('../utils/AppError');
const publicContentRepository = require('../repositories/publicContentRepository');

function mapInstitutionProfile(row) {
  if (!row) {
    throw new AppError('Profil lembaga belum tersedia di database.', {
      statusCode: 404,
      errorCode: 'NOT_FOUND',
    });
  }

  return {
    institution: {
      name: row.institution_name,
      fullName: row.full_name,
      ministry: row.ministry,
      npsn: row.npsn,
      accreditation: row.accreditation,
      year: row.academic_year,
      period: row.active_period,
      address: row.address,
      phone: row.phone,
      email: row.email,
      hours: row.service_hours,
      headmaster: row.headmaster,
    },
    hero: {
      title: row.hero_title,
      subtitle: row.hero_subtitle,
      description: row.hero_description,
      imageUrl: row.hero_image_url,
      ctaText: row.hero_cta_text,
      ctaLink: row.hero_cta_link,
      secondaryText: row.hero_secondary_text,
      secondaryLink: row.hero_secondary_link,
    },
  };
}

function mapInfoCard(row) {
  return {
    id: row.id,
    icon: row.icon_key,
    title: row.card_title,
    content: row.card_content,
    themeVariant: row.theme_variant,
    badgeLabel: row.badge_label,
  };
}

function mapStep(row) {
  return {
    id: row.id,
    step: row.step_number,
    label: row.step_label,
    desc: row.step_description,
  };
}

function mapProgram(row) {
  return {
    id: row.id,
    code: row.program_code,
    name: row.program_name,
    age: row.age_range,
    ratio: row.teacher_ratio,
    focus: row.curriculum_focus,
    quota: row.quota_label,
    quotaCapacity: Number(row.quota_capacity || 0),
  };
}

function mapSchedule(row) {
  return {
    id: row.id,
    stage: row.stage_title,
    date: row.date_label,
    status: row.status_label,
    sortOrder: row.sort_order,
  };
}

function mapRequirement(row) {
  return {
    id: row.id,
    text: row.requirement_text,
    isMandatory: Boolean(row.is_mandatory),
    sortOrder: row.sort_order,
  };
}

function mapSettingsObject(rows) {
  const settings = {};
  for (const row of rows) {
    settings[row.setting_key] = row.setting_value;
  }
  return settings;
}

async function getHomeData() {
  const [profileRow, infoCards, steps, programs, schedules, requirements] = await Promise.all([
    publicContentRepository.getInstitutionProfile(),
    publicContentRepository.getActiveInfoCards(),
    publicContentRepository.getActiveSteps(),
    publicContentRepository.getActivePrograms(),
    publicContentRepository.getActiveSchedules(),
    publicContentRepository.getActiveRequirements(),
  ]);

  const { institution, hero } = mapInstitutionProfile(profileRow);

  return {
    institution,
    hero,
    infoCards: infoCards.map(mapInfoCard),
    steps: steps.map(mapStep),
    classes: programs.map(mapProgram),
    schedules: schedules.map(mapSchedule),
    requirements: requirements.map(mapRequirement),
  };
}

async function getInstitutionInfo() {
  const [profileRow, settingRows] = await Promise.all([
    publicContentRepository.getInstitutionProfile(),
    publicContentRepository.getAllSettings(),
  ]);

  const { institution, hero } = mapInstitutionProfile(profileRow);
  return {
    institution,
    hero,
    settings: mapSettingsObject(settingRows),
  };
}

async function getPrograms() {
  const rows = await publicContentRepository.getActivePrograms();
  return rows.map(mapProgram);
}

async function getSchedules() {
  const rows = await publicContentRepository.getActiveSchedules();
  return rows.map(mapSchedule);
}

async function getRequirements() {
  const rows = await publicContentRepository.getActiveRequirements();
  return rows.map(mapRequirement);
}

module.exports = {
  getHomeData,
  getInstitutionInfo,
  getPrograms,
  getSchedules,
  getRequirements,
};
