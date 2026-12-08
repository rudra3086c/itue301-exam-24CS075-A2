import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';
import AdminPage from './pages/AdminPage';

/**
 * AgentPanel is lazy-loaded with React.lazy + Suspense.
 * Vite emits it as a separate chunk (evidence: dist/assets/AgentPanel-*.js).
 * The chunk is only downloaded when the user navigates to /agent.
 */
const AgentPanel = lazy(() => import('./pages/AgentPanel'));

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NavBar />
        <Routes>
          {/* Public */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminPage />
              </ProtectedRoute>
            }
          />

          {/* Protected + role:customer */}
          <Route
            path="/book"
            element={
              <ProtectedRoute requiredRole="customer">
                <BookParcelPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-parcels"
            element={
              <ProtectedRoute requiredRole="customer">
                <MyParcelsPage />
              </ProtectedRoute>
            }
          />

          {/* Protected + role:agent – lazy-loaded separate chunk */}
          <Route
            path="/agent"
            element={
              <ProtectedRoute requiredRole="agent">
                <Suspense
                  fallback={
                    <p style={{ padding: '2rem', color: '#64748b', fontSize: '1rem' }}>
                      ⚙️ Loading agent tools…
                    </p>
                  }
                >
                  <AgentPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
