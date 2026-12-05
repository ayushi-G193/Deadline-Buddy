import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { isConfigured } from './lib/api'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import { ToastProvider } from './context/ToastContext'
import { FullPageSpinner } from './components/Spinner'
import Layout from './components/Layout'
import AuthPage from './pages/AuthPage'
import Dashboard from './pages/Dashboard'
import Courses from './pages/Courses'
import SetupNeeded from './pages/SetupNeeded'

function RequireAuth({ children }) {
  const { session, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  return session ? children : <Navigate to="/login" replace />
}

function PublicOnly({ children }) {
  const { session, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  return session ? <Navigate to="/" replace /> : children
}

export default function App() {
  if (!isConfigured) return <SetupNeeded />

  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnly>
                  <AuthPage />
                </PublicOnly>
              }
            />
            <Route
              element={
                <RequireAuth>
                  <DataProvider>
                    <Layout />
                  </DataProvider>
                </RequireAuth>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="courses" element={<Courses />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}
