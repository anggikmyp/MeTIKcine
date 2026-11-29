import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks =
    user?.role === 'admin'
      ? [
          { to: '/admin', label: 'Dashboard' },
          { to: '/admin/medicines', label: 'Kelola Obat & Alat' },
          { to: '/admin/transactions', label: 'Transaksi' },
          { to: '/admin/donations', label: 'Verifikasi Donasi' },
          { to: '/admin/users', label: 'Data Mahasiswa' },
        ]
      : [
          { to: '/dashboard', label: 'Dashboard' },
          { to: '/medicines', label: 'Katalog P3K & Alat' },
          { to: '/transactions', label: 'Riwayat & Pengembalian' },
          { to: '/donations', label: 'Donasi Obat' },
        ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link
            to={user?.role === 'admin' ? '/admin' : '/dashboard'}
            className="text-xl font-bold text-teal-600 tracking-tight"
          >
            MeTIKcine
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/dashboard' || item.to === '/admin'}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-800 leading-none">
                {user?.name || 'Pengguna'}
              </p>
              <span className="text-xs text-teal-600 font-medium capitalize">
                {user?.role || 'mahasiswa'}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition"
            >
              Keluar
            </button>
          </div>
        </div>

        {/* Navigasi Mobile */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex gap-2 overflow-x-auto">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/dashboard' || item.to === '/admin'}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                  isActive ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </header>

      {/* Konten Halaman */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}