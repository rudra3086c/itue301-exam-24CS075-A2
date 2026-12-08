import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const HOME_BY_ROLE = {
  customer: '/my-parcels',
  agent: '/agent',
  admin: '/admin',
};

/**
 * Wraps a route so unauthenticated users are redirected to /.
 * Pass requiredRole="agent" (or any role string) to also enforce role-level access.
 */
export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    return <Navigate to={HOME_BY_ROLE[role] || '/'} replace />;
  }

  return children;
}
