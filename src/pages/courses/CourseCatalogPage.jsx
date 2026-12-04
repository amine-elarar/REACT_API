import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../hooks/useAuth'

function getCourses(responseData) {
  const result = responseData?.data?.courses || responseData?.courses || responseData?.data
  return Array.isArray(result) ? result : []
}

function CourseCatalogPage() {
  const { data, loading, error } = useFetch(`${import.meta.env.VITE_API_URL}/courses`)
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [level, setLevel] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const courses = useMemo(() => getCourses(data), [data])

  const categories = Array.from(new Set(courses.map((course) => course.category).filter(Boolean)))
  const levels = Array.from(new Set(courses.map((course) => course.level).filter(Boolean)))

  const visibleCourses = useMemo(() => {
    const filteredCourses = courses.filter((course) => {
      const searchText = search.trim().toLowerCase()
      const matchesSearch = !searchText ||
        `${course.title || ''} ${course.description || ''} ${course.category || ''}`.toLowerCase().includes(searchText)
      const matchesCategory = category === 'all' || course.category === category
      const matchesLevel = level === 'all' || course.level === level

      return matchesSearch && matchesCategory && matchesLevel
    })

    return filteredCourses.sort((first, second) => {
      if (sortBy === 'popular') {
        const firstCount = first.enrollmentCount || first.enrollmentsCount || first.popularity || 0
        const secondCount = second.enrollmentCount || second.enrollmentsCount || second.popularity || 0
        return Number(secondCount) - Number(firstCount)
      }

      return new Date(second.createdAt || 0).getTime() - new Date(first.createdAt || 0).getTime()
    })
  }, [courses, search, category, level, sortBy])

  return (
    <main style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <header className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '26px', color: '#F8FAFC' }}>Catalogue des formations</h1>
          <p style={{ color: 'rgba(148, 163, 184, 0.85)', marginTop: '6px' }}>Choisissez une formation et avancez à votre rythme.</p>
        </div>
        <Link to={user?.role === 'learner' ? '/dashboard' : user?.role === 'trainer' ? '/trainer/courses' : '/login'}>
          {user ? 'Mon espace' : 'Se connecter'}
        </Link>
      </header>

      <section className="card">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginBottom: '22px' }}>
          <div>
            <label htmlFor="courseSearch">Rechercher</label>
            <input id="courseSearch" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Titre ou description" />
          </div>
          <div>
            <label htmlFor="courseCategory">Catégorie</label>
            <select id="courseCategory" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">Toutes les catégories</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="courseLevel">Niveau</label>
            <select id="courseLevel" value={level} onChange={(event) => setLevel(event.target.value)}>
              <option value="all">Tous les niveaux</option>
              {levels.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="courseSort">Trier par</label>
            <select id="courseSort" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="newest">Plus récents</option>
              <option value="popular">Popularité</option>
            </select>
          </div>
        </div>

        {loading && <p>Chargement des formations...</p>}
        {error && <p role="alert" style={{ color: '#FCA5A5' }}>{error}</p>}
        {!loading && !error && visibleCourses.length === 0 && <p>Aucune formation trouvée.</p>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          {visibleCourses.map((course) => (
            <article key={course._id || course.id} className="item-card" style={{ display: 'block' }}>
              <p style={{ color: '#A5B4FC', fontSize: '13px' }}>{course.category || 'Formation'}</p>
              <h2 style={{ color: '#F8FAFC', fontSize: '18px', margin: '8px 0' }}>{course.title}</h2>
              <p style={{ color: 'rgba(148, 163, 184, 0.9)', minHeight: '42px' }}>{course.description || 'Découvrez le contenu de cette formation.'}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginTop: '16px' }}>
                <span className="badge">{course.level || 'Niveau non précisé'}</span>
                <Link to={`/courses/${course._id || course.id}`}>Voir le cours</Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

export default CourseCatalogPage
