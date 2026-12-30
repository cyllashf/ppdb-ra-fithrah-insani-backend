// src/services/whatsappService.js
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { isValidIndonesianPhone } = require('../utils/validators');
const applicantRepository = require('../repositories/applicantRepository');
const whatsappLogRepository = require('../repositories/whatsappLogRepository');

const FONNTE_BASE_URL = 'https://api.fonnte.com';

function ensureFonnteConfigured() {
  if (!env.fonnteToken || !String(env.fonnteToken).trim()) {
    throw new AppError(
      'Integrasi WhatsApp Gateway (Fonnte) belum dikonfigurasi. Isi FONNTE_TOKEN pada file .env server.',
      {
        statusCode: 503,
        errorCode: 'WHATSAPP_NOT_CONFIGURED',
      }
    );
  }
  return String(env.fonnteToken).trim();
}

function normalizeTargetPhone(phone) {
  const digits = String(phone || '').trim().replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

function buildStatusMessageTemplate(applicant) {
  const status = applicant.applicant_status;
  const note = applicant.status_note ? `\nCatatan Panitia: ${applicant.status_note}` : '';
  return [
    "Assalamu'alaikum Wr. Wb.",
    `Informasi Status PPDB RA. Fithrah Insani`,
    `No. Pendaftaran: ${applicant.registration_no}`,
    `Nama Santri: ${applicant.student_name}`,
    `Program: ${applicant.program_name}`,
    `Status Terkini: ${status}${note}`,
    '',
    'Terima kasih atas kepercayaan Ayah/Bunda.',
  ].join('\n');
}

async function getDeviceStatus() {
  const token = ensureFonnteConfigured();

  let response;
  try {
    response = await fetch(`${FONNTE_BASE_URL}/device`, {
      method: 'POST',
      headers: {
        Authorization: token,
      },
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    throw new AppError('Tidak dapat terhubung ke layanan Fonnte saat ini.', {
      statusCode: 503,
      errorCode: 'WHATSAPP_GATEWAY_ERROR',
    });
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data || data.status === false) {
    throw new AppError(data?.reason || 'Gagal memeriksa status perangkat WhatsApp Fonnte.', {
      statusCode: 503,
      errorCode: 'WHATSAPP_GATEWAY_ERROR',
    });
  }

  const deviceStatus = data.device_status || data.status || 'unknown';
  return {
    connected: String(deviceStatus).toLowerCase() === 'connect',
    deviceStatus,
    device: data.device || null,
    name: data.name || null,
    package: data.package || null,
    quota: data.quota ?? null,
    expired: data.expired || null,
    messagesSent: Number(data.messages ?? 0),
  };
}

async function sendMessage({ target, message, applicantDbId = null, actorUserId = null }) {
  const token = ensureFonnteConfigured();
  const rawTarget = typeof target === 'string' ? target.trim() : '';
  const bodyText = typeof message === 'string' ? message.trim() : '';

  const errors = {};
  if (!rawTarget || !isValidIndonesianPhone(rawTarget)) {
    errors.target = 'Nomor WhatsApp tujuan tidak valid (contoh: 081234567890).';
  }
  if (!bodyText) {
    errors.message = 'Isi pesan WhatsApp wajib diisi.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validasi pengiriman pesan WhatsApp gagal.', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors,
    });
  }

  const normalizedPhone = normalizeTargetPhone(rawTarget);
  const logId = await whatsappLogRepository.createLog({
    applicantId: applicantDbId,
    targetPhone: rawTarget,
    messageBody: bodyText,
    sentByUserId: actorUserId,
  });

  try {
    const response = await fetch(`${FONNTE_BASE_URL}/send`, {
      method: 'POST',
      headers: {
        Authorization: token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        target: normalizedPhone,
        message: bodyText,
      }),
      signal: AbortSignal.timeout(10000),
    });

    const data = await response.json().catch(() => null);
    const isSent = response.ok && data && data.status !== false;
    const providerSummary = JSON.stringify({
      ok: response.ok,
      status: data?.status,
      detail: data?.detail || data?.reason || null,
    });

    await whatsappLogRepository.updateLogStatus(logId, {
      deliveryStatus: isSent ? 'sent' : 'failed',
      providerResponse: providerSummary,
    });

    if (!isSent) {
      throw new AppError(data?.reason || 'Gateway Fonnte menolak pengiriman pesan.', {
        statusCode: 503,
        errorCode: 'WHATSAPP_GATEWAY_ERROR',
      });
    }

    return {
      target: rawTarget,
      sent: true,
      logId,
      detail: data?.detail || 'Pesan diteruskan ke gateway Fonnte.',
    };
  } catch (err) {
    if (err && err.isOperational) {
      throw err;
    }

    await whatsappLogRepository.updateLogStatus(logId, {
      deliveryStatus: 'failed',
      providerResponse: JSON.stringify({ error: err?.message || 'Network error' }),
    });

    throw new AppError('Gagal menghubungi layanan WhatsApp Fonnte.', {
      statusCode: 503,
      errorCode: 'WHATSAPP_GATEWAY_ERROR',
    });
  }
}

async function notifyApplicant(identifier, customMessage = '', actorUserId = null) {
  ensureFonnteConfigured();

  const applicant = await applicantRepository.findByIdOrRegNo(identifier);
  if (!applicant) {
    throw new AppError('Data pendaftar tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  const trimmedCustom = typeof customMessage === 'string' ? customMessage.trim() : '';
  const finalMessage = trimmedCustom || buildStatusMessageTemplate(applicant);

  const sendResult = await sendMessage({
    target: applicant.parent_phone,
    message: finalMessage,
    applicantDbId: applicant.id,
    actorUserId,
  });

  return {
    applicantId: applicant.registration_no,
    target: applicant.parent_phone,
    sent: sendResult.sent,
    logId: sendResult.logId,
  };
}

module.exports = {
  getDeviceStatus,
  sendMessage,
  notifyApplicant,
};
