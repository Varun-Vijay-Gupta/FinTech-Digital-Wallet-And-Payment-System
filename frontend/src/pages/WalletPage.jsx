import { useEffect, useState } from 'react';
import { CreditCard, Plus, Shield } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import LoadingSpinner from '../components/LoadingSpinner';
import OTPInput from '../components/OTPInput';
import { useWallet } from '../context/WalletContext';
import api from '../services/api';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export default function WalletPage() {
  const { wallet, fetchWallet, refreshBalance } = useWallet();
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState('form');
  const [amount, setAmount] = useState('');
  const [cardLast4, setCardLast4] = useState('4242');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchWallet().finally(() => setLoading(false));
    const interval = setInterval(refreshBalance, 5000);
    return () => clearInterval(interval);
  }, [fetchWallet, refreshBalance]);

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    setError('');
    if (!amount || parseFloat(amount) < 1) {
      setError('Minimum deposit is $1.00');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/wallet/deposit/request-otp', { amount: parseFloat(amount) });
      setStep('otp');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeposit = async (e) => {
    e.preventDefault();
    setError('');
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/wallet/deposit', {
        amount: parseFloat(amount),
        otp,
        cardLast4,
      });
      setSuccess(`Successfully added ${formatCurrency(parseFloat(amount))}! New balance: ${formatCurrency(data.data.newBalance)}`);
      await refreshBalance();
      setStep('form');
      setAmount('');
      setOtp('');
    } catch (err) {
      setError(err.response?.data?.message || 'Deposit failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-container fade-in">
      <h1 className="page-title">My Wallet</h1>
      <p className="page-subtitle">Manage your balance and add funds securely</p>

      <div className="grid grid-2">
        <GlassCard className="wallet-balance-card">
          <div className="wallet-card-inner">
            <div className="wallet-card-top">
              <CreditCard size={28} />
              <span>FinTech Wallet</span>
            </div>
            <p className="wallet-label">Available Balance</p>
            <p className="wallet-balance">{formatCurrency(wallet?.balance ?? 0)}</p>
            <div className="wallet-card-bottom">
              <span>{wallet?.currency || 'USD'}</span>
              <span className="live-indicator">● Live</span>
            </div>
          </div>
        </GlassCard>

        <GlassCard style={{ padding: 32 }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Plus size={22} /> Add Funds
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 24 }}>
            Deposit via MockPay Gateway (simulated payment processing)
          </p>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          {step === 'form' ? (
            <form onSubmit={handleRequestOTP}>
              <div className="form-group">
                <label className="form-label">Amount (USD)</label>
                <input
                  type="number"
                  className="form-input"
                  placeholder="100.00"
                  min="1"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Card Last 4 Digits (Mock)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="4242"
                  maxLength={4}
                  value={cardLast4}
                  onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, ''))}
                />
              </div>
              <div className="alert alert-info" style={{ fontSize: '0.85rem' }}>
                <Shield size={14} style={{ display: 'inline', marginRight: 6 }} />
                OTP verification required for deposits (2FA security)
              </div>
              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 16 }} disabled={submitting}>
                {submitting ? 'Sending OTP...' : 'Continue to Verification'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleDeposit}>
              <div className="alert alert-info">
                OTP sent to your email. Depositing {formatCurrency(parseFloat(amount))} via MockPay.
              </div>
              <div className="form-group" style={{ marginTop: 24 }}>
                <label className="form-label" style={{ textAlign: 'center', display: 'block' }}>Enter OTP</label>
                <OTPInput value={otp} onChange={setOtp} disabled={submitting} />
              </div>
              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 16 }} disabled={submitting}>
                {submitting ? 'Processing...' : `Deposit ${formatCurrency(parseFloat(amount))}`}
              </button>
              <button type="button" className="btn btn-secondary" style={{ width: '100%', marginTop: 12 }} onClick={() => { setStep('form'); setOtp(''); }}>
                Cancel
              </button>
            </form>
          )}
        </GlassCard>
      </div>

      <style>{`
        .wallet-balance-card {
          padding: 0;
          overflow: hidden;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
        }
        .wallet-card-inner {
          padding: 32px;
          min-height: 220px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .wallet-card-top {
          display: flex;
          align-items: center;
          gap: 10px;
          opacity: 0.9;
        }
        .wallet-label {
          font-size: 0.9rem;
          opacity: 0.8;
          margin-top: 24px;
        }
        .wallet-balance {
          font-size: 2.5rem;
          font-weight: 800;
          letter-spacing: -1px;
        }
        .wallet-card-bottom {
          display: flex;
          justify-content: space-between;
          font-size: 0.85rem;
          opacity: 0.8;
        }
        .live-indicator {
          color: #6ee7b7;
          animation: pulse 2s infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}
