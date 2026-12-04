import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../hooks/useAuth'

function getList(responseData, key) {
  const list = responseData?.data?.[key] || responseData?.[key]
  return Array.isArray(list) ? list : []
}

function CoursePlayerPage() {
  const { courseId, moduleId } = useParams()
  const navigate = useNavigate()
  const { token, logout } = useAuth()
  const [selectedResourceId, setSelectedResourceId] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [completedResourceIds, setCompletedResourceIds] = useState([])
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState('')
  const [message, setMessage] = useState('')
  const apiUrl = import.meta.env.VITE_API_URL

  const { data: courseData } = useFetch(`${apiUrl}/courses/${courseId}`)
  const { data: modulesData } = useFetch(`${apiUrl}/courses/${courseId}/modules`)
  const { data: progressData, status: progressStatus, error: progressError } = useFetch(
    `${apiUrl}/progress/courses/${courseId}`,
    token,
    refreshKey
  )

  const course = courseData?.data?.course || courseData?.course || courseData?.data || {}
  const modules = useMemo(() => {
    return [...getList(modulesData, 'modules')].sort((first, second) => first.position - second.position)
  }, [modulesData])
  const progress = progressData?.data || {}
  const progressModules = Array.isArray(progress.modules) ? progress.modules : []
  const currentModule = modules.find((module) => (module._id || module.id) === moduleId)
  const currentProgress = progressModules.find((module) => (module.id || module._id) === moduleId)
  const moduleIndex = modules.findIndex((module) => (module._id || module.id) === moduleId)
  const isLocked = progressStatus === 403 || currentProgress?.status === 'locked' || (!currentProgress && moduleIndex > 0)
  const resourcesUrl = currentModule && !isLocked ? `${apiUrl}/modules/${moduleId}/resources` : ''
  const { data: resourcesData, loading: resourcesLoading, error: resourcesError } = useFetch(resourcesUrl, token)
  const resources = getList(resourcesData, 'resources').filter((resource) => resource.status === 'published')
  const selectedResource = resources.find((resource) => (resource._id || resource.id) === selectedResourceId)
  const viewUrl = selectedResourceId && !isLocked ? `${apiUrl}/progress/resources/${selectedResourceId}/view` : ''
  const { data: viewedResourceData, loading: resourceLoading, error: resourceError, status: resourceStatus } = useFetch(viewUrl, token)
  const resource = viewedResourceData?.data?.resource || viewedResourceData?.resource
  const completedFromServer = Array.isArray(progress.completedResources) ? progress.completedResources : []
  const resourceIsComplete = completedResourceIds.includes(selectedResourceId) || completedFromServer.includes(selectedResourceId)

  useEffect(() => {
    setSelectedResourceId('')
    setActionError('')
    setMessage('')
  }, [moduleId])

  useEffect(() => {
    if (!selectedResourceId && resources.length > 0 && !isLocked) {
      setSelectedResourceId(resources[0]._id || resources[0].id || '')
    }
  }, [resources, selectedResourceId, isLocked])

  useEffect(() => {
    if (progressStatus === 401 || resourceStatus === 401) logout()
  }, [progressStatus, resourceStatus, logout])

  function changeModule(module) {
    const nextModuleId = module._id || module.id
    navigate(`/learn/${courseId}/modules/${nextModuleId}`)
  }

  async function submitProgress(path, successMessage) {
    setActionLoading(true)
    setActionError('')
    setMessage('')

    try {
      const response = await fetch(`${apiUrl}${path}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
      const responseData = await response.json().catch(() => ({}))

      if (response.status === 401) {
        logout()
        return false
      }

      if (!response.ok) {
        setActionError(responseData.message || 'Impossible de mettre à jour la progression.')
        return false
      }

      const completedIds = responseData.data?.progress?.completedResources
      if (Array.isArray(completedIds)) setCompletedResourceIds(completedIds)
      setMessage(successMessage)
      setRefreshKey((value) => value + 1)
      return true
    } catch (requestError) {
      setActionError('Impossible de se connecter au serveur.')
      return false
    } finally {
      setActionLoading(false)
    }
  }

  async function completeResource() {
    const completed = await submitProgress(
      `/progress/resources/${selectedResourceId}/complete`,
      'Cette ressource est marquée comme terminée.'
    )

    if (completed) {
      setCompletedResourceIds((currentIds) => currentIds.includes(selectedResourceId)
        ? currentIds
        : [...currentIds, selectedResourceId])
    }
  }

  async function completeModule() {
    await submitProgress(`/progress/modules/${moduleId}/complete`, 'Module terminé. La progression a été mise à jour.')
  }

  const resourceContent = resource?.content
  const resourceUrl = resource?.url || resource?.fileUrl

  return (
    <main style={{ maxWidth: '1150px', margin: '0 auto' }}>
      <p style={{ margin: '12px 0 20px' }}><Link to={`/courses/${courseId}`}>← Retour au cours</Link></p>
      <header className="card">
        <p style={{ color: '#A5B4FC' }}>Espace d'apprentissage</p>
        <h1 style={{ color: '#F8FAFC', marginTop: '6px' }}>{course.title || 'Cours'}</h1>
        <p style={{ marginTop: '8px' }}>Progression : {Number(progress.percent || 0)}%</p>
        <progress value={Number(progress.percent || 0)} max="100" style={{ width: '100%', marginTop: '6px' }} />
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 300px) 1fr', gap: '18px', alignItems: 'start' }}>
        <aside className="card">
          <h2 style={{ fontSize: '18px', marginBottom: '12px' }}>Modules</h2>
          <div style={{ display: 'grid', gap: '8px' }}>
            {modules.map((module, index) => {
              const id = module._id || module.id
              const status = progressModules.find((item) => (item.id || item._id) === id)?.status || (index === 0 ? 'accessible' : 'locked')
              const locked = status === 'locked'

              return (
                <button
                  key={id}
                  type="button"
                  disabled={locked}
                  className={moduleId === id ? 'active' : ''}
                  onClick={() => changeModule(module)}
                  style={{ textAlign: 'left', opacity: locked ? 0.55 : 1 }}
                >
                  <span style={{ display: 'block' }}>{module.position || index + 1}. {module.title}</span>
                  <small>{locked ? 'Verrouillé' : status}</small>
                </button>
              )
            })}
          </div>
        </aside>

        <section className="card">
          {progressError && progressStatus !== 404 && <p role="alert" style={{ color: '#FCA5A5', marginBottom: '14px' }}>{progressError}</p>}
          {!currentModule && <p>Ce module est introuvable.</p>}
          {currentModule && isLocked && (
            <div role="alert">
              <h2 style={{ marginBottom: '8px' }}>{progressStatus === 403 ? 'Inscription nécessaire' : 'Module verrouillé'}</h2>
              <p>{progressStatus === 403 ? 'Inscrivez-vous au cours pour accéder aux ressources.' : 'Terminez le module précédent pour accéder à celui-ci.'}</p>
            </div>
          )}
          {currentModule && !isLocked && (
            <>
              <h2 style={{ fontSize: '22px', color: '#F8FAFC' }}>{currentModule.title}</h2>
              {currentModule.description && <p style={{ marginTop: '8px' }}>{currentModule.description}</p>}

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(170px, 240px) 1fr', gap: '18px', marginTop: '20px' }}>
                <nav aria-label="Ressources du module" style={{ display: 'grid', alignContent: 'start', gap: '8px' }}>
                  <h3>Ressources</h3>
                  {resourcesLoading && <p>Chargement des ressources...</p>}
                  {resourcesError && <p role="alert" style={{ color: '#FCA5A5' }}>{resourcesError}</p>}
                  {!resourcesLoading && resources.length === 0 && <p>Aucune ressource publiée.</p>}
                  {resources.map((item) => {
                    const id = item._id || item.id
                    return (
                      <button key={id} type="button" className={selectedResourceId === id ? 'active' : ''} onClick={() => setSelectedResourceId(id)}>
                        {item.position || ''} {item.title}
                      </button>
                    )
                  })}
                </nav>

                <article style={{ minHeight: '200px' }}>
                  {!selectedResource && <p>Choisissez une ressource pour la consulter.</p>}
                  {resourceLoading && <p>Ouverture de la ressource...</p>}
                  {resourceError && <p role="alert" style={{ color: '#FCA5A5' }}>{resourceError}</p>}
                  {resource && !resourceLoading && (
                    <>
                      <h3 style={{ marginBottom: '12px' }}>{resource.title}</h3>
                      {resourceContent && <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{resourceContent}</div>}
                      {resourceUrl && (resource.type === 'image' || resource.type === 'imageUrl') && (
                        <img src={resourceUrl} alt={resource.title} style={{ maxWidth: '100%', borderRadius: '10px' }} />
                      )}
                      {resourceUrl && resource.type === 'video' && (
                        <video controls src={resourceUrl} style={{ width: '100%' }}>Votre navigateur ne lit pas cette vidéo.</video>
                      )}
                      {resourceUrl && !['image', 'imageUrl', 'video'].includes(resource.type) && (
                        <p style={{ marginTop: '12px' }}><a href={resourceUrl} target="_blank" rel="noreferrer">Ouvrir ou télécharger la ressource</a></p>
                      )}
                      <button type="button" onClick={completeResource} disabled={actionLoading || resourceIsComplete} style={{ marginTop: '18px' }}>
                        {resourceIsComplete ? 'Ressource terminée' : 'Marquer la ressource comme terminée'}
                      </button>
                    </>
                  )}
                </article>
              </div>

              {actionError && <p role="alert" style={{ color: '#FCA5A5', marginTop: '16px' }}>{actionError}</p>}
              {message && <p role="status" style={{ color: '#86EFAC', marginTop: '16px' }}>{message}</p>}
              <button type="button" onClick={completeModule} disabled={actionLoading} style={{ marginTop: '18px' }}>
                {actionLoading ? 'Enregistrement...' : 'Marquer le module comme terminé'}
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  )
}

export default CoursePlayerPage
