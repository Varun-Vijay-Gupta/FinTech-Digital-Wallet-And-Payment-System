import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  TrendingUp,
  CreditCard,
  AlertTriangle,
} from 'lucide-react';
import GlassCard from '../components/GlassCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import api from '../services/api';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const typeIcons = {
  deposit: ArrowDownLeft,
  transfer_in: ArrowDownLeft,
  transfer_out: ArrowUpRight,
  withdrawal: ArrowUpRight,
};

const typeColors = {
  deposit: 'var(--success)',
  transfer_in: 'var(--success)',
  transfer_out: 'var(--danger)',
  withdrawal: 'var(--danger)',
};

export default function Dashboard() {
  const { user } = useAuth();
  const { wallet, fetchWallet } = useWallet();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      await fetchWallet();
      try {
        const { data } = await api.get('/analytics/dashboard');
        setAnalytics(data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
    const interval = setInterval(fetchWallet, 10000);
    return () => clearInterval(interval);
  }, [fetchWallet]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-container fade-in">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back, {user?.fullName?.split(' ')[0]}! Here's your financial overview.</p>
      </motion.div>

      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <GlassCard className="stat-card balance-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)' }}>
            <Wallet size={24} />
          </div>
          <div>
            <p className="stat-label">Wallet Balance</p>
            <p className="stat-value">{formatCurrency(wallet?.balance ?? analytics?.balance ?? 0)}</p>
          </div>
        </GlassCard>

        <GlassCard className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
            <ArrowDownLeft size={24} />
          </div>
          <div>
            <p className="stat-label">Total Incoming</p>
            <p className="stat-value">{formatCurrency(analytics?.summary?.totalIncoming ?? 0)}</p>
          </div>
        </GlassCard>

        <GlassCard className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}>
            <ArrowUpRight size={24} />
          </div>
          <div>
            <p className="stat-label">Total Outgoing</p>
            <p className="stat-value">{formatCurrency(analytics?.summary?.totalOutgoing ?? 0)}</p>
          </div>
        </GlassCard>

        <GlassCard className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
            <TrendingUp size={24} />
          </div>
          <div>
            <p className="stat-label">Transactions</p>
            <p className="stat-value">{analytics?.summary?.totalTransactions ?? 0}</p>
          </div>
        </GlassCard>
      </div>

      <div className="grid grid-2">
        <GlassCard style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Recent Transactions</h3>
            <Link to="/transactions" className="btn btn-secondary btn-sm">View All</Link>
          </div>
          {analytics?.recentTransactions?.length > 0 ? (
            <div className="tx-list">
              {analytics.recentTransactions.map((tx, i) => {
                const Icon = typeIcons[tx.type] || CreditCard;
                return (
                  <div key={i} className="tx-item">
                    <div className="tx-icon" style={{ background: `${typeColors[tx.type]}22`, color: typeColors[tx.type] }}>
                      <Icon size={18} />
                    </div>
                    <div className="tx-details">
                      <p className="tx-desc">{tx.description}</p>
                      <p className="tx-date">{formatDate(tx.createdAt)}</p>
                    </div>
                    <p className="tx-amount" style={{ color: typeColors[tx.type] }}>
                      {['deposit', 'transfer_in'].includes(tx.type) ? '+' : '-'}{formatCurrency(tx.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <CreditCard size={48} />
              <p>No transactions yet</p>
              <Link to="/wallet" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>Add Funds</Link>
            </div>
          )}
        </GlassCard>

        <GlassCard style={{ padding: 24 }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 20 }}>Quick Actions</h3>
          <div className="quick-actions">
            <Link to="/wallet" className="quick-action">
              <CreditCard size={24} />
              <span>Add Funds</span>
            </Link>
            <Link to="/transfer" className="quick-action">
              <ArrowUpRight size={24} />
              <span>Send Money</span>
            </Link>
            <Link to="/analytics" className="quick-action">
              <TrendingUp size={24} />
              <span>Analytics</span>
            </Link>
          </div>

          {analytics?.fraudAlerts?.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={16} color="var(--warning)" /> Security Alerts
              </h4>
              {analytics.fraudAlerts.slice(0, 3).map((alert) => (
                <div key={alert.id} className="alert-item">
                  <span className={`badge badge-${alert.severity === 'high' || alert.severity === 'critical' ? 'danger' : 'warning'}`}>
                    {alert.severity}
                  </span>
                  <p>{alert.description}</p>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <style>{`
        .stat-card {
          padding: 24px;
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .balance-card {
          background: linear-gradient(135deg, rgba(102, 126, 234, 0.15), rgba(118, 75, 162, 0.15));
        }
        .stat-icon {
          width: 52px;
          height: 52px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
        }
        .stat-label {
          font-size: 0.85rem;
          color: var(--text-secondary);
          margin-bottom: 4px;
        }
        .stat-value {
          font-size: 1.5rem;
          font-weight: 700;
        }
        .tx-list { display: flex; flex-direction: column; gap: 12px; }
        .tx-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          border-radius: var(--radius-sm);
          background: rgba(255, 255, 255, 0.04);
          transition: var(--transition);
        }
        .tx-item:hover { background: rgba(255, 255, 255, 0.08); }
        .tx-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .tx-details { flex: 1; }
        .tx-desc { font-size: 0.9rem; font-weight: 500; }
        .tx-date { font-size: 0.75rem; color: var(--text-muted); }
        .tx-amount { font-weight: 600; font-size: 0.95rem; }
        .quick-actions {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        .quick-action {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 20px 12px;
          border-radius: var(--radius-sm);
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid var(--border-glass);
          color: var(--text-primary);
          text-decoration: none;
          font-size: 0.85rem;
          font-weight: 500;
          transition: var(--transition);
        }
        .quick-action:hover {
          background: rgba(102, 126, 234, 0.15);
          border-color: rgba(102, 126, 234, 0.3);
          transform: translateY(-2px);
        }
        .alert-item {
          padding: 10px 12px;
          background: rgba(245, 158, 11, 0.08);
          border-radius: var(--radius-sm);
          margin-bottom: 8px;
          font-size: 0.85rem;
        }
        .alert-item p { margin-top: 6px; color: var(--text-secondary); }
        @media (max-width: 768px) {
          .quick-actions { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
