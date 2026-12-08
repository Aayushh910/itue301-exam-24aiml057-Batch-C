import { Navigate, useLocation } from 'react-router-dom';
import { getDefaultRouteForRole } from '../context/AuthContext.jsx';
import { useAuth } from '../hooks/useAuth.js';
import LoadingSpinner from './LoadingSpinner.jsx';

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { customer, token, role, isAuthReady } = useAuth();
  const location = useLocation();

  if (!isAuthReady) {
    return <LoadingSpinner fullPage label="Restoring session..." />;
  }

  if (!token || !customer) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />;
  }

  return children;
};

export default ProtectedRoute;
