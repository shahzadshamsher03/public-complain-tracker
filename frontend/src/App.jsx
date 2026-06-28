import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute, { PublicRoute } from './components/auth/ProtectedRoute';
import { DashboardLayout, userLinks, adminLinks } from './layouts/DashboardLayout';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import OtpPage from './pages/auth/OtpPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import UserDashboardPage from './pages/user/UserDashboardPage';
import CreateComplaintPage from './pages/user/CreateComplaintPage';
import ComplaintHistoryPage from './pages/user/ComplaintHistoryPage';
import ComplaintDetailsPage from './pages/user/ComplaintDetailsPage';
import NotificationsPage from './pages/user/NotificationsPage';
import ProfilePage from './pages/user/ProfilePage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminComplaintsPage from './pages/admin/AdminComplaintsPage';
import AdminComplaintDetailsPage from './pages/admin/AdminComplaintDetailsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminActivityLogsPage from './pages/admin/AdminActivityLogsPage';
import AdminTransferPage from './pages/admin/AdminTransferPage';
import AdminTransferHistoryPage from './pages/admin/AdminTransferHistoryPage';

function UserLayoutWrapper() {
  return (
    <DashboardLayout
      links={userLinks}
      title="Citizen Portal"
      subtitle="Public Complaint Tracker"
      notificationsPath="/dashboard/notifications"
    />
  );
}

function AdminLayoutWrapper() {
  return (
    <DashboardLayout
      links={adminLinks}
      title="Admin Portal"
      subtitle="Management Console"
      notificationsPath="/admin/notifications"
    />
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />

            <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
            <Route path="/verify-otp" element={<PublicRoute><OtpPage /></PublicRoute>} />
            <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />

            <Route path="/dashboard" element={<ProtectedRoute><UserLayoutWrapper /></ProtectedRoute>}>
              <Route index element={<UserDashboardPage />} />
              <Route path="complaints/new" element={<CreateComplaintPage />} />
              <Route path="complaints/:id" element={<ComplaintDetailsPage />} />
              <Route path="complaints" element={<ComplaintHistoryPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayoutWrapper /></ProtectedRoute>}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="complaints" element={<AdminComplaintsPage />} />
              <Route path="complaints/:id" element={<AdminComplaintDetailsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="transfer" element={<AdminTransferPage />} />
              <Route path="transfer-history" element={<AdminTransferHistoryPage />} />
              <Route path="activity-logs" element={<AdminActivityLogsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              borderRadius: '12px',
              background: 'var(--color-surface)',
              color: 'var(--color-text)',
              border: '1px solid var(--color-border)',
              boxShadow: 'var(--shadow-elevated)',
            },
          }}
        />
      </AuthProvider>
    </ThemeProvider>
  );
}
