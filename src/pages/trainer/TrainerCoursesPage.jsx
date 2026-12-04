import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useFetch from '../../hooks/useFetch'

function getCourses(data) {
  const courses = data?.data?.courses || data?.courses || data?.data
  return Array.isArray(courses) ? courses : []
}

function TrainerCoursesPage({ token, onLogout }) {
  const [refreshKey, setRefreshKey] = useState(0)
  const { data, loading, error, status } = useFetch(
    `${import.meta.env.VITE_API_URL}/courses`,
    token,
    refreshKey
  )
  const [courses, setCourses] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [editingId, setEditingId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [level, setLevel] = useState('beginner')
  const [duration, setDuration] = useState('10')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    if (data) setCourses(getCourses(data))
  }, [data])

  useEffect(() => {
    if (status === 401) onLogout()
  }, [status, onLogout])

  function resetForm() {
    setEditingId('')
    setTitle('')
    setDescription('')
    setCategory('')
    setLevel('beginner')
    setDuration('10')
    setFormError('')
  }

  function editCourse(course) {
    setEditingId(course._id || course.id)
    setTitle(course.title || '')
    setDescription(course.description || '')
    setCategory(course.category || '')
    setLevel(course.level || 'beginner')
    setDuration(String(course.estimatedDuration || 10))
    setFormError('')
  }

  async function saveCourse(event) {
    event.preventDefault()
    setFormError('')

    if (!title.trim() || !description.trim() || !category.trim()) {
      setFormError('Le titre, la description et la catégorie sont obligatoires.')
      return
    }

    setSaving(true)

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/courses${editingId ? `/${editingId}` : ''}`,
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            category: category.trim(),
            level,
            estimatedDuration: Number(duration)
          })
        }
      )
      const result = await response.json()

      if (response.status === 401) {
        onLogout()
        return
      }
      if (!response.ok) {
        setFormError(result.message || 'Impossible d’enregistrer le cours.')
        return
      }

      setRefreshKey((value) => value + 1)
      resetForm()
    } catch {
      setFormError('Impossible de contacter le serveur.')
    } finally {
      setSaving(false)
    }
  }

  async function changeCourseStatus(course, nextStatus) {
    const courseId = course._id || course.id
    setActionError('')

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/courses/${courseId}/${nextStatus}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` }
        }
      )
      const result = await response.json()

      if (response.status === 401) {
        onLogout()
        return
      }
      if (!response.ok) {
        setActionError(result.message || 'Impossible de changer le statut du cours.')
        return
      }

      setCourses((current) => current.map((item) => (
        (item._id || item.id) === courseId ? { ...item, status: nextStatus } : item
      )))
    } catch {
      setActionError('Impossible de contacter le serveur.')
    }
  }

  const visibleCourses = courses.filter((course) => (
    statusFilter === 'all' || course.status === statusFilter
  ))

  return (
    <main style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <header className="card">
        <h1 style={{ color: '#F8FAFC' }}>Mes cours</h1>
        <p>Créez vos cours, modifiez leurs informations et préparez leur contenu.</p>
      </header>

      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <h2>Liste des cours</h2>
          <label>
            Statut{' '}
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">Tous</option>
              <option value="draft">Brouillon</option>
              <option value="published">Publié</option>
              <option value="archived">Archivé</option>
            </select>
          </label>
        </div>

        {loading && <p>Chargement des cours...</p>}
        {error && <p role="alert" style={{ color: '#FCA5A5' }}>{error}</p>}
        {actionError && <p role="alert" style={{ color: '#FCA5A5' }}>{actionError}</p>}
        {!loading && !error && visibleCourses.length === 0 && <p>Aucun cours pour ce statut.</p>}

        <div style={{ display: 'grid', gap: '12px' }}>
          {visibleCourses.map((course) => {
            const courseId = course._id || course.id
            return (
              <article className="item-card" key={courseId}>
                <div style={{ flex: 1 }}>
                  <h3>{course.title}</h3>
                  <p>{course.category || 'Sans catégorie'} · {course.level || 'Niveau non précisé'} · {course.status || 'draft'}</p>
                </div>
                <button type="button" onClick={() => editCourse(course)}>Modifier</button>
                <Link to={`/trainer/courses/${courseId}/builder`}>Modules et ressources</Link>
                <Link to={`/trainer/courses/${courseId}/learners`}>Apprenants</Link>
                {course.status === 'published' ? (
                  <button type="button" onClick={() => changeCourseStatus(course, 'archived')}>Archiver</button>
                ) : (
                  <button type="button" onClick={() => changeCourseStatus(course, 'published')}>Publier</button>
                )}
              </article>
            )
          })}
        </div>
      </section>

      <section className="card">
        <h2>{editingId ? 'Modifier le cours' : 'Créer un cours'}</h2>
        <form onSubmit={saveCourse} style={{ display: 'grid', gap: '12px' }}>
          <label>Titre<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
          <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} required /></label>
          <label>Catégorie<input value={category} onChange={(event) => setCategory(event.target.value)} required /></label>
          <label>
            Niveau
            <select value={level} onChange={(event) => setLevel(event.target.value)}>
              <option value="beginner">Débutant</option>
              <option value="intermediate">Intermédiaire</option>
              <option value="advanced">Avancé</option>
            </select>
          </label>
          <label>Durée estimée (heures)<input type="number" min="1" value={duration} onChange={(event) => setDuration(event.target.value)} required /></label>
          {formError && <p role="alert" style={{ color: '#FCA5A5' }}>{formError}</p>}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="submit" disabled={saving}>{saving ? 'Enregistrement...' : editingId ? 'Enregistrer les modifications' : 'Créer le cours'}</button>
            {editingId && <button type="button" onClick={resetForm}>Annuler</button>}
          </div>
        </form>
      </section>
    </main>
  )
}

export default TrainerCoursesPage
