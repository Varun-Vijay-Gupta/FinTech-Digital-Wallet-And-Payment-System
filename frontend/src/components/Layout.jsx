import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WalletProvider } from '../context/WalletContext';
import Sidebar from './Sidebar';
import LoadingSpinner from './LoadingSpinner';

export default function Layout() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <LoadingSpinner />;

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <WalletProvider>
      <div className="app-bg">
        <Sidebar />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
      <style>{`
        .main-content {
          margin-left: 260px;
          min-height: 100vh;
          position: relative;
          z-index: 1;
        }
        @media (max-width: 768px) {
          .main-content {
            margin-left: 0;
            padding-top: 60px;
          }
        }
      `}</style>
    </WalletProvider>
  );
}
