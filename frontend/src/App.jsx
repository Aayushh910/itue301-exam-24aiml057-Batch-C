import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { useAuth } from './hooks/useAuth.js';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoadingSpinner from './components/LoadingSpinner.jsx';
import AuthPage from './pages/AuthPage.jsx';
import BookParcelPage from './pages/BookParcelPage.jsx';
import MyParcelsPage from './pages/MyParcelsPage.jsx';

// Lazy-loaded so AgentPanel is excluded from the initial application bundle
const AgentPanelPage = lazy(() => import('./pages/AgentPanelPage.jsx'));

const UnknownRouteRedirect = () => {
  const { customer, token, role } = useAuth();

  if (!token || !customer) {
    return <Navigate to="/" replace />;
  }

  const target = role === 'agent' || role === 'admin' ? '/agent' : '/book';
  return <Navigate to={target} replace />;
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
              <ProtectedRoute allowedRoles={['agent', 'admin']}>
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
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
