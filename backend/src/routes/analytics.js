const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { getAlerts } = require('../services/fraudService');

const router = express.Router();

router.get('/dashboard', authenticate, async (req, res) => {
  try {
    const walletResult = await pool.query('SELECT id, balance FROM wallets WHERE user_id = $1', [
      req.user.id,
    ]);
    if (walletResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }
    const wallet = walletResult.rows[0];

    const statsResult = await pool.query(
      `SELECT
         COUNT(*) as total_transactions,
         COALESCE(SUM(CASE WHEN type IN ('deposit', 'transfer_in') THEN amount ELSE 0 END), 0) as total_incoming,
         COALESCE(SUM(CASE WHEN type IN ('transfer_out', 'withdrawal') THEN amount ELSE 0 END), 0) as total_outgoing,
         COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE 0 END), 0) as total_deposits,
         COALESCE(SUM(CASE WHEN type = 'transfer_out' THEN amount ELSE 0 END), 0) as total_transfers
       FROM transactions WHERE wallet_id = $1 AND status = 'completed'`,
      [wallet.id]
    );
    const stats = statsResult.rows[0];

    const monthlyResult = await pool.query(
      `SELECT
         TO_CHAR(created_at, 'YYYY-MM') as month,
         COALESCE(SUM(CASE WHEN type IN ('transfer_out', 'withdrawal') THEN amount ELSE 0 END), 0) as spending,
         COALESCE(SUM(CASE WHEN type IN ('deposit', 'transfer_in') THEN amount ELSE 0 END), 0) as income,
         COUNT(*) as transaction_count
       FROM transactions
       WHERE wallet_id = $1 AND status = 'completed'
         AND created_at >= NOW() - INTERVAL '12 months'
       GROUP BY TO_CHAR(created_at, 'YYYY-MM')
       ORDER BY month ASC`,
      [wallet.id]
    );

    const typeBreakdown = await pool.query(
      `SELECT type, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
       FROM transactions WHERE wallet_id = $1 AND status = 'completed'
       GROUP BY type`,
      [wallet.id]
    );

    const recentResult = await pool.query(
      `SELECT type, amount, description, created_at
       FROM transactions WHERE wallet_id = $1
       ORDER BY created_at DESC LIMIT 5`,
      [wallet.id]
    );

    const alerts = await getAlerts(req.user.id, 5);

    res.json({
      success: true,
      data: {
        balance: parseFloat(wallet.balance),
        summary: {
          totalTransactions: parseInt(stats.total_transactions, 10),
          totalIncoming: parseFloat(stats.total_incoming),
          totalOutgoing: parseFloat(stats.total_outgoing),
          totalDeposits: parseFloat(stats.total_deposits),
          totalTransfers: parseFloat(stats.total_transfers),
        },
        monthlyTrends: monthlyResult.rows.map((r) => ({
          month: r.month,
          spending: parseFloat(r.spending),
          income: parseFloat(r.income),
          transactionCount: parseInt(r.transaction_count, 10),
        })),
        typeBreakdown: typeBreakdown.rows.map((r) => ({
          type: r.type,
          count: parseInt(r.count, 10),
          total: parseFloat(r.total),
        })),
        recentTransactions: recentResult.rows.map((t) => ({
          type: t.type,
          amount: parseFloat(t.amount),
          description: t.description,
          createdAt: t.created_at,
        })),
        fraudAlerts: alerts,
      },
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch analytics' });
  }
});

module.exports = router;
