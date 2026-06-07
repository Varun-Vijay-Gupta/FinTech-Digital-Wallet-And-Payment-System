const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { type, startDate, endDate, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const walletResult = await pool.query('SELECT id FROM wallets WHERE user_id = $1', [
      req.user.id,
    ]);
    if (walletResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }
    const walletId = walletResult.rows[0].id;

    let query = `
      SELECT t.*, u.full_name as counterparty_name
      FROM transactions t
      LEFT JOIN users u ON u.id = t.counterparty_user_id
      WHERE t.wallet_id = $1
    `;
    const params = [walletId];
    let paramIndex = 2;

    if (type && type !== 'all') {
      query += ` AND t.type = $${paramIndex}`;
      params.push(type);
      paramIndex++;
    }

    if (startDate) {
      query += ` AND t.created_at >= $${paramIndex}`;
      params.push(startDate);
      paramIndex++;
    }

    if (endDate) {
      query += ` AND t.created_at <= $${paramIndex}::date + INTERVAL '1 day'`;
      params.push(endDate);
      paramIndex++;
    }

    const countQuery = query.replace(
      'SELECT t.*, u.full_name as counterparty_name',
      'SELECT COUNT(*) as total'
    );
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].total, 10);

    query += ` ORDER BY t.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(parseInt(limit, 10), offset);

    const result = await pool.query(query, params);

    res.json({
      success: true,
      data: {
        transactions: result.rows.map((t) => ({
          id: t.id,
          type: t.type,
          amount: parseFloat(t.amount),
          status: t.status,
          description: t.description,
          referenceId: t.reference_id,
          counterpartyEmail: t.counterparty_email,
          counterpartyName: t.counterparty_name,
          createdAt: t.created_at,
        })),
        pagination: {
          page: parseInt(page, 10),
          limit: parseInt(limit, 10),
          total,
          totalPages: Math.ceil(total / parseInt(limit, 10)),
        },
      },
    });
  } catch (err) {
    console.error('Get transactions error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch transactions' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const walletResult = await pool.query('SELECT id FROM wallets WHERE user_id = $1', [
      req.user.id,
    ]);
    const walletId = walletResult.rows[0]?.id;

    const result = await pool.query(
      `SELECT t.*, u.full_name as counterparty_name
       FROM transactions t
       LEFT JOIN users u ON u.id = t.counterparty_user_id
       WHERE t.id = $1 AND t.wallet_id = $2`,
      [req.params.id, walletId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    res.json({ success: true, data: { transaction: result.rows[0] } });
  } catch (err) {
    console.error('Get transaction error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch transaction' });
  }
});

module.exports = router;
