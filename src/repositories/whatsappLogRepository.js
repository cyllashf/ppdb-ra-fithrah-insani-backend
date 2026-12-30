// src/repositories/whatsappLogRepository.js
const { pool } = require('../config/database');

async function createLog({ applicantId = null, targetPhone, messageBody, sentByUserId = null }) {
  const [result] = await pool.execute(
    `INSERT INTO whatsapp_logs (
       applicant_id,
       target_phone,
       message_body,
       gateway_provider,
       delivery_status,
       sent_by_user_id
     ) VALUES (?, ?, ?, 'fonnte', 'pending', ?)`,
    [applicantId, targetPhone, messageBody, sentByUserId]
  );
  return result.insertId;
}

async function updateLogStatus(logId, { deliveryStatus, providerResponse = null }) {
  await pool.execute(
    `UPDATE whatsapp_logs
     SET
       delivery_status = ?,
       provider_response = ?
     WHERE id = ?`,
    [deliveryStatus, providerResponse, logId]
  );
}

module.exports = {
  createLog,
  updateLogStatus,
};
