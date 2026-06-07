import { useEffect, useState, useCallback } from 'react';
import { Filter, ArrowUpRight, ArrowDownLeft, CreditCard, ChevronLeft, ChevronRight } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const typeLabels = {
  all: 'All Types',
  deposit: 'Deposits',
  transfer_in: 'Received',
  transfer_out: 'Sent',
  withdrawal: 'Withdrawals',
};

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

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    type: 'all',
    startDate: '',
    endDate: '',
  });

  const fetchTransactions = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (filters.type !== 'all') params.append('type', filters.type);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);

      const { data } = await api.get(`/transactions?${params}`);
      setTransactions(data.data.transactions);
      setPagination(data.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchTransactions(1);
  }, [fetchTransactions]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => fetchTransactions(1);

  return (
    <div className="page-container fade-in">
      <h1 className="page-title">Transaction History</h1>
      <p className="page-subtitle">View and filter all your incoming and outgoing payments</p>

      <GlassCard style={{ padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Filter size={18} />
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Filters</h3>
        </div>
        <div className="filter-grid">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Transaction Type</label>
            <select
              className="form-input"
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
            >
              {Object.entries(typeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Start Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">End Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-primary" onClick={applyFilters} style={{ width: '100%' }}>
              Apply Filters
            </button>
          </div>
        </div>
      </GlassCard>

      <GlassCard style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <LoadingSpinner />
        ) : transactions.length > 0 ? (
          <>
            <div className="tx-table">
              {transactions.map((tx) => {
                const Icon = typeIcons[tx.type] || CreditCard;
                const isIncoming = ['deposit', 'transfer_in'].includes(tx.type);
                return (
                  <div key={tx.id} className="tx-row">
                    <div className="tx-row-icon" style={{ background: `${typeColors[tx.type]}22`, color: typeColors[tx.type] }}>
                      <Icon size={20} />
                    </div>
                    <div className="tx-row-info">
                      <p className="tx-row-desc">{tx.description}</p>
                      <p className="tx-row-meta">
                        {formatDate(tx.createdAt)}
                        {tx.counterpartyEmail && ` • ${tx.counterpartyEmail}`}
                        {tx.referenceId && ` • ${tx.referenceId}`}
                      </p>
                    </div>
                    <div className="tx-row-right">
                      <p className="tx-row-amount" style={{ color: typeColors[tx.type] }}>
                        {isIncoming ? '+' : '-'}{formatCurrency(tx.amount)}
                      </p>
                      <span className={`badge badge-${tx.status === 'completed' ? 'success' : 'warning'}`}>
                        {tx.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="pagination">
              <button
                className="btn btn-secondary btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => fetchTransactions(pagination.page - 1)}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchTransactions(pagination.page + 1)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </>
        ) : (
          <div className="empty-state" style={{ padding: 64 }}>
            <CreditCard size={48} />
            <p>No transactions found</p>
            <p style={{ fontSize: '0.85rem', marginTop: 8 }}>Try adjusting your filters or make your first transaction</p>
          </div>
        )}
      </GlassCard>

      <style>{`
        .filter-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }
        @media (max-width: 768px) {
          .filter-grid { grid-template-columns: 1fr; }
        }
        .tx-table { display: flex; flex-direction: column; }
        .tx-row {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px 24px;
          border-bottom: 1px solid var(--border-glass);
          transition: var(--transition);
        }
        .tx-row:hover { background: rgba(255, 255, 255, 0.04); }
        .tx-row:last-child { border-bottom: none; }
        .tx-row-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .tx-row-info { flex: 1; min-width: 0; }
        .tx-row-desc { font-weight: 500; margin-bottom: 4px; }
        .tx-row-meta { font-size: 0.8rem; color: var(--text-muted); }
        .tx-row-right { text-align: right; }
        .tx-row-amount { font-weight: 700; font-size: 1.05rem; margin-bottom: 6px; }
        .pagination {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 24px;
          border-top: 1px solid var(--border-glass);
          font-size: 0.85rem;
          color: var(--text-secondary);
        }
        @media (max-width: 768px) {
          .tx-row { flex-wrap: wrap; }
          .tx-row-right { width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; }
        }
      `}</style>
    </div>
  );
}
