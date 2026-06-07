import { useEffect, useState } from 'react';
import { Shield, AlertTriangle, Lock, Mail } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const alertTypeLabels = {
  multiple_failed_logins: 'Failed Login Attempts',
  high_value_transaction: 'High-Value Transaction',
  rapid_transactions: 'Rapid Transactions',
};

export default function SecurityPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/fraud')
      .then(({ data }) => setAlerts(data.data.alerts))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-container fade-in">
      <h1 className="page-title">Security Center</h1>
      <p className="page-subtitle">Fraud detection alerts and security features</p>

      <div className="grid grid-3" style={{ marginBottom: 24 }}>
        <GlassCard style={{ padding: 24 }}>
          <div className="security-feature">
            <div className="feature-icon" style={{ background: 'rgba(102, 126, 234, 0.2)' }}>
              <Mail size={24} color="#667eea" />
            </div>
            <div>
              <h3>Email OTP (2FA)</h3>
              <p>One-time passwords sent to your email for login, deposits, and transfers.</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard style={{ padding: 24 }}>
          <div className="security-feature">
            <div className="feature-icon" style={{ background: 'rgba(16, 185, 129, 0.2)' }}>
              <Lock size={24} color="#10b981" />
            </div>
            <div>
              <h3>Secure Authentication</h3>
              <p>Passwords hashed with bcrypt. JWT tokens for session management.</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard style={{ padding: 24 }}>
          <div className="security-feature">
            <div className="feature-icon" style={{ background: 'rgba(245, 158, 11, 0.2)' }}>
              <Shield size={24} color="#f59e0b" />
            </div>
            <div>
              <h3>Fraud Detection</h3>
              <p>Automated alerts for failed logins, high-value transactions, and rapid activity.</p>
            </div>
          </div>
        </GlassCard>
      </div>

      <GlassCard style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
          <AlertTriangle size={22} color="var(--warning)" />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Fraud Alerts</h3>
          <span className="badge badge-warning">{alerts.length} alerts</span>
        </div>

        {alerts.length > 0 ? (
          <div className="alerts-list">
            {alerts.map((alert) => (
              <div key={alert.id} className="alert-card">
                <div className="alert-card-header">
                  <span className={`badge badge-${alert.severity === 'critical' || alert.severity === 'high' ? 'danger' : alert.severity === 'medium' ? 'warning' : 'info'}`}>
                    {alert.severity}
                  </span>
                  <span className="alert-type">{alertTypeLabels[alert.alert_type] || alert.alert_type}</span>
                  <span className="alert-date">{formatDate(alert.created_at)}</span>
                </div>
                <p className="alert-desc">{alert.description}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Shield size={48} />
            <p>No security alerts</p>
            <p style={{ fontSize: '0.85rem', marginTop: 8 }}>Your account activity looks normal</p>
          </div>
        )}
      </GlassCard>

      <style>{`
        .security-feature {
          display: flex;
          gap: 16px;
        }
        .feature-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .security-feature h3 {
          font-size: 0.95rem;
          font-weight: 600;
          margin-bottom: 6px;
        }
        .security-feature p {
          font-size: 0.85rem;
          color: var(--text-secondary);
          line-height: 1.5;
        }
        .alerts-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .alert-card {
          padding: 16px 20px;
          background: rgba(255, 255, 255, 0.04);
          border-radius: var(--radius-sm);
          border-left: 3px solid var(--warning);
        }
        .alert-card-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
          flex-wrap: wrap;
        }
        .alert-type {
          font-size: 0.85rem;
          font-weight: 600;
        }
        .alert-date {
          margin-left: auto;
          font-size: 0.8rem;
          color: var(--text-muted);
        }
        .alert-desc {
          font-size: 0.9rem;
          color: var(--text-secondary);
        }
        @media (max-width: 768px) {
          .alert-date { margin-left: 0; width: 100%; }
        }
      `}</style>
    </div>
  );
}
