import { useContext } from 'react'
import { AuthContext } from '../contexts/AuthContext'

export function useAuth() {
  const auth = useContext(AuthContext)

  if (!auth) {
    throw new Error('useAuth doit être utilisé dans AuthProvider.')
  }

  return auth
}

export default useAuth
