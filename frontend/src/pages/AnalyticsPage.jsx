import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, DollarSign, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

const PIE_COLORS = ['#667eea', '#764ba2', '#10b981', '#ef4444', '#f59e0b'];

const typeLabels = {
  deposit: 'Deposits',
  transfer_in: 'Received',
  transfer_out: 'Sent',
  withdrawal: 'Withdrawals',
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(15, 15, 35, 0.95)',
      border: '1px solid rgba(255,255,255,0.15)',
      borderRadius: 8,
      padding: '12px 16px',
    }}>
      <p style={{ marginBottom: 8, fontWeight: 600 }}>{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color, fontSize: '0.85rem' }}>
          {entry.name}: {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/dashboard')
      .then(({ data: res }) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const monthlyData = data?.monthlyTrends?.map((m) => ({
    ...m,
    monthLabel: new Date(m.month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
  })) || [];

  const pieData = data?.typeBreakdown?.map((t) => ({
    name: typeLabels[t.type] || t.type,
    value: t.total,
    count: t.count,
  })) || [];

  return (
    <div className="page-container fade-in">
      <h1 className="page-title">Analytics Dashboard</h1>
      <p className="page-subtitle">Insights into your spending, income, and wallet usage</p>

      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <GlassCard className="analytics-stat">
          <DollarSign size={22} color="#667eea" />
          <div>
            <p className="stat-label">Current Balance</p>
            <p className="stat-value">{formatCurrency(data?.balance ?? 0)}</p>
          </div>
        </GlassCard>
        <GlassCard className="analytics-stat">
          <TrendingUp size={22} color="#10b981" />
          <div>
            <p className="stat-label">Total Deposits</p>
            <p className="stat-value">{formatCurrency(data?.summary?.totalDeposits ?? 0)}</p>
          </div>
        </GlassCard>
        <GlassCard className="analytics-stat">
          <ArrowDownLeft size={22} color="#764ba2" />
          <div>
            <p className="stat-label">Total Income</p>
            <p className="stat-value">{formatCurrency(data?.summary?.totalIncoming ?? 0)}</p>
          </div>
        </GlassCard>
        <GlassCard className="analytics-stat">
          <ArrowUpRight size={22} color="#ef4444" />
          <div>
            <p className="stat-label">Total Transfers Out</p>
            <p className="stat-value">{formatCurrency(data?.summary?.totalTransfers ?? 0)}</p>
          </div>
        </GlassCard>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        <GlassCard style={{ padding: 24 }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 24 }}>Monthly Spending Trends</h3>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="monthLabel" stroke="rgba(255,255,255,0.5)" fontSize={12} />
                <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} tickFormatter={(v) => `$${v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar dataKey="spending" name="Spending" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state"><p>No monthly data yet</p></div>
          )}
        </GlassCard>

        <GlassCard style={{ padding: 24 }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 24 }}>Income vs Spending</h3>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="monthLabel" stroke="rgba(255,255,255,0.5)" fontSize={12} />
                <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} tickFormatter={(v) => `$${v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="spending" name="Spending" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state"><p>No trend data yet</p></div>
          )}
        </GlassCard>
      </div>

      <div className="grid grid-2">
        <GlassCard style={{ padding: 24 }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 24 }}>Transaction Type Breakdown</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={4}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state"><p>No transaction data yet</p></div>
          )}
        </GlassCard>

        <GlassCard style={{ padding: 24 }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 24 }}>Payment Summary</h3>
          <div className="summary-list">
            <div className="summary-row">
              <span>Total Transactions</span>
              <strong>{data?.summary?.totalTransactions ?? 0}</strong>
            </div>
            <div className="summary-row">
              <span>Total Incoming</span>
              <strong style={{ color: 'var(--success)' }}>{formatCurrency(data?.summary?.totalIncoming ?? 0)}</strong>
            </div>
            <div className="summary-row">
              <span>Total Outgoing</span>
              <strong style={{ color: 'var(--danger)' }}>{formatCurrency(data?.summary?.totalOutgoing ?? 0)}</strong>
            </div>
            <div className="summary-row">
              <span>Net Flow</span>
              <strong>{formatCurrency((data?.summary?.totalIncoming ?? 0) - (data?.summary?.totalOutgoing ?? 0))}</strong>
            </div>
          </div>

          {data?.typeBreakdown?.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 12 }}>By Type</h4>
              {data.typeBreakdown.map((t) => (
                <div key={t.type} className="type-row">
                  <span>{typeLabels[t.type] || t.type}</span>
                  <span>{t.count} txns · {formatCurrency(t.total)}</span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <style>{`
        .analytics-stat {
          padding: 20px;
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .analytics-stat .stat-label {
          font-size: 0.8rem;
          color: var(--text-secondary);
        }
        .analytics-stat .stat-value {
          font-size: 1.25rem;
          font-weight: 700;
        }
        .summary-list { display: flex; flex-direction: column; gap: 4px; }
        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 14px 0;
          border-bottom: 1px solid var(--border-glass);
          font-size: 0.95rem;
        }
        .summary-row span { color: var(--text-secondary); }
        .type-row {
          display: flex;
          justify-content: space-between;
          padding: 10px 0;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }
      `}</style>
    </div>
  );
}
