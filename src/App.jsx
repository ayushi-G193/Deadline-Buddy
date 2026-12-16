import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { isConfigured } from './lib/api'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import { ToastProvider } from './context/ToastContext'
import { TimetableProvider } from './context/TimetableContext'
import { FullPageSpinner } from './components/Spinner'
import Layout from './components/Layout'
import AuthPage from './pages/AuthPage'
import Dashboard from './pages/Dashboard'
import Courses from './pages/Courses'
import SetupNeeded from './pages/SetupNeeded'
import ResetPassword from './pages/ResetPassword'

function RequireAuth({ children }) {
  const { session, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  return session ? children : <Navigate to="/login" replace />
}

function PublicOnly({ children }) {
  const { session, loading, recovering } = useAuth()
  if (loading) return <FullPageSpinner />
  if (session && recovering) return <Navigate to="/reset-password" replace />
  return session ? <Navigate to="/" replace /> : children
}

// If a reset link lands anywhere other than /reset-password (for example the home page),
// send the student to the page where they set their new password.
function RecoveryRedirect() {
  const { recovering } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    if (recovering && location.pathname !== '/reset-password') navigate('/reset-password', { replace: true })
  }, [recovering, location.pathname, navigate])
  return null
}

export default function App() {
  if (!isConfigured) return <SetupNeeded />

  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <RecoveryRedirect />
          <Routes>
            <Route path="/reset-password" element={<ResetPassword />} />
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
                    <TimetableProvider>
                      <Layout />
                    </TimetableProvider>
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
