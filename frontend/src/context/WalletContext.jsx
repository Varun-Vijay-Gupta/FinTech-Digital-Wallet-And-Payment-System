import { createContext, useContext, useState, useCallback } from 'react';
import api from '../services/api';

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchWallet = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/wallet');
      setWallet(data.data.wallet);
      return data.data.wallet;
    } catch (err) {
      console.error('Failed to fetch wallet:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshBalance = useCallback(async () => {
    const w = await fetchWallet();
    return w?.balance ?? 0;
  }, [fetchWallet]);

  return (
    <WalletContext.Provider value={{ wallet, loading, fetchWallet, refreshBalance, setWallet }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) throw new Error('useWallet must be used within WalletProvider');
  return context;
}
