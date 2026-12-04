import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ProtectedView from '../../components/ProtectedView'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../hooks/useAuth'

function getCourse(enrollment) {
  return enrollment.course || enrollment.courseDetails || {}
}

function LearnerCourseCard({ enrollment }) {
  const navigate = useNavigate()
  const { token, logout } = useAuth()
  const course = getCourse(enrollment)
  const courseId = course._id || course.id || enrollment.courseId
  const { data: progressData, status: progressStatus } = useFetch(
    `${import.meta.env.VITE_API_URL}/progress/courses/${courseId}`,
    token
  )
  const { data: moduleData } = useFetch(`${import.meta.env.VITE_API_URL}/courses/${courseId}/modules`)
  const progress = progressData?.data || {}
  const modules = progress.modules || moduleData?.data?.modules || []
  const percentage = Math.max(0, Math.min(100, Number(progress.percent || 0)))
  const currentModule = modules.find((module) => module.status !== 'completed' && module.status !== 'locked') || modules[0]

  useEffect(() => {
    if (progressStatus === 401) logout()
  }, [progressStatus, logout])

  function continueCourse() {
    const moduleId = currentModule?.id || currentModule?._id

    if (moduleId) {
      navigate(`/learn/${courseId}/modules/${moduleId}`)
      return
    }

    navigate(`/courses/${courseId}`)
  }

  return (
    <article className="item-card">
      <div style={{ flex: 1, width: '100%' }}>
        <h3 style={{ color: '#F8FAFC', marginBottom: '6px' }}>{course.title || 'Formation'}</h3>
        <p style={{ color: 'rgba(148, 163, 184, 0.85)', fontSize: '13px' }}>
          {course.category || 'Sans catégorie'} · {course.level || 'Niveau non précisé'}
        </p>
        <div style={{ marginTop: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '13px' }}>
            <span>Progression</span><strong>{percentage}%</strong>
          </div>
          <progress value={percentage} max="100" style={{ width: '100%' }} />
        </div>
      </div>
      <button type="button" onClick={continueCourse}>
        {percentage === 100 ? 'Revoir le cours' : 'Continuer'}
      </button>
    </article>
  )
}

function LearnerLayout({ user, token, onLogout }) {
  const { logout } = useAuth()
  const [filterCategory, setFilterCategory] = useState('all')
  const { data, loading, error, status } = useFetch(`${import.meta.env.VITE_API_URL}/enrollments/me`, token)
  const enrollmentList = data?.data?.enrollments || data?.enrollments
  const enrollments = Array.isArray(enrollmentList)
    ? enrollmentList.filter((item) => item.status === 'active')
    : []
  const categories = Array.from(new Set(enrollments.map((item) => getCourse(item).category).filter(Boolean)))
  const filteredEnrollments = enrollments.filter((item) => {
    return filterCategory === 'all' || getCourse(item).category === filterCategory
  })

  useEffect(() => {
    if (status === 401) logout()
  }, [status, logout])

  return (
    <ProtectedView userRole={user.role} allowedRoles={['learner']}>
      <div style={{ maxWidth: '960px', margin: '0 auto' }}>
        <header className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#F8FAFC' }}>Espace Apprenant</h1>
            <p style={{ color: 'rgba(148, 163, 184, 0.85)', marginTop: '4px', fontSize: '14px' }}>
              Bienvenue, <strong>{user.name}</strong> ({user.email})
            </p>
          </div>
          <nav style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Link to="/courses">Catalogue des cours</Link>
            <button onClick={onLogout}>Déconnexion</button>
          </nav>
        </header>

        <main className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#F8FAFC' }}>Mes cours inscrits</h2>
              <p style={{ fontSize: '13px', color: 'rgba(148, 163, 184, 0.85)', marginTop: '4px' }}>Votre progression est enregistrée sur la plateforme.</p>
            </div>
            {categories.length > 0 && (
              <select aria-label="Filtrer par catégorie" value={filterCategory} onChange={(event) => setFilterCategory(event.target.value)}>
                <option value="all">Toutes les catégories</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            )}
          </div>

          {loading && <p>Chargement de vos cours...</p>}
          {error && <p role="alert" style={{ color: '#FCA5A5' }}>{error}</p>}
          {!loading && !error && filteredEnrollments.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 16px' }}>
              <p style={{ marginBottom: '12px' }}>Vous n'êtes inscrit à aucun cours pour le moment.</p>
              <Link to="/courses">Découvrir le catalogue</Link>
            </div>
          )}

          <div style={{ display: 'grid', gap: '14px' }}>
            {filteredEnrollments.map((enrollment) => (
              <LearnerCourseCard key={enrollment._id || enrollment.id} enrollment={enrollment} />
            ))}
          </div>
        </main>
      </div>
    </ProtectedView>
  )
}

export default LearnerLayout
