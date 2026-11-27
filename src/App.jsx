import Login from './pages/Login'
import AdminLayout from './pages/admin/AdminLayout'
import LearnerLayout from './pages/learner/LearnerLayout'
import { useAuth } from './hooks/useAuth'

function App() {
  const { user, token, logout, loading, error } = useAuth()

  if (loading) {
    return <main className="card" style={{ maxWidth: '440px', margin: '70px auto', textAlign: 'center' }}>Vérification de la session...</main>
  }

  if (!user || !token) {
    return <Login sessionError={error} />
  }

  if (user.role === 'admin') {
    return <AdminLayout user={user} token={token} onLogout={logout} />
  }

  if (user.role === 'learner') {
    return <LearnerLayout user={user} token={token} onLogout={logout} />
  }

  return (
    <main className="card" style={{ maxWidth: '440px', margin: '70px auto', textAlign: 'center' }}>
      <p style={{ color: '#F87171', marginBottom: '16px' }}>Rôle non reconnu : {user.role}</p>
      <button onClick={logout}>Déconnexion</button>
    </main>
  )
}

export default App
