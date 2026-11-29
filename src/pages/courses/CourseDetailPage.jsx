import { Link, useParams } from 'react-router-dom'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../hooks/useAuth'

function getCourse(responseData) {
  return responseData?.data?.course || responseData?.course || responseData?.data || null
}

function CourseDetailPage() {
  const { courseId } = useParams()
  const { user } = useAuth()
  const { data, loading, error } = useFetch(`${import.meta.env.VITE_API_URL}/courses/${courseId}`)
  const { data: moduleData } = useFetch(`${import.meta.env.VITE_API_URL}/courses/${courseId}/modules`)
  const course = getCourse(data)
  const moduleList = moduleData?.data?.modules || moduleData?.modules || course?.modules || []
  const modules = Array.isArray(moduleList) ? [...moduleList] : []
  const trainer = course?.trainer || course?.instructor || course?.createdBy
  const prerequisites = Array.isArray(course?.prerequisites) ? course.prerequisites : []
  const isEnrolled = Boolean(course?.isEnrolled || course?.isEnrolledByCurrentUser || course?.enrollment)

  modules.sort((first, second) => Number(first.position || first.order || 0) - Number(second.position || second.order || 0))

  return (
    <main style={{ maxWidth: '900px', margin: '0 auto' }}>
      <p style={{ margin: '12px 0 20px' }}><Link to="/courses">← Retour au catalogue</Link></p>

      {loading && <section className="card">Chargement du cours...</section>}
      {error && <section className="card" role="alert" style={{ color: '#FCA5A5' }}>{error}</section>}
      {!loading && !error && !course && <section className="card">Ce cours est introuvable.</section>}

      {!loading && !error && course && (
        <>
          <header className="card">
            <p style={{ color: '#A5B4FC' }}>{course.category || 'Formation'} · {course.level || 'Tous niveaux'}</p>
            <h1 style={{ fontSize: '28px', color: '#F8FAFC', margin: '8px 0 12px' }}>{course.title}</h1>
            <p style={{ color: 'rgba(148, 163, 184, 0.95)', lineHeight: 1.7 }}>{course.description || 'Aucune description disponible.'}</p>
            {trainer && <p style={{ marginTop: '16px' }}>Formateur : <strong>{trainer.name || trainer.fullName || trainer.email || 'Formateur'}</strong></p>}
            {user?.role === 'learner' && (
              <div style={{ marginTop: '20px' }}>
                {isEnrolled ? (
                  <Link to={`/dashboard?courseId=${courseId}`}>Continuer la formation</Link>
                ) : (
                  <button type="button" disabled>S'inscrire au cours</button>
                )}
              </div>
            )}
            {!user && <Link to="/login" style={{ display: 'inline-block', marginTop: '20px' }}>Connectez-vous pour vous inscrire</Link>}
          </header>

          <section className="card">
            <h2 style={{ fontSize: '20px', marginBottom: '14px' }}>Programme du cours</h2>
            {modules.length === 0 && <p>Aucun module n'est encore disponible.</p>}
            {modules.length > 0 && (
              <ol style={{ paddingLeft: '22px', display: 'grid', gap: '12px' }}>
                {modules.map((module, index) => (
                  <li key={module._id || module.id || index}>
                    <strong>{module.title || `Module ${index + 1}`}</strong>
                    {module.description && <p style={{ color: 'rgba(148, 163, 184, 0.9)', marginTop: '4px' }}>{module.description}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="card">
            <h2 style={{ fontSize: '20px', marginBottom: '10px' }}>Prérequis</h2>
            {prerequisites.length === 0 ? <p>Aucun prérequis indiqué.</p> : (
              <ul style={{ paddingLeft: '22px' }}>
                {prerequisites.map((item, index) => <li key={index}>{typeof item === 'string' ? item : item.title || item.name}</li>)}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  )
}

export default CourseDetailPage
