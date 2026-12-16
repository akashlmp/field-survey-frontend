import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authApi, registerUnauthorizedHandler } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('fs_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => localStorage.getItem('fs_token'))
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('fs_token')))

  const logout = useCallback(() => {
    localStorage.removeItem('fs_token')
    localStorage.removeItem('fs_user')
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    registerUnauthorizedHandler(logout)
  }, [logout])

  useEffect(() => {
    let active = true
    if (!token) {
      setLoading(false)
      return
    }
    authApi
      .me()
      .then((profile) => {
        if (!active) return
        setUser(profile)
        localStorage.setItem('fs_user', JSON.stringify(profile))
      })
      .catch(() => {
        if (!active) return
        logout()
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token, logout])

  const login = useCallback((authResponse) => {
    localStorage.setItem('fs_token', authResponse.access_token)
    localStorage.setItem('fs_user', JSON.stringify(authResponse.user))
    setToken(authResponse.access_token)
    setUser(authResponse.user)
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
