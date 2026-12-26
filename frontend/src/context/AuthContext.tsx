import React, { createContext, useContext, useState, useEffect } from 'react'
import { authAPI } from '../api/client'
import { User } from '../types'

interface AuthContextType {
  user: User | null
  token: string | null
  login: (data: any) => Promise<void>
  register: (data: any) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token)
      loadUser()
    } else {
      localStorage.removeItem('token')
      setUser(null)
      setIsLoading(false)
    }
  }, [token])

  const loadUser = async () => {
    try {
      const { data } = await authAPI.getMe()
      setUser(data)
    } catch (error) {
      console.error('Failed to load user', error)
      setToken(null)
    } finally {
      setIsLoading(false)
    }
  }

  const login = async (credentials: any) => {
    const { data } = await authAPI.login(credentials)
    setToken(data.access_token)
  }

  const register = async (userData: any) => {
    const { data } = await authAPI.register(userData)
    // assuming register returns token or we login after register. Let's assume it returns token or we redirect to login
    if (data.access_token) {
      setToken(data.access_token)
    }
  }

  const logout = () => {
    setToken(null)
  }

  return (
    <AuthContext.Provider value={{
      user,
      token,
      login,
      register,
      logout,
      isAuthenticated: !!user,
      isLoading
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
