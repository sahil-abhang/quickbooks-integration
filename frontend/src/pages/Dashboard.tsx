import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'
import { BarChart3, TrendingUp, DollarSign, Users, FileText, RefreshCw, ArrowRight } from 'lucide-react'

const reportTypes = [
  { type: 'ProfitAndLoss', name: 'Profit & Loss', icon: TrendingUp, color: 'bg-blue-500' },
  { type: 'BalanceSheet', name: 'Balance Sheet', icon: DollarSign, color: 'bg-green-500' },
  { type: 'CashFlow', name: 'Cash Flow', icon: RefreshCw, color: 'bg-purple-500' },
  { type: 'TrialBalance', name: 'Trial Balance', icon: BarChart3, color: 'bg-orange-500' },
  { type: 'CustomerSales', name: 'Customer Sales', icon: Users, color: 'bg-indigo-500' },
  { type: 'VendorExpenses', name: 'Vendor Expenses', icon: FileText, color: 'bg-red-500' },
]

export default function Dashboard() {
  const { isAuthenticated, connect } = useAuth()

  if (!isAuthenticated) {
    return (
      <div className="text-center py-16">
        <div className="max-w-2xl mx-auto">
          <BarChart3 className="h-16 w-16 text-primary-600 mx-auto mb-6" />
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            QuickBooks Online Integration
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Connect your QuickBooks Online account to access and manage your financial reports.
          </p>
          <button
            onClick={connect}
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 transition-colors shadow-sm"
          >
            Connect QuickBooks
            <ArrowRight className="ml-2 h-5 w-5" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-gray-600">View and manage your QuickBooks Online reports</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reportTypes.map((report) => {
          const Icon = report.icon
          return (
            <Link
              key={report.type}
              to={`/reports/${report.type}`}
              className="bg-white rounded-lg border border-gray-200 p-6 hover:border-primary-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`${report.color} p-3 rounded-lg`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <ArrowRight className="h-5 w-5 text-gray-400 group-hover:text-primary-600 transition-colors" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{report.name}</h3>
              <p className="text-sm text-gray-500">View detailed report data</p>
            </Link>
          )
        })}
      </div>

      <div className="mt-8">
        <Link
          to="/reports"
          className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
        >
          View All Reports
          <ArrowRight className="ml-2 h-4 w-4" />
        </Link>
      </div>
    </div>
  )
}

