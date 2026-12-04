import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import useFetch from '../../hooks/useFetch'

function getList(data, key) {
  const list = data?.data?.[key] || data?.[key] || data?.data
  return Array.isArray(list) ? list : []
}

function CourseBuilderPage() {
  const { courseId } = useParams()
  const { token, logout } = useAuth()
  const [moduleRefresh, setModuleRefresh] = useState(0)
  const [resourceRefresh, setResourceRefresh] = useState(0)
  const [modules, setModules] = useState([])
  const [selectedModuleId, setSelectedModuleId] = useState('')
  const [moduleTitle, setModuleTitle] = useState('')
  const [moduleDescription, setModuleDescription] = useState('')
  const [resourceTitle, setResourceTitle] = useState('')
  const [resourceDescription, setResourceDescription] = useState('')
  const [resourceType, setResourceType] = useState('link')
  const [resourceUrl, setResourceUrl] = useState('')
  const [resourceContent, setResourceContent] = useState('')
  const [resourceFile, setResourceFile] = useState(null)
  const [savingModule, setSavingModule] = useState(false)
  const [savingResource, setSavingResource] = useState(false)
  const [moduleError, setModuleError] = useState('')
  const [resourceError, setResourceError] = useState('')

  const { data: moduleData, loading, error, status } = useFetch(
    `${import.meta.env.VITE_API_URL}/courses/${courseId}/modules`,
    token,
    moduleRefresh
  )
  const selectedModule = modules.find((module) => (
    (module._id || module.id) === selectedModuleId
  )) || modules[0]
  const activeModuleId = selectedModule?._id || selectedModule?.id || ''
  const resourceUrlForModule = activeModuleId
    ? `${import.meta.env.VITE_API_URL}/modules/${activeModuleId}/resources`
    : ''
  const { data: resourceData, loading: resourcesLoading, error: resourcesError, status: resourceStatus } = useFetch(
    resourceUrlForModule,
    token,
    resourceRefresh
  )
  const [resources, setResources] = useState([])

  useEffect(() => {
    if (moduleData) {
      const orderedModules = getList(moduleData, 'modules').sort((first, second) => (
        Number(first.order || first.position || 0) - Number(second.order || second.position || 0)
      ))
      setModules(orderedModules)
      if (!orderedModules.some((module) => (module._id || module.id) === selectedModuleId)) {
        setSelectedModuleId(orderedModules[0]?._id || orderedModules[0]?.id || '')
      }
    }
  }, [moduleData, selectedModuleId])

  useEffect(() => {
    if (resourceData) setResources(getList(resourceData, 'resources'))
  }, [resourceData])

  useEffect(() => {
    if (status === 401 || resourceStatus === 401) logout()
  }, [status, resourceStatus, logout])

  async function saveModule(event) {
    event.preventDefault()
    setModuleError('')
    setSavingModule(true)

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/courses/${courseId}/modules`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: moduleTitle.trim(),
          description: moduleDescription.trim(),
          order: modules.length + 1
        })
      })
      const result = await response.json().catch(() => ({}))

      if (response.status === 401) {
        logout()
        return
      }
      if (!response.ok) {
        setModuleError(result.message || 'Impossible de créer le module.')
        return
      }

      setModuleTitle('')
      setModuleDescription('')
      setModuleRefresh((value) => value + 1)
    } catch {
      setModuleError('Impossible de contacter le serveur.')
    } finally {
      setSavingModule(false)
    }
  }

  async function moveModule(index, direction) {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= modules.length) return

    const reorderedModules = [...modules]
    const [movedModule] = reorderedModules.splice(index, 1)
    reorderedModules.splice(nextIndex, 0, movedModule)
    setModuleError('')

    try {
      for (let position = 0; position < reorderedModules.length; position += 1) {
        const module = reorderedModules[position]
        const moduleId = module._id || module.id
        const response = await fetch(`${import.meta.env.VITE_API_URL}/modules/${moduleId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ order: position + 1 })
        })

        if (response.status === 401) {
          logout()
          return
        }
        if (!response.ok) {
          const result = await response.json().catch(() => ({}))
          setModuleError(result.message || 'Impossible de réorganiser les modules.')
          return
        }
      }

      setModules(reorderedModules)
      setModuleRefresh((value) => value + 1)
    } catch {
      setModuleError('Impossible de contacter le serveur.')
    }
  }

  async function addResource(event) {
    event.preventDefault()
    setResourceError('')

    if (!activeModuleId) {
      setResourceError('Créez ou sélectionnez un module avant d’ajouter une ressource.')
      return
    }
    if (resourceType === 'file' && !resourceFile) {
      setResourceError('Choisissez un fichier à envoyer.')
      return
    }
    if (resourceType === 'article' && !resourceContent.trim()) {
      setResourceError('Le contenu de l’article est obligatoire.')
      return
    }
    if ((resourceType === 'link' || resourceType === 'video') && !resourceUrl.trim()) {
      setResourceError('Le lien de la ressource est obligatoire.')
      return
    }

    setSavingResource(true)

    try {
      const isFile = resourceType === 'file'
      const headers = { Authorization: `Bearer ${token}` }
      let body

      if (isFile) {
        body = new FormData()
        body.append('title', resourceTitle.trim())
        body.append('description', resourceDescription.trim())
        body.append('type', resourceType)
        body.append('file', resourceFile)
      } else {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify({
          title: resourceTitle.trim(),
          description: resourceDescription.trim(),
          type: resourceType,
          url: resourceUrl.trim(),
          content: resourceContent.trim()
        })
      }

      const response = await fetch(resourceUrlForModule, { method: 'POST', headers, body })
      const result = await response.json().catch(() => ({}))

      if (response.status === 401) {
        logout()
        return
      }
      if (!response.ok) {
        setResourceError(result.message || 'Impossible d’ajouter la ressource.')
        return
      }

      setResourceTitle('')
      setResourceDescription('')
      setResourceUrl('')
      setResourceContent('')
      setResourceFile(null)
      event.target.reset()
      setResourceRefresh((value) => value + 1)
    } catch {
      setResourceError('Impossible de contacter le serveur.')
    } finally {
      setSavingResource(false)
    }
  }

  return (
    <main style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <p style={{ margin: '12px 0 20px' }}><Link to="/trainer/courses">← Retour aux cours</Link></p>
      <header className="card">
        <h1 style={{ color: '#F8FAFC' }}>Modules et ressources</h1>
        <p>Ajoutez les modules dans l’ordre, puis ajoutez leurs ressources pédagogiques.</p>
      </header>

      <section className="card">
        <h2>Modules du cours</h2>
        {loading && <p>Chargement des modules...</p>}
        {error && <p role="alert" style={{ color: '#FCA5A5' }}>{error}</p>}
        {!loading && !error && modules.length === 0 && <p>Aucun module. Créez le premier ci-dessous.</p>}
        <ol style={{ display: 'grid', gap: '10px', paddingLeft: '24px' }}>
          {modules.map((module, index) => {
            const moduleId = module._id || module.id
            return (
              <li key={moduleId}>
                <article className="item-card" style={{ outline: activeModuleId === moduleId ? '1px solid #818CF8' : 'none' }}>
                  <button type="button" onClick={() => setSelectedModuleId(moduleId)}>
                    {module.title || `Module ${index + 1}`}
                  </button>
                  <span style={{ flex: 1 }}>{module.description}</span>
                  <button type="button" onClick={() => moveModule(index, -1)} disabled={index === 0}>↑</button>
                  <button type="button" onClick={() => moveModule(index, 1)} disabled={index === modules.length - 1}>↓</button>
                </article>
              </li>
            )
          })}
        </ol>
        {moduleError && <p role="alert" style={{ color: '#FCA5A5' }}>{moduleError}</p>}
      </section>

      <section className="card">
        <h2>Créer un module</h2>
        <form onSubmit={saveModule} style={{ display: 'grid', gap: '12px' }}>
          <label>Titre<input value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} required /></label>
          <label>Description<textarea value={moduleDescription} onChange={(event) => setModuleDescription(event.target.value)} /></label>
          <button type="submit" disabled={savingModule}>{savingModule ? 'Enregistrement...' : 'Ajouter le module'}</button>
        </form>
      </section>

      <section className="card">
        <h2>Ressources {selectedModule ? `— ${selectedModule.title}` : ''}</h2>
        {!selectedModule && <p>Sélectionnez un module pour consulter ses ressources.</p>}
        {selectedModule && resourcesLoading && <p>Chargement des ressources...</p>}
        {selectedModule && resourcesError && <p role="alert" style={{ color: '#FCA5A5' }}>{resourcesError}</p>}
        {selectedModule && !resourcesLoading && !resourcesError && resources.length === 0 && <p>Aucune ressource dans ce module.</p>}
        <ul style={{ paddingLeft: '22px' }}>
          {resources.map((resource, index) => (
            <li key={resource._id || resource.id || index}>
              <strong>{resource.title || `Ressource ${index + 1}`}</strong>
              {resource.url && <> — <a href={resource.url} target="_blank" rel="noreferrer">Ouvrir</a></>}
              {resource.description && <p>{resource.description}</p>}
            </li>
          ))}
        </ul>

        {selectedModule && (
          <form onSubmit={addResource} style={{ display: 'grid', gap: '12px', marginTop: '18px' }}>
            <h3>Ajouter une ressource</h3>
            <label>Titre<input value={resourceTitle} onChange={(event) => setResourceTitle(event.target.value)} required /></label>
            <label>Description<input value={resourceDescription} onChange={(event) => setResourceDescription(event.target.value)} /></label>
            <label>
              Type
              <select value={resourceType} onChange={(event) => setResourceType(event.target.value)}>
                <option value="link">Lien</option>
                <option value="video">Vidéo</option>
                <option value="article">Article</option>
                <option value="file">Fichier</option>
              </select>
            </label>
            {resourceType === 'file' && (
              <label>Fichier<input type="file" onChange={(event) => setResourceFile(event.target.files?.[0] || null)} required /></label>
            )}
            {(resourceType === 'link' || resourceType === 'video') && (
              <label>Adresse du lien<input type="url" value={resourceUrl} onChange={(event) => setResourceUrl(event.target.value)} required /></label>
            )}
            {resourceType === 'article' && (
              <label>Contenu<textarea value={resourceContent} onChange={(event) => setResourceContent(event.target.value)} required /></label>
            )}
            {resourceError && <p role="alert" style={{ color: '#FCA5A5' }}>{resourceError}</p>}
            <button type="submit" disabled={savingResource}>{savingResource ? 'Envoi...' : 'Ajouter la ressource'}</button>
          </form>
        )}
      </section>
    </main>
  )
}

export default CourseBuilderPage
