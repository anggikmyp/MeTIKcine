import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    if (logout) logout();
    navigate('/login');
  };

  // Menu Admin sesuai desain Figma IYOOO.png & rute App.jsx
  const adminMenus = [
    { label: 'Dashboard', to: '/admin', exact: true },
    { label: 'Daftar Obat', to: '/admin/medicines', exact: true },
    { label: 'Tambah Obat', to: '/admin/medicines?action=add', exact: false },
    { label: 'Detail Pengajuan', to: '/admin/transactions', exact: true },
    { label: 'Pengembalian', to: '/admin/transactions?tab=returns', exact: false },
    { label: 'Donasi', to: '/admin/donations', exact: true },
    { label: 'Data Mahasiswa', to: '/admin/users', exact: true },
  ];

  // Menu Mahasiswa sesuai rute App.jsx
  const studentMenus = [
    { label: 'Dashboard', to: '/dashboard', exact: true },
    { label: 'Daftar Obat', to: '/medicines', exact: true },
    { label: 'Riwayat Pengajuan', to: '/transactions', exact: true },
    { label: 'Donasi Obat', to: '/donations', exact: true },
  ];

  const isStudent = user?.role === 'mahasiswa';
  const menus = isStudent ? studentMenus : adminMenus;

  const checkMenuActive = (item) => {
    const currentFull = `${location.pathname}${location.search}`;
    if (item.to.includes('?')) {
      return currentFull === item.to;
    }
    if (item.exact) {
      return location.pathname === item.to && !location.search;
    }
    return location.pathname.startsWith(item.to);
  };

  return (
    <div
      style={{ fontFamily: "'Inter', sans-serif" }}
      className="min-h-screen w-full bg-white flex flex-col md:flex-row"
    >
      {/* Sidebar Kiri: Gradasi Biru ke Hijau Toska */}
      <aside
        className="w-full md:w-[270px] lg:w-[285px] shrink-0 flex flex-col justify-between py-10 px-7 text-white select-none"
        style={{
          background:
            'linear-gradient(180deg, #2563EB 0%, #3B82F6 48%, #86D5B0 100%)',
        }}
      >
        <div>
          {/* Lingkaran Avatar Profil Putih */}
          <div className="flex flex-col items-center mb-10">
            <Link
              to={isStudent ? '/dashboard' : '/admin/profile'}
              title={isStudent ? 'Dashboard' : 'Profil Saya'}
              className="h-[132px] w-[132px] rounded-full bg-white flex items-center justify-center shadow-sm hover:scale-[1.03] transition cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-[78px] w-[78px] text-[#2563EB]"
                fill="currentColor"
              >
                <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2.5c-3.34 0-10 1.68-10 5v2.5h20v-2.5c0-3.32-6.66-5-10-5z" />
              </svg>
            </Link>
          </div>

          {/* Daftar Menu Navigasi */}
          <nav className="flex flex-col space-y-2.5 pl-2">
            {menus.map((item) => {
              const active = checkMenuActive(item);
              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={`block w-fit rounded-lg px-4 py-2 text-[15px] font-bold transition ${
                    active
                      ? 'bg-white text-[#2563EB] shadow-sm'
                      : 'text-white hover:bg-white/15'
                  }`}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Tombol Logout Halus di Bawah Sidebar */}
        <div className="pt-8 pl-2">
          <button
            type="button"
            onClick={handleLogout}
            className="text-[13px] font-semibold text-white/85 hover:text-white hover:underline cursor-pointer"
          >
            Keluar / Logout
          </button>
        </div>
      </aside>

      {/* Area Konten Utama Kanan */}
      <main className="flex-1 bg-white px-6 sm:px-12 lg:px-14 py-10 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  );
}