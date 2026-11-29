import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Rute Mahasiswa (sementara placeholder) */}
          <Route element={<ProtectedRoute allowedRoles={['mahasiswa']} />}>
            <Route path="/dashboard" element={<div className="p-8 font-bold">Dashboard Mahasiswa (Segera Hadir)</div>} />
          </Route>

          {/* Rute Admin (sementara placeholder) */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<div className="p-8 font-bold">Dashboard Admin (Segera Hadir)</div>} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}