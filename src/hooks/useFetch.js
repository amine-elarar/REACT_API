import { useEffect, useState } from 'react'

function useFetch(url, token = '', refreshKey = 0) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(url))
  const [error, setError] = useState('')
  const [status, setStatus] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadData() {
      if (!url) {
        setLoading(false)
        setData(null)
        setError('')
        setStatus(null)
        return
      }

      setLoading(true)
      setError('')
      setStatus(null)
      setData(null)

      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const response = await fetch(url, {
          headers,
          signal: controller.signal
        })
        setStatus(response.status)
        const responseData = await response.json()

        if (!response.ok) {
          const requestError = new Error(responseData.message || 'Impossible de charger les données.')
          requestError.status = response.status
          throw requestError
        }

        setData(responseData)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Impossible de se connecter au serveur.')
          setStatus(requestError.status || null)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadData()

    return () => controller.abort()
  }, [url, token, refreshKey])

  return { data, loading, error, status }
}

export default useFetch
