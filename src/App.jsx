import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { OfficerDashboard } from './pages/officer/OfficerDashboard'
import { NewSurveyPage } from './pages/officer/NewSurveyPage'
import { MySurveysPage } from './pages/officer/MySurveysPage'
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage'
import { AdminMapPage } from './pages/admin/AdminMapPage'
import { AdminOfficersPage } from './pages/admin/AdminOfficersPage'
import { AdminSurveysPage } from './pages/admin/AdminSurveysPage'

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
    </div>
  )
}

function HomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.role === 'admin' ? '/admin' : '/officer'} replace />
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (user && (user.role === 'admin' || user.status === 'approved')) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/officer'} replace />
  }
  return children
}

function ProtectedRoute({ allowedRole, children }) {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" replace />
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/officer'} replace />
  }
  if (user.role === 'officer' && user.status !== 'approved') {
    return <Navigate to="/login" replace />
  }
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicOnlyRoute>
                <SignupPage />
              </PublicOnlyRoute>
            }
          />

          {/* Field Officer Routes */}
          <Route
            path="/officer"
            element={
              <ProtectedRoute allowedRole="officer">
                <OfficerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/new-survey"
            element={
              <ProtectedRoute allowedRole="officer">
                <NewSurveyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/my-surveys"
            element={
              <ProtectedRoute allowedRole="officer">
                <MySurveysPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/map"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminMapPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/officers"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminOfficersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/surveys"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminSurveysPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
