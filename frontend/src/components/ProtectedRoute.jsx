import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

const getDefaultRouteForRole = (role) => {
  if (role === 'agent' || role === 'admin') return '/agent';
  if (role === 'customer') return '/book';
  return '/';
};

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { customer, token, role } = useAuth();
  const location = useLocation();

  if (!token || !customer) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />;
  }

  return children;
};

export default ProtectedRoute;
