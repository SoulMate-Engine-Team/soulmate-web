import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Spinner from '../ui/Spinner';

// Guests are sent to sign in (and back afterwards); non-admins see a 403 message on admin pages
export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="mx-auto max-w-6xl px-6"><Spinner /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role === 'admin' && user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold">Core maintainers only</h1>
        <p className="mt-2 text-paper-muted">This page is for admins. Ask a core maintainer if you need access.</p>
      </div>
    );
  }
  return children;
}
