import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Login from '../pages/Login'
import AdminLayout from '../pages/admin/AdminLayout'
import LearnerLayout from '../pages/learner/LearnerLayout'

function getHomePath(user) {
  if (user?.role === 'admin') return '/admin'
  if (user?.role === 'learner') return '/dashboard'
  if (user?.role === 'trainer') return '/trainer/courses'
  return '/403'
}

function LoadingPage() {
  return <main className="card" style={{ maxWidth: '440px', margin: '70px auto', textAlign: 'center' }}>Vérification de la session...</main>
}

function ErrorPage({ title, message }) {
  return (
    <main className="card" style={{ maxWidth: '560px', margin: '70px auto', textAlign: 'center' }}>
      <h1 style={{ marginBottom: '12px' }}>{title}</h1>
      <p>{message}</p>
    </main>
  )
}

function HomeRedirect() {
  const { user, loading } = useAuth()

  if (loading) return <LoadingPage />
  if (!user) return <Navigate to="/courses" replace />

  return <Navigate to={getHomePath(user)} replace />
}

function LoginRoute() {
  const { user, loading, error } = useAuth()

  if (loading) return <LoadingPage />
  if (user) return <Navigate to={getHomePath(user)} replace />

  return <Login sessionError={error} />
}

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth()

  if (loading) return <LoadingPage />
  if (!user) return <Navigate to="/login" replace />
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />
  }

  return children
}

function AppRouter() {
  const { user, token, logout } = useAuth()

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/courses" element={<ErrorPage title="Catalogue des cours" message="Le catalogue sera disponible dans la prochaine étape." />} />
        <Route path="/courses/:courseId" element={<ErrorPage title="Détail du cours" message="La fiche du cours sera disponible dans la prochaine étape." />} />
        <Route
          path="/admin"
          element={(
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminLayout user={user} token={token} onLogout={logout} />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/dashboard"
          element={(
            <ProtectedRoute allowedRoles={['learner']}>
              <LearnerLayout user={user} token={token} onLogout={logout} />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/learn/:courseId/modules/:moduleId"
          element={(
            <ProtectedRoute allowedRoles={['learner']}>
              <ErrorPage title="Lecteur de cours" message="Le lecteur et la progression seront ajoutés dans une prochaine étape." />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/trainer/courses"
          element={(
            <ProtectedRoute allowedRoles={['trainer']}>
              <ErrorPage title="Espace formateur" message="La gestion des cours sera ajoutée dans une prochaine étape." />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/trainer/courses/:courseId/builder"
          element={(
            <ProtectedRoute allowedRoles={['trainer']}>
              <ErrorPage title="Modules et ressources" message="La gestion des modules sera ajoutée dans une prochaine étape." />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/trainer/courses/:courseId/learners"
          element={(
            <ProtectedRoute allowedRoles={['trainer']}>
              <ErrorPage title="Progression des apprenants" message="Le suivi sera ajouté dans une prochaine étape." />
            </ProtectedRoute>
          )}
        />
        <Route path="/403" element={<ErrorPage title="403 — Accès refusé" message="Votre rôle ne permet pas d'accéder à cette page." />} />
        <Route path="*" element={<ErrorPage title="404 — Page introuvable" message="Vérifiez l'adresse ou retournez au catalogue." />} />
      </Routes>
    </BrowserRouter>
  )
}

export default AppRouter
