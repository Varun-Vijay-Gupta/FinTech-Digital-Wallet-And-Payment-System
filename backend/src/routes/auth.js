const express = require('express');
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const pool = require('../config/db');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { generateToken } = require('../utils/jwt');
const { sendOTP, verifyOTP } = require('../services/otpService');
const { recordLoginAttempt } = require('../services/fraudService');

const router = express.Router();

router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
  ],
  validate,
  async (req, res) => {
    const { email, password, fullName } = req.body;
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const existing = await client.query('SELECT id FROM users WHERE email = $1', [email]);
      if (existing.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({ success: false, message: 'Email already registered' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const userResult = await client.query(
        'INSERT INTO users (email, password_hash, full_name) VALUES ($1, $2, $3) RETURNING id, email, full_name',
        [email, passwordHash, fullName]
      );
      const user = userResult.rows[0];

      await client.query(
        'INSERT INTO wallets (user_id, balance) VALUES ($1, 0.00)',
        [user.id]
      );

      await client.query('COMMIT');

      res.status(201).json({
        success: true,
        message: 'Registration successful. Please log in.',
        data: { user: { id: user.id, email: user.email, fullName: user.full_name } },
      });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Registration error:', err);
      res.status(500).json({ success: false, message: 'Registration failed' });
    } finally {
      client.release();
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  validate,
  async (req, res) => {
    const { email, password } = req.body;
    const ipAddress = req.ip;

    try {
      const result = await pool.query(
        'SELECT id, email, full_name, password_hash FROM users WHERE email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        await recordLoginAttempt(email, ipAddress, false);
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }

      const user = result.rows[0];
      const isValid = await bcrypt.compare(password, user.password_hash);

      if (!isValid) {
        await recordLoginAttempt(email, ipAddress, false);
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }

      await recordLoginAttempt(email, ipAddress, true);
      await sendOTP(user.id, user.email, 'login');

      res.json({
        success: true,
        message: 'OTP sent to your email. Please verify to complete login.',
        data: { requiresOTP: true, userId: user.id, email: user.email },
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ success: false, message: 'Login failed' });
    }
  }
);

router.post(
  '/verify-login',
  [
    body('userId').isUUID(),
    body('otp').isLength({ min: 6, max: 6 }),
  ],
  validate,
  async (req, res) => {
    const { userId, otp } = req.body;

    try {
      const isValid = await verifyOTP(userId, otp, 'login');
      if (!isValid) {
        return res.status(401).json({ success: false, message: 'Invalid or expired OTP' });
      }

      const result = await pool.query(
        'SELECT id, email, full_name FROM users WHERE id = $1',
        [userId]
      );
      const user = result.rows[0];

      await pool.query('UPDATE users SET is_verified = TRUE WHERE id = $1', [userId]);

      const token = generateToken({ userId: user.id, email: user.email });

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          token,
          user: { id: user.id, email: user.email, fullName: user.full_name },
        },
      });
    } catch (err) {
      console.error('OTP verification error:', err);
      res.status(500).json({ success: false, message: 'Verification failed' });
    }
  }
);

router.get('/me', authenticate, async (req, res) => {
  res.json({
    success: true,
    data: {
      user: {
        id: req.user.id,
        email: req.user.email,
        fullName: req.user.full_name,
        isVerified: req.user.is_verified,
      },
    },
  });
});

module.exports = router;
