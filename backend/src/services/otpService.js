const pool = require('../config/db');
const { sendOTPEmail } = require('./emailService');

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function createOTP(userId, purpose) {
  const code = generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await pool.query(
    'UPDATE otp_codes SET used = TRUE WHERE user_id = $1 AND purpose = $2 AND used = FALSE',
    [userId, purpose]
  );

  await pool.query(
    'INSERT INTO otp_codes (user_id, code, purpose, expires_at) VALUES ($1, $2, $3, $4)',
    [userId, code, purpose, expiresAt]
  );

  return code;
}

async function sendOTP(userId, email, purpose) {
  const code = await createOTP(userId, purpose);
  const result = await sendOTPEmail(email, code, purpose);
  return result;
}

async function verifyOTP(userId, code, purpose) {
  const result = await pool.query(
    `SELECT id FROM otp_codes
     WHERE user_id = $1 AND code = $2 AND purpose = $3
       AND used = FALSE AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [userId, code, purpose]
  );

  if (result.rows.length === 0) {
    return false;
  }

  await pool.query('UPDATE otp_codes SET used = TRUE WHERE id = $1', [result.rows[0].id]);
  return true;
}

module.exports = { createOTP, sendOTP, verifyOTP };
