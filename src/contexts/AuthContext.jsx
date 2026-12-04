import { createContext, useCallback, useEffect, useState } from 'react'

export const AuthContext = createContext(null)

const tokenStorageKey = 'edulearn-token'

function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenStorageKey))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadUser() {
      if (!token) {
        setUser(null)
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      try {
        let response = await fetch(`${import.meta.env.VITE_API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          },
          signal: controller.signal
        })

        if (response.status === 404) {
          response = await fetch(`${import.meta.env.VITE_API_URL}/profiles/me`, {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          })
        }

        if (response.status === 401) {
          sessionStorage.removeItem(tokenStorageKey)
          setToken(null)
          setUser(null)
          return
        }

        const data = await response.json()

        if (!response.ok) {
          setError(data.message || 'Impossible de vérifier la session.')
          setUser(null)
          return
        }

        setUser(data.data?.user || data.user || data.data)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError('Impossible de vérifier la session avec le serveur.')
          setUser(null)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadUser()

    return () => controller.abort()
  }, [token])

  const login = useCallback(async (email, password) => {
    setError('')

    const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Identifiants invalides.')
    }

    const newToken = data.data?.token || data.token

    if (!newToken) {
      throw new Error('Le serveur n’a pas renvoyé de token.')
    }

    sessionStorage.setItem(tokenStorageKey, newToken)
    setUser(null)
    setLoading(true)
    setToken(newToken)
  }, [])

  const logout = useCallback(() => {
    sessionStorage.removeItem(tokenStorageKey)
    setToken(null)
    setUser(null)
    setError('')
  }, [])

  const value = {
    user,
    token,
    login,
    logout,
    isAuthenticated: Boolean(user && token),
    loading,
    error
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
