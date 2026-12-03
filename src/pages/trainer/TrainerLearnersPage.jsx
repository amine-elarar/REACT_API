import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import useFetch from '../../hooks/useFetch'

function getEnrollments(data) {
  const enrollments = data?.data?.enrollments || data?.enrollments || data?.data
  return Array.isArray(enrollments) ? enrollments : []
}

function getLearner(enrollment) {
  return enrollment.learner || enrollment.user || enrollment.student || {}
}

function getProgress(enrollment) {
  const progress = enrollment.progress || enrollment.courseProgress || {}
  const percent = progress.percent ?? progress.percentage ?? enrollment.progressPercent ?? enrollment.progressPercentage

  if (Number.isFinite(Number(percent))) return Math.max(0, Math.min(100, Number(percent)))

  const completed = Number(progress.completedModules ?? enrollment.completedModules)
  const total = Number(progress.totalModules ?? enrollment.totalModules)
  if (total > 0) return Math.max(0, Math.min(100, Math.round((completed / total) * 100)))

  return null
}

function TrainerLearnersPage() {
  const { courseId } = useParams()
  const { token, logout } = useAuth()
  const { data, loading, error, status } = useFetch(
    `${import.meta.env.VITE_API_URL}/enrollments/courses/${courseId}`,
    token
  )
  const enrollments = getEnrollments(data)
  const learnersWithProgress = enrollments
    .map((enrollment) => getProgress(enrollment))
    .filter((progress) => progress !== null)
  const averageProgress = learnersWithProgress.length > 0
    ? Math.round(learnersWithProgress.reduce((total, progress) => total + progress, 0) / learnersWithProgress.length)
    : null

  useEffect(() => {
    if (status === 401) logout()
  }, [status, logout])

  return (
    <main style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <p style={{ margin: '12px 0 20px' }}><Link to="/trainer/courses">← Retour aux cours</Link></p>
      <header className="card">
        <h1 style={{ color: '#F8FAFC' }}>Apprenants inscrits</h1>
        <p>Suivez les inscriptions et la progression dans ce cours.</p>
      </header>

      <section className="card" style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
        <div><strong>{enrollments.length}</strong><p>Apprenants inscrits</p></div>
        <div><strong>{averageProgress === null ? '—' : `${averageProgress}%`}</strong><p>Progression moyenne</p></div>
      </section>

      <section className="card">
        <h2>Liste des apprenants</h2>
        {loading && <p>Chargement des inscriptions...</p>}
        {error && <p role="alert" style={{ color: '#FCA5A5' }}>{error}</p>}
        {!loading && !error && enrollments.length === 0 && <p>Aucun apprenant inscrit pour le moment.</p>}

        <div style={{ display: 'grid', gap: '12px' }}>
          {enrollments.map((enrollment, index) => {
            const learner = getLearner(enrollment)
            const progress = getProgress(enrollment)
            const enrollmentId = enrollment._id || enrollment.id || learner._id || learner.id || index
            const name = learner.name || learner.fullName || 'Apprenant'

            return (
              <article className="item-card" key={enrollmentId}>
                <div style={{ flex: 1 }}>
                  <h3>{name}</h3>
                  <p>{learner.email || 'Adresse e-mail non disponible'}</p>
                  {progress === null ? (
                    <p>Progression non disponible</p>
                  ) : (
                    <div style={{ marginTop: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span>Progression</span><strong>{progress}%</strong>
                      </div>
                      <progress value={progress} max="100" style={{ width: '100%' }} />
                    </div>
                  )}
                </div>
                <span className="badge">{enrollment.status || 'Inscrit'}</span>
              </article>
            )
          })}
        </div>
      </section>
    </main>
  )
}

export default TrainerLearnersPage
