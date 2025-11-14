import { useEffect, useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { reportsApi, ReportData } from '../services/api'
import { ArrowLeft, Calendar, Loader, RefreshCw } from 'lucide-react'

export default function ReportDetail() {
  const { type } = useParams<{ type: string }>()
  const [searchParams] = useSearchParams()
  const { isAuthenticated } = useAuth()
  const [report, setReport] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const date = searchParams.get('date')

  useEffect(() => {
    if (isAuthenticated && type) {
      loadReport()
    }
  }, [isAuthenticated, type, date])

  const loadReport = async () => {
    if (!type) return
    
    try {
      setLoading(true)
      setError(null)
      const data = await reportsApi.get(type, date || undefined)
      setReport(data)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-600">Please connect your QuickBooks account first.</p>
      </div>
    )
  }

  const formatReportType = (type: string) => {
    return type.replace(/([A-Z])/g, ' $1').trim()
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const renderReportData = (data: any, depth = 0): JSX.Element => {
    if (data === null || data === undefined) {
      return <span className="text-gray-400">N/A</span>
    }

    if (typeof data === 'string' || typeof data === 'number' || typeof data === 'boolean') {
      return <span>{String(data)}</span>
    }

    if (Array.isArray(data)) {
      return (
        <div className={depth > 0 ? 'ml-4' : ''}>
          {data.map((item, index) => (
            <div key={index} className="mb-2">
              {renderReportData(item, depth + 1)}
            </div>
          ))}
        </div>
      )
    }

    if (typeof data === 'object') {
      return (
        <div className={depth > 0 ? 'ml-4 border-l-2 border-gray-200 pl-4' : ''}>
          {Object.entries(data).map(([key, value]) => (
            <div key={key} className="mb-3">
              <div className="font-semibold text-gray-700 mb-1">
                {key.replace(/([A-Z])/g, ' $1').trim()}
              </div>
              <div className="text-gray-600">
                {renderReportData(value, depth + 1)}
              </div>
            </div>
          ))}
        </div>
      )
    }

    return <span>{String(data)}</span>
  }

  return (
    <div>
      <div className="mb-6">
        <Link
          to="/reports"
          className="inline-flex items-center text-sm text-gray-600 hover:text-primary-600 mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Reports
        </Link>
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {type ? formatReportType(type) : 'Report'}
            </h1>
            {report && (
              <div className="flex items-center text-gray-600">
                <Calendar className="h-4 w-4 mr-2" />
                {formatDate(report.reportDate)}
              </div>
            )}
          </div>
          <button
            onClick={loadReport}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-16">
          <Loader className="h-8 w-8 text-primary-600 mx-auto animate-spin" />
          <p className="text-gray-600 mt-4">Loading report...</p>
        </div>
      ) : report ? (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
          <div className="mb-4 pb-4 border-b border-gray-200">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Report ID:</span>
                <span className="ml-2 text-gray-900">{report.id}</span>
              </div>
              <div>
                <span className="text-gray-500">Company ID:</span>
                <span className="ml-2 text-gray-900">{report.companyId}</span>
              </div>
              <div>
                <span className="text-gray-500">Created:</span>
                <span className="ml-2 text-gray-900">{formatDate(report.createdAt)}</span>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <div className="text-sm">
              {renderReportData(report.data)}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-gray-50 rounded-lg border border-gray-200">
          <p className="text-gray-600">Report not found. Please sync reports first.</p>
        </div>
      )}
    </div>
  )
}

