import { useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'

export default function Connect() {
  const { connect } = useAuth()

  useEffect(() => {
    connect()
  }, [connect])

  return (
    <div className="text-center py-16">
      <div className="max-w-md mx-auto">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Redirecting to QuickBooks...</p>
      </div>
    </div>
  )
}

