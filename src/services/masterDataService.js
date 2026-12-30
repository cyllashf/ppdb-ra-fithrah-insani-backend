// src/services/masterDataService.js
const AppError = require('../utils/AppError');
const masterDataRepository = require('../repositories/masterDataRepository');

function parsePositiveId(rawId, label) {
  const parsed = Number.parseInt(rawId, 10);
  if (Number.isNaN(parsed) || parsed <= 0 || String(parsed) !== String(rawId).trim()) {
    throw new AppError(`ID ${label} tidak valid.`, {
      statusCode: 400,
      errorCode: 'BAD_REQUEST',
    });
  }
  return parsed;
}

function mapInstitutionResponse(row) {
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

function mapProgramResponse(row) {
  return {
    id: row.id,
    code: row.program_code,
    name: row.program_name,
    age: row.age_range,
    ratio: row.teacher_ratio,
    focus: row.curriculum_focus,
    quota: row.quota_label,
    quotaCapacity: Number(row.quota_capacity || 0),
    sortOrder: row.sort_order,
    isActive: Boolean(row.is_active),
  };
}

function mapScheduleResponse(row) {
  return {
    id: row.id,
    stage: row.stage_title,
    date: row.date_label,
    status: row.status_label,
    sortOrder: row.sort_order,
    isActive: Boolean(row.is_active),
  };
}

const STRING_INSTITUTION_FIELDS = [
  'name', 'fullName', 'ministry', 'npsn', 'accreditation', 'year', 'period',
  'address', 'phone', 'email', 'hours', 'headmaster', 'heroTitle', 'heroSubtitle',
  'heroDescription', 'heroImageUrl', 'heroCtaText', 'heroCtaLink', 'heroSecondaryText',
  'heroSecondaryLink',
];

async function updateInstitution(payload = {}, userId) {
  const fields = {};
  const errors = {};

  for (const key of STRING_INSTITUTION_FIELDS) {
    if (payload[key] !== undefined) {
      const value = typeof payload[key] === 'string' ? payload[key].trim() : '';
      if (!value) {
        errors[key] = `Field '${key}' tidak boleh kosong.`;
      } else {
        fields[key] = value;
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validasi pembaruan profil lembaga gagal.', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors,
    });
  }

  const updated = await masterDataRepository.updateInstitutionProfile(fields, userId);
  if (!updated) {
    throw new AppError('Profil lembaga tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'NOT_FOUND',
    });
  }

  return mapInstitutionResponse(updated);
}

async function updateProgram(rawId, payload = {}) {
  const id = parsePositiveId(rawId, 'program kelas');
  const existing = await masterDataRepository.findProgramById(id);
  if (!existing) {
    throw new AppError('Program kelas tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'NOT_FOUND',
    });
  }

  const fields = {};
  const errors = {};

  if (payload.quotaCapacity !== undefined) {
    const capacity = Number(payload.quotaCapacity);
    if (!Number.isInteger(capacity) || capacity < 1) {
      errors.quotaCapacity = 'Kapasitas kuota harus berupa bilangan bulat minimal 1.';
    } else {
      fields.quotaCapacity = capacity;
      if (payload.quota === undefined) {
        fields.quota = `${capacity} Santri`;
      }
    }
  }

  for (const key of ['name', 'age', 'ratio', 'focus', 'quota']) {
    if (payload[key] !== undefined) {
      const val = typeof payload[key] === 'string' ? payload[key].trim() : '';
      if (!val) errors[key] = `Field '${key}' tidak boleh kosong.`;
      else fields[key] = val;
    }
  }

  if (payload.sortOrder !== undefined) {
    const order = Number(payload.sortOrder);
    if (!Number.isInteger(order) || order < 1) {
      errors.sortOrder = 'Urutan harus bilangan bulat minimal 1.';
    } else {
      fields.sortOrder = order;
    }
  }

  if (payload.isActive !== undefined) {
    fields.isActive = Boolean(payload.isActive);
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validasi pembaruan program kelas gagal.', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors,
    });
  }

  const updated = await masterDataRepository.updateProgramById(id, fields);
  return mapProgramResponse(updated);
}

async function updateSchedule(rawId, payload = {}) {
  const id = parsePositiveId(rawId, 'jadwal PPDB');
  const existing = await masterDataRepository.findScheduleById(id);
  if (!existing) {
    throw new AppError('Tahapan jadwal PPDB tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'NOT_FOUND',
    });
  }

  const fields = {};
  const errors = {};

  for (const key of ['stage', 'date', 'status']) {
    if (payload[key] !== undefined) {
      const val = typeof payload[key] === 'string' ? payload[key].trim() : '';
      if (!val) errors[key] = `Field '${key}' tidak boleh kosong.`;
      else fields[key] = val;
    }
  }

  if (payload.sortOrder !== undefined) {
    const order = Number(payload.sortOrder);
    if (!Number.isInteger(order) || order < 1) {
      errors.sortOrder = 'Urutan harus bilangan bulat minimal 1.';
    } else {
      fields.sortOrder = order;
    }
  }

  if (payload.isActive !== undefined) {
    fields.isActive = Boolean(payload.isActive);
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validasi pembaruan jadwal PPDB gagal.', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors,
    });
  }

  const updated = await masterDataRepository.updateScheduleById(id, fields);
  return mapScheduleResponse(updated);
}

async function updateSetting(rawKey, payload = {}, userId) {
  const settingKey = typeof rawKey === 'string' ? rawKey.trim() : '';
  if (!settingKey) {
    throw new AppError('Kunci pengaturan wajib diisi.', {
      statusCode: 400,
      errorCode: 'BAD_REQUEST',
    });
  }

  const existing = await masterDataRepository.findSettingByKey(settingKey);
  if (!existing) {
    throw new AppError(`Pengaturan '${settingKey}' tidak ditemukan.`, {
      statusCode: 404,
      errorCode: 'NOT_FOUND',
    });
  }

  if (payload.value === undefined) {
    throw new AppError("Field 'value' wajib dikirim.", {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors: { value: "Nilai pengaturan ('value') wajib diisi." },
    });
  }

  let serializedValue;
  if (existing.value_type === 'boolean') {
    const normalized = String(payload.value).toLowerCase();
    if (payload.value === true || normalized === 'true' || normalized === '1') {
      serializedValue = 'true';
    } else if (payload.value === false || normalized === 'false' || normalized === '0') {
      serializedValue = 'false';
    } else {
      throw new AppError(`Nilai pengaturan '${settingKey}' harus berupa boolean (true/false).`, {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
        errors: { value: 'Gunakan nilai true atau false.' },
      });
    }
  } else if (existing.value_type === 'number') {
    const num = Number(payload.value);
    if (!Number.isFinite(num)) {
      throw new AppError(`Nilai pengaturan '${settingKey}' harus berupa angka valid.`, {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
        errors: { value: 'Gunakan angka yang valid.' },
      });
    }
    serializedValue = String(num);
  } else if (existing.value_type === 'json') {
    serializedValue = typeof payload.value === 'string' ? payload.value : JSON.stringify(payload.value);
  } else {
    serializedValue = String(payload.value).trim();
  }

  const updated = await masterDataRepository.updateSettingValue(settingKey, serializedValue, userId);
  return {
    key: updated.setting_key,
    value: updated.setting_value,
    valueType: updated.value_type,
  };
}

module.exports = {
  updateInstitution,
  updateProgram,
  updateSchedule,
  updateSetting,
};
