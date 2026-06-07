
# FinTech Digital Wallet & Payments System

A full-stack digital wallet application built with **React.js**, **Node.js/Express**, and **PostgreSQL**. Users can register, authenticate with 2FA email OTP, manage a digital wallet, add funds via a mock payment gateway, transfer money to other users, view transaction history, and monitor analytics with interactive charts.

![Stack](https://img.shields.io/badge/React-18-blue) ![Stack](https://img.shields.io/badge/Express-4-green) ![Stack](https://img.shields.io/badge/PostgreSQL-15-blue)

## Features

- **User Authentication** — Secure registration and login with bcrypt password hashing and JWT sessions
- **Two-Factor Authentication (2FA)** — Email OTP verification for login, deposits, and transfers
- **Digital Wallet** — Auto-created wallet with real-time balance updates
- **Add Funds** — Mock Payment Gateway integration (MockPay) with card simulation
- **Peer-to-Peer Transfers** — Send money to registered users by email
- **Transaction History** — Filter by date range and transaction type with pagination
- **Fraud Detection** — Alerts for failed login attempts, high-value transactions, and rapid activity
- **Analytics Dashboard** — Interactive charts (bar, line, pie) for spending trends and payment summaries
- **Modern UI** — Glassmorphism design, gradients, smooth animations, responsive mobile layout

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── config/         # Database configuration
│   │   ├── db/             # Schema and setup scripts
│   │   ├── middleware/     # Auth and validation
│   │   ├── routes/         # REST API endpoints
│   │   ├── services/       # Email, OTP, fraud detection
│   │   └── server.js       # Express entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # Auth and wallet state
│   │   ├── pages/          # Application pages
│   │   └── services/       # API client
│   └── package.json
└── README.md
```

## Prerequisites

- **Node.js** 18+ ([download](https://nodejs.org/))
- **PostgreSQL** 14+ ([download](https://www.postgresql.org/download/))
- npm (included with Node.js)

## Setup Instructions

### 1. Clone and navigate to the project

```bash
cd "FinTech Digital Wallet & Payments System"
```

### 2. Set up PostgreSQL

Create a database:

```sql
CREATE DATABASE fintech_wallet;
```

### 3. Configure the backend

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your PostgreSQL credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=fintech_wallet
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_super_secret_jwt_key_change_in_production
```

Install dependencies and initialize the database:

```bash
npm install
npm run db:setup
```

Start the backend server:

```bash
npm run dev
```

The API runs at **http://localhost:5000**

### 4. Set up the frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

The app runs at **http://localhost:5173**

## Usage Guide

### Register a new account

1. Open http://localhost:5173/register
2. Enter your full name, email, and password (min. 8 characters)
3. A wallet is automatically created upon registration

### Log in with 2FA

1. Go to http://localhost:5173/login
2. Enter your credentials
3. Check your email for the 6-digit OTP (in development, check the **backend terminal** for the Ethereal email preview URL)
4. Enter the OTP to complete login

### Add funds

1. Navigate to **Wallet** from the sidebar
2. Enter an amount and mock card last 4 digits
3. Verify with email OTP
4. Funds are added via the MockPay gateway simulation

### Transfer money

1. Register a second user account (use a different email)
2. Add funds to the sender's wallet
3. Go to **Transfer**, enter the recipient's email and amount
4. Verify with OTP to complete the transfer

### View analytics

Open **Analytics** to see monthly spending trends, income vs spending charts, transaction type breakdown, and payment summaries.

### Security alerts

Open **Security** to view fraud detection alerts triggered by unusual activity.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login (sends OTP) |
| POST | `/api/auth/verify-login` | Verify login OTP |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/wallet` | Get wallet balance |
| POST | `/api/wallet/deposit/request-otp` | Request deposit OTP |
| POST | `/api/wallet/deposit` | Add funds |
| POST | `/api/wallet/transfer/request-otp` | Request transfer OTP |
| POST | `/api/wallet/transfer` | Transfer money |
| GET | `/api/transactions` | List transactions (with filters) |
| GET | `/api/analytics/dashboard` | Analytics data |
| GET | `/api/fraud` | Fraud alerts |

## Email OTP (Development)

By default, the backend uses [Ethereal Email](https://ethereal.email/) for testing. When an OTP is sent, the backend console prints a preview URL like:

```
OTP Email preview URL: https://ethereal.email/message/...
```

Open that URL in your browser to view the OTP code.

For production, configure real SMTP credentials in `.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

## Fraud Detection Rules

| Alert Type | Trigger |
|------------|---------|
| Multiple failed logins | 5+ failed attempts in 15 minutes |
| High-value transaction | Amount ≥ $1,000 (configurable) |
| Rapid transactions | 5+ transactions in 5 minutes |

Configure thresholds in `.env`:

```env
MAX_FAILED_LOGINS=5
HIGH_VALUE_THRESHOLD=1000
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router, Axios, Recharts, Framer Motion |
| Backend | Node.js, Express.js, JWT, bcryptjs, express-validator |
| Database | PostgreSQL |
| Email | Nodemailer (Ethereal for dev) |

## License

MIT — free to use for educational and personal projects.
