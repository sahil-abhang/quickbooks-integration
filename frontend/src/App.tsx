import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Connect from './pages/Connect'
import Callback from './pages/Callback'
import Reports from './pages/Reports'
import ReportDetail from './pages/ReportDetail'

function App() {
  return (
    <AuthProvider>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/connect" element={<Connect />} />
            <Route path="/callback" element={<Callback />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/reports/:type" element={<ReportDetail />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </Router>
    </AuthProvider>
  )
}

export default App

