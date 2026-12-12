
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import MainLayout from './layouts/MainLayout';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Mahasiswa Pages
import StudentDashboard from './pages/mahasiswa/StudentDashboard';
import MedicinesPage from './pages/mahasiswa/MedicinesPage';
import TransactionsPage from './pages/mahasiswa/TransactionsPage';
import DonationsPage from './pages/mahasiswa/DonationsPage';
import HelpPage from './pages/mahasiswa/HelpPage';
import StudentProfilePage from './pages/mahasiswa/StudentProfilePage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminMedicinesPage from './pages/admin/AdminMedicinesPage';
import AdminTransactionsPage from './pages/admin/AdminTransactionsPage';
import AdminDonationsPage from './pages/admin/AdminDonationsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminProfilePage from './pages/admin/AdminProfilePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          {/* ROUTE PUBLIK */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login-mahasiswa" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* ROUTE MAHASISWA */}
          <Route element={<ProtectedRoute allowedRoles={['mahasiswa']} />}>
            <Route element={<MainLayout />}>

              <Route
                path="/dashboard"
                element={<StudentDashboard />}
              />

              <Route
                path="/transactions"
                element={<TransactionsPage />}
              />

              <Route
                path="/medicines"
                element={<MedicinesPage />}
              />

              <Route
                path="/donations"
                element={<DonationsPage />}
              />

              <Route
                path="/help"
                element={<HelpPage />}
              />

              <Route
                path="/profile"
                element={<StudentProfilePage />}
              />

            </Route>
          </Route>

          {/* ROUTE ADMIN */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<MainLayout />}>

              <Route
                path="/admin"
                element={<AdminDashboard />}
              />

              <Route
                path="/admin/medicines"
                element={<AdminMedicinesPage />}
              />

              <Route
                path="/admin/transactions"
                element={<AdminTransactionsPage />}
              />

              <Route
                path="/admin/donations"
                element={<AdminDonationsPage />}
              />

              <Route
                path="/admin/users"
                element={<AdminUsersPage />}
              />

              <Route
                path="/admin/profile"
                element={<AdminProfilePage />}
              />

            </Route>
          </Route>

          {/* FALLBACK */}
          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
