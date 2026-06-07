const pool = require('../config/db');

const MAX_FAILED_LOGINS = parseInt(process.env.MAX_FAILED_LOGINS || '5', 10);
const HIGH_VALUE_THRESHOLD = parseFloat(process.env.HIGH_VALUE_THRESHOLD || '1000');

async function createAlert(userId, alertType, description, severity = 'medium', metadata = {}) {
  const result = await pool.query(
    `INSERT INTO fraud_alerts (user_id, alert_type, severity, description, metadata)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [userId, alertType, severity, description, JSON.stringify(metadata)]
  );
  return result.rows[0];
}

async function recordLoginAttempt(email, ipAddress, success) {
  await pool.query(
    'INSERT INTO login_attempts (email, ip_address, success) VALUES ($1, $2, $3)',
    [email, ipAddress, success]
  );

  if (!success) {
    const result = await pool.query(
      `SELECT COUNT(*) as count FROM login_attempts
       WHERE email = $1 AND success = FALSE AND created_at > NOW() - INTERVAL '15 minutes'`,
      [email]
    );
    const failedCount = parseInt(result.rows[0].count, 10);

    if (failedCount >= MAX_FAILED_LOGINS) {
      const userResult = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
      const userId = userResult.rows[0]?.id || null;
      await createAlert(
        userId,
        'multiple_failed_logins',
        `${failedCount} failed login attempts for ${email} in the last 15 minutes`,
        'high',
        { email, failedCount, ipAddress }
      );
    }
  }
}

async function checkHighValueTransaction(userId, amount, transactionType) {
  if (amount >= HIGH_VALUE_THRESHOLD) {
    await createAlert(
      userId,
      'high_value_transaction',
      `High-value ${transactionType} of $${amount.toFixed(2)} detected`,
      amount >= HIGH_VALUE_THRESHOLD * 5 ? 'critical' : 'medium',
      { amount, transactionType }
    );
  }
}

async function checkRapidTransactions(userId, walletId) {
  const result = await pool.query(
    `SELECT COUNT(*) as count FROM transactions
     WHERE wallet_id = $1 AND created_at > NOW() - INTERVAL '5 minutes'`,
    [walletId]
  );
  const count = parseInt(result.rows[0].count, 10);

  if (count >= 5) {
    await createAlert(
      userId,
      'rapid_transactions',
      `${count} transactions in the last 5 minutes`,
      'medium',
      { transactionCount: count }
    );
  }
}

async function getAlerts(userId, limit = 20) {
  const result = await pool.query(
    `SELECT * FROM fraud_alerts WHERE user_id = $1
     ORDER BY created_at DESC LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

module.exports = {
  createAlert,
  recordLoginAttempt,
  checkHighValueTransaction,
  checkRapidTransactions,
  getAlerts,
};
