import { useEffect, useState } from 'react';
import { Send, Shield, User } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import LoadingSpinner from '../components/LoadingSpinner';
import OTPInput from '../components/OTPInput';
import { useWallet } from '../context/WalletContext';
import api from '../services/api';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export default function TransferPage() {
  const { wallet, fetchWallet, refreshBalance } = useWallet();
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState('form');
  const [form, setForm] = useState({ recipientEmail: '', amount: '', note: '' });
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchWallet().finally(() => setLoading(false));
  }, [fetchWallet]);

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.recipientEmail || !form.amount) {
      setError('Please fill in all required fields');
      return;
    }
    if (parseFloat(form.amount) <= 0) {
      setError('Amount must be greater than 0');
      return;
    }
    if (parseFloat(form.amount) > (wallet?.balance ?? 0)) {
      setError('Insufficient balance');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/wallet/transfer/request-otp', {
        recipientEmail: form.recipientEmail,
        amount: parseFloat(form.amount),
      });
      setStep('otp');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    setError('');
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/wallet/transfer', {
        recipientEmail: form.recipientEmail,
        amount: parseFloat(form.amount),
        note: form.note,
        otp,
      });
      setSuccess(`Transfer of ${formatCurrency(parseFloat(form.amount))} completed! Reference: ${data.data.referenceId}`);
      await refreshBalance();
      setStep('form');
      setForm({ recipientEmail: '', amount: '', note: '' });
      setOtp('');
    } catch (err) {
      setError(err.response?.data?.message || 'Transfer failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-container fade-in">
      <h1 className="page-title">Transfer Money</h1>
      <p className="page-subtitle">Send money securely to other registered users</p>

      <div className="grid grid-2">
        <GlassCard style={{ padding: 32 }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Send size={22} /> Send Payment
          </h3>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          {step === 'form' ? (
            <form onSubmit={handleRequestOTP}>
              <div className="form-group">
                <label className="form-label">Recipient Email</label>
                <div className="input-icon">
                  <User size={18} />
                  <input
                    type="email"
                    className="form-input"
                    placeholder="recipient@example.com"
                    value={form.recipientEmail}
                    onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })}
                    required
                    style={{ paddingLeft: 44 }}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Amount (USD)</label>
                <input
                  type="number"
                  className="form-input"
                  placeholder="50.00"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Note (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Payment for..."
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                />
              </div>
              <div className="alert alert-info" style={{ fontSize: '0.85rem' }}>
                <Shield size={14} style={{ display: 'inline', marginRight: 6 }} />
                OTP verification required for transfers (2FA security)
              </div>
              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 16 }} disabled={submitting}>
                {submitting ? 'Sending OTP...' : 'Continue to Verification'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleTransfer}>
              <div className="alert alert-info">
                Sending {formatCurrency(parseFloat(form.amount))} to {form.recipientEmail}. Enter OTP to confirm.
              </div>
              <div className="form-group" style={{ marginTop: 24 }}>
                <label className="form-label" style={{ textAlign: 'center', display: 'block' }}>Enter OTP</label>
                <OTPInput value={otp} onChange={setOtp} disabled={submitting} />
              </div>
              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 16 }} disabled={submitting}>
                {submitting ? 'Processing...' : 'Confirm Transfer'}
              </button>
              <button type="button" className="btn btn-secondary" style={{ width: '100%', marginTop: 12 }} onClick={() => { setStep('form'); setOtp(''); }}>
                Cancel
              </button>
            </form>
          )}
        </GlassCard>

        <GlassCard style={{ padding: 32 }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 20 }}>Transfer Summary</h3>
          <div className="summary-item">
            <span>Available Balance</span>
            <strong>{formatCurrency(wallet?.balance ?? 0)}</strong>
          </div>
          {form.amount && (
            <>
              <div className="summary-item">
                <span>Transfer Amount</span>
                <strong>{formatCurrency(parseFloat(form.amount) || 0)}</strong>
              </div>
              <div className="summary-item total">
                <span>Remaining Balance</span>
                <strong>{formatCurrency(Math.max(0, (wallet?.balance ?? 0) - (parseFloat(form.amount) || 0)))}</strong>
              </div>
            </>
          )}
          <div style={{ marginTop: 32, padding: 16, background: 'rgba(255,255,255,0.04)', borderRadius: 12 }}>
            <h4 style={{ fontSize: '0.9rem', marginBottom: 8 }}>How it works</h4>
            <ol style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', paddingLeft: 20, lineHeight: 1.8 }}>
              <li>Enter recipient's registered email</li>
              <li>Specify amount and optional note</li>
              <li>Verify with email OTP (2FA)</li>
              <li>Funds transfer instantly</li>
            </ol>
          </div>
        </GlassCard>
      </div>

      <style>{`
        .input-icon { position: relative; }
        .input-icon svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-muted); }
        .summary-item {
          display: flex;
          justify-content: space-between;
          padding: 14px 0;
          border-bottom: 1px solid var(--border-glass);
          font-size: 0.95rem;
        }
        .summary-item.total {
          border-bottom: none;
          font-size: 1.1rem;
          padding-top: 20px;
        }
        .summary-item span { color: var(--text-secondary); }
      `}</style>
    </div>
  );
}
