import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { AuthProvider, getDefaultRouteForRole } from './context/AuthContext.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { useAuth } from './hooks/useAuth.js';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoadingSpinner from './components/LoadingSpinner.jsx';
import AuthPage from './pages/AuthPage.jsx';
import CustomerDashboardPage from './pages/CustomerDashboardPage.jsx';
import BookParcelPage from './pages/BookParcelPage.jsx';
import MyParcelsPage from './pages/MyParcelsPage.jsx';

// Lazy-loaded role consoles excluded from the initial customer bundle
const AgentPanelPage = lazy(() => import('./pages/AgentPanelPage.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage.jsx'));

const UnknownRouteRedirect = () => {
  const { customer, token, role, isAuthReady } = useAuth();

  if (!isAuthReady) {
    return <LoadingSpinner fullPage label="Restoring session..." />;
  }

  if (!token || !customer) {
    return <Navigate to="/" replace />;
  }

  return <Navigate to={getDefaultRouteForRole(role)} replace />;
};

const AppLayout = () => {
  const { customer, token } = useAuth();
  const isAuthenticated = Boolean(token && customer);

  return (
    <div className="app-shell">
      <NavBar />
      <main className={`app-main ${!isAuthenticated ? 'app-main--auth' : ''}`}>
        <Routes>
          <Route path="/" element={<AuthPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/book"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <BookParcelPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/my-parcels"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <MyParcelsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/agent"
            element={
              <ProtectedRoute allowedRoles={['agent']}>
                <Suspense
                  fallback={
                    <LoadingSpinner fullPage label="Loading Agent Dispatch Console..." />
                  }
                >
                  <AgentPanelPage />
                </Suspense>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Suspense
                  fallback={
                    <LoadingSpinner fullPage label="Loading Admin Operations Console..." />
                  }
                >
                  <AdminDashboardPage />
                </Suspense>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<UnknownRouteRedirect />} />
        </Routes>
      </main>
    </div>
  );
};

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppLayout />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
