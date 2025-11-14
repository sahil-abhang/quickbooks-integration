import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { CheckCircle, XCircle, Loader } from 'lucide-react'
import { api } from '../services/api'

export default function Callback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { setCompanyId } = useAuth()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code')
      const realmId = searchParams.get('realmId')
      const errorParam = searchParams.get('error')

      if (errorParam) {
        setStatus('error')
        setMessage(decodeURIComponent(errorParam))
        return
      }

      if (!code || !realmId) {
        // If we have realmId from redirect, the backend already processed it
        // Just store it and show success
        const realmIdFromRedirect = searchParams.get('realmId')
        if (realmIdFromRedirect) {
          setCompanyId(realmIdFromRedirect)
          setStatus('success')
          setMessage('Successfully connected to QuickBooks!')
          setTimeout(() => {
            navigate('/')
          }, 2000)
          return
        }
        setStatus('error')
        setMessage('Missing authorization code or company ID.')
        return
      }

      try {
        // If we received code and realmId directly from QBO (wrong redirect URI),
        // we need to exchange the code for tokens via the backend
        // Include the redirect URI that QBO actually used (frontend URL)
        const frontendUrl = window.location.origin;
        const response = await api.post('/auth/exchange', {
          code,
          realmId,
          redirectUri: `${frontendUrl}/callback`,
        })

        if (response.data.success) {
          setCompanyId(realmId)
          setStatus('success')
          setMessage('Successfully connected to QuickBooks!')
          
          setTimeout(() => {
            navigate('/')
          }, 2000)
        } else {
          setStatus('error')
          setMessage(response.data.error || 'Failed to complete connection.')
        }
      } catch (err: any) {
        setStatus('error')
        let errorMessage = err.response?.data?.error || err.message || 'Failed to complete connection. Please try again.'
        
        // Provide more helpful error messages for common issues
        if (err.response?.data?.error?.includes('redirect_uri') || err.response?.data?.error?.includes('Redirect URI')) {
          errorMessage = `Redirect URI mismatch. The redirect URI in Intuit Developer Portal must match exactly: ${window.location.origin}/callback. Please check your Intuit Developer Portal settings and ensure the redirect URI matches.`
        } else if (err.response?.status === 0 || err.message?.includes('Network Error')) {
          errorMessage = 'Unable to connect to the API server. Please ensure the backend service is running on http://localhost:3000'
        } else if (err.response?.data?.details) {
          errorMessage = `${errorMessage}\n\nDetails: ${JSON.stringify(err.response.data.details, null, 2)}`
        }
        
        setMessage(errorMessage)
      }
    }

    handleCallback()
  }, [searchParams, setCompanyId, navigate])

  return (
    <div className="max-w-md mx-auto text-center py-16">
      {status === 'loading' && (
        <>
          <Loader className="h-12 w-12 text-primary-600 mx-auto mb-4 animate-spin" />
          <p className="text-gray-600">Completing connection...</p>
        </>
      )}
      {status === 'success' && (
        <>
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Connected!</h2>
          <p className="text-gray-600">{message}</p>
        </>
      )}
      {status === 'error' && (
        <>
          <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Connection Failed</h2>
          <p className="text-gray-600 mb-4">{message}</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
          >
            Go to Dashboard
          </button>
        </>
      )}
    </div>
  )
}

