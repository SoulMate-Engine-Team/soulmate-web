import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Spinner from '../ui/Spinner';

// Guests are sent to sign in (and back afterwards); non-admins see a 403 message on admin pages
export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="mx-auto max-w-container px-4 sm:px-6"><Spinner label="Checking session" /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role === 'admin' && user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 sm:px-6">
        <p className="pixel text-px-sm text-signal">Error 403</p>
        <h1 className="headline mt-4 text-headline-md">core maintainers only.</h1>
        <p className="mt-4 text-ink-muted">This page is for admins. Ask a core maintainer if you need access.</p>
        <Link to="/" className="btn-secondary mt-8">Return to home</Link>
      </div>
    );
  }
  return children;
}
