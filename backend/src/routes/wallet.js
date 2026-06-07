const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { body } = require('express-validator');
const pool = require('../config/db');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { sendOTP, verifyOTP } = require('../services/otpService');
const { checkHighValueTransaction, checkRapidTransactions } = require('../services/fraudService');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, balance, currency, created_at, updated_at FROM wallets WHERE user_id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    const wallet = result.rows[0];
    res.json({
      success: true,
      data: {
        wallet: {
          id: wallet.id,
          balance: parseFloat(wallet.balance),
          currency: wallet.currency,
          createdAt: wallet.created_at,
          updatedAt: wallet.updated_at,
        },
      },
    });
  } catch (err) {
    console.error('Get wallet error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch wallet' });
  }
});

router.post(
  '/deposit/request-otp',
  authenticate,
  [body('amount').isFloat({ min: 1 }).withMessage('Amount must be at least $1')],
  validate,
  async (req, res) => {
    try {
      await sendOTP(req.user.id, req.user.email, 'deposit');
      res.json({ success: true, message: 'OTP sent for deposit verification' });
    } catch (err) {
      console.error('Deposit OTP error:', err);
      res.status(500).json({ success: false, message: 'Failed to send OTP' });
    }
  }
);

router.post(
  '/deposit',
  authenticate,
  [
    body('amount').isFloat({ min: 1 }).withMessage('Amount must be at least $1'),
    body('otp').isLength({ min: 6, max: 6 }),
    body('cardLast4').optional().isLength({ min: 4, max: 4 }),
  ],
  validate,
  async (req, res) => {
    const { amount, otp, cardLast4 = '4242' } = req.body;
    const client = await pool.connect();

    try {
      const isValid = await verifyOTP(req.user.id, otp, 'deposit');
      if (!isValid) {
        return res.status(401).json({ success: false, message: 'Invalid or expired OTP' });
      }

      await client.query('BEGIN');

      const walletResult = await client.query(
        'SELECT id, balance FROM wallets WHERE user_id = $1 FOR UPDATE',
        [req.user.id]
      );
      const wallet = walletResult.rows[0];
      const referenceId = `DEP-${uuidv4().slice(0, 8).toUpperCase()}`;

      const mockGatewayResponse = {
        status: 'success',
        transactionId: referenceId,
        cardLast4,
        processor: 'MockPay Gateway',
        timestamp: new Date().toISOString(),
      };

      const newBalance = parseFloat(wallet.balance) + parseFloat(amount);
      await client.query(
        'UPDATE wallets SET balance = $1, updated_at = NOW() WHERE id = $2',
        [newBalance, wallet.id]
      );

      const txResult = await client.query(
        `INSERT INTO transactions (wallet_id, type, amount, status, description, reference_id, metadata)
         VALUES ($1, 'deposit', $2, 'completed', $3, $4, $5) RETURNING *`,
        [
          wallet.id,
          amount,
          `Deposit via MockPay (****${cardLast4})`,
          referenceId,
          JSON.stringify(mockGatewayResponse),
        ]
      );

      await client.query('COMMIT');

      await checkHighValueTransaction(req.user.id, parseFloat(amount), 'deposit');
      await checkRapidTransactions(req.user.id, wallet.id);

      res.json({
        success: true,
        message: 'Funds added successfully',
        data: {
          transaction: txResult.rows[0],
          newBalance,
          gateway: mockGatewayResponse,
        },
      });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Deposit error:', err);
      res.status(500).json({ success: false, message: 'Deposit failed' });
    } finally {
      client.release();
    }
  }
);

router.post(
  '/transfer/request-otp',
  authenticate,
  [
    body('amount').isFloat({ min: 0.01 }),
    body('recipientEmail').isEmail().normalizeEmail(),
  ],
  validate,
  async (req, res) => {
    try {
      const { recipientEmail } = req.body;
      if (recipientEmail === req.user.email) {
        return res.status(400).json({ success: false, message: 'Cannot transfer to yourself' });
      }

      const recipient = await pool.query('SELECT id FROM users WHERE email = $1', [recipientEmail]);
      if (recipient.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Recipient not found' });
      }

      await sendOTP(req.user.id, req.user.email, 'transfer');
      res.json({ success: true, message: 'OTP sent for transfer verification' });
    } catch (err) {
      console.error('Transfer OTP error:', err);
      res.status(500).json({ success: false, message: 'Failed to send OTP' });
    }
  }
);

router.post(
  '/transfer',
  authenticate,
  [
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    body('recipientEmail').isEmail().normalizeEmail(),
    body('otp').isLength({ min: 6, max: 6 }),
    body('note').optional().trim(),
  ],
  validate,
  async (req, res) => {
    const { amount, recipientEmail, otp, note } = req.body;
    const client = await pool.connect();

    try {
      if (recipientEmail === req.user.email) {
        return res.status(400).json({ success: false, message: 'Cannot transfer to yourself' });
      }

      const isValid = await verifyOTP(req.user.id, otp, 'transfer');
      if (!isValid) {
        return res.status(401).json({ success: false, message: 'Invalid or expired OTP' });
      }

      await client.query('BEGIN');

      const senderWallet = await client.query(
        'SELECT id, balance FROM wallets WHERE user_id = $1 FOR UPDATE',
        [req.user.id]
      );
      if (senderWallet.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, message: 'Wallet not found' });
      }

      const sender = senderWallet.rows[0];
      if (parseFloat(sender.balance) < parseFloat(amount)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, message: 'Insufficient balance' });
      }

      const recipientResult = await client.query(
        'SELECT u.id, u.email, w.id as wallet_id FROM users u JOIN wallets w ON w.user_id = u.id WHERE u.email = $1 FOR UPDATE',
        [recipientEmail]
      );
      if (recipientResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, message: 'Recipient not found' });
      }

      const recipient = recipientResult.rows[0];
      const referenceId = `TXN-${uuidv4().slice(0, 8).toUpperCase()}`;

      const senderNewBalance = parseFloat(sender.balance) - parseFloat(amount);
      const recipientResult2 = await client.query(
        'SELECT balance FROM wallets WHERE id = $1',
        [recipient.wallet_id]
      );
      const recipientNewBalance = parseFloat(recipientResult2.rows[0].balance) + parseFloat(amount);

      await client.query('UPDATE wallets SET balance = $1, updated_at = NOW() WHERE id = $2', [
        senderNewBalance,
        sender.id,
      ]);
      await client.query('UPDATE wallets SET balance = $1, updated_at = NOW() WHERE id = $2', [
        recipientNewBalance,
        recipient.wallet_id,
      ]);

      const outTx = await client.query(
        `INSERT INTO transactions (wallet_id, type, amount, status, description, reference_id, counterparty_user_id, counterparty_email)
         VALUES ($1, 'transfer_out', $2, 'completed', $3, $4, $5, $6) RETURNING *`,
        [
          sender.id,
          amount,
          note || `Transfer to ${recipientEmail}`,
          referenceId,
          recipient.id,
          recipientEmail,
        ]
      );

      await client.query(
        `INSERT INTO transactions (wallet_id, type, amount, status, description, reference_id, counterparty_user_id, counterparty_email)
         VALUES ($1, 'transfer_in', $2, 'completed', $3, $4, $5, $6)`,
        [
          recipient.wallet_id,
          amount,
          note || `Transfer from ${req.user.email}`,
          referenceId,
          req.user.id,
          req.user.email,
        ]
      );

      await client.query('COMMIT');

      await checkHighValueTransaction(req.user.id, parseFloat(amount), 'transfer');
      await checkRapidTransactions(req.user.id, sender.id);

      res.json({
        success: true,
        message: 'Transfer completed successfully',
        data: {
          transaction: outTx.rows[0],
          newBalance: senderNewBalance,
          referenceId,
        },
      });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Transfer error:', err);
      res.status(500).json({ success: false, message: 'Transfer failed' });
    } finally {
      client.release();
    }
  }
);

module.exports = router;
