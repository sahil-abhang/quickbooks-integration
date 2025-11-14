import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { api } from '../services/api'

interface AuthContextType {
  companyId: string | null
  isAuthenticated: boolean
  setCompanyId: (id: string | null) => void
  connect: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [companyId, setCompanyId] = useState<string | null>(() => {
    return localStorage.getItem('companyId')
  })

  useEffect(() => {
    if (companyId) {
      localStorage.setItem('companyId', companyId)
    } else {
      localStorage.removeItem('companyId')
    }
  }, [companyId])

  const connect = () => {
    window.location.href = '/api/auth/connect'
  }

  return (
    <AuthContext.Provider value={{ companyId, isAuthenticated: !!companyId, setCompanyId, connect }}>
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

