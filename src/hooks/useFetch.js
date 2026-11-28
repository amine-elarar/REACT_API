import { useEffect, useState } from 'react'

function useFetch(url, token = '') {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(url))
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadData() {
      if (!url) {
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const response = await fetch(url, {
          headers,
          signal: controller.signal
        })
        const responseData = await response.json()

        if (!response.ok) {
          throw new Error(responseData.message || 'Impossible de charger les données.')
        }

        setData(responseData)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Impossible de se connecter au serveur.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadData()

    return () => controller.abort()
  }, [url, token])

  return { data, loading, error }
}

export default useFetch
