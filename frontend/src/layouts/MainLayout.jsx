
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import whatsappIcon from '../assets/wa.png';
import igIcon from '../assets/ig.png';
import phoneIcon from '../assets/telephone.png';
import { API_ORIGIN } from '../services/api';

const resolveAvatarUrl = (avatar) => {
  if (!avatar || typeof avatar !== 'string') return null;

  if (
    avatar.startsWith('http://') ||
    avatar.startsWith('https://') ||
    avatar.startsWith('blob:')
  ) {
    return avatar;
  }

  return `${API_ORIGIN}${avatar.startsWith('/') ? '' : '/'}${avatar}`;
};

// Ikon profil ketika pengguna belum mengunggah foto.
const EmptyAvatar = ({ className = 'h-6 w-6' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.42 0-8 2.24-8 5v2h16v-2c0-2.76-3.58-5-8-5Z" />
  </svg>
);

export default function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const avatarUrl = resolveAvatarUrl(user?.avatar || user?.photo);

  const handleLogout = () => {
    setProfileMenuOpen(false);

    if (logout) logout();

    navigate('/login');
  };

  const handleProfile = () => {
    setProfileMenuOpen(false);

    navigate(user?.role === 'admin' ? '/admin/profile' : '/profile');
  };

  // MENU ADMIN
  const adminMenus = [
    { label: 'Dashboard', to: '/admin', exact: true },
    { label: 'Daftar Obat', to: '/admin/medicines', exact: true },
    { label: 'Detail Pengajuan', to: '/admin/transactions', exact: true },
    { label: 'Pengembalian', to: '/admin/transactions?tab=returns', exact: false },
    { label: 'Donasi', to: '/admin/donations', exact: true },
    { label: 'Data Mahasiswa', to: '/admin/users', exact: true },
  ];

  // MENU MAHASISWA
  const studentTopMenus = [
    { label: 'Dashboard', to: '/dashboard' },
    { label: 'Riwayat', to: '/transactions' },
    { label: 'Obat', to: '/medicines' },
    { label: 'Donasi', to: '/donations' },
    { label: 'Pusat Bantuan', to: '/help' },
  ];

  const isStudent = user?.role === 'mahasiswa';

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

  // ========================================
  // TAMPILAN MAHASISWA
  // ========================================
  if (isStudent) {
    const displayName = user?.name || user?.username || 'Mahasiswa';

    const displaySub = user?.prodi
      ? `Mahasiswa ${user.prodi}`
      : 'Mahasiswa Jurusan TIK';

    return (
      <div
        style={{ fontFamily: "'Inter', sans-serif" }}
        className="min-h-screen w-full bg-white flex flex-col justify-between"
      >
        {/* HEADER */}
        <header className="w-full bg-[#1D63DC] text-white shadow-sm sticky top-0 z-30">
          <div className="max-w-[1380px] mx-auto px-5 sm:px-10 h-[76px] flex items-center justify-between gap-4">
            <div className="flex items-center gap-6 lg:gap-12">
              <Link
                to="/dashboard"
                className="text-[22px] sm:text-[25px] font-bold tracking-tight text-white select-none"
              >
                MeTIKcine
              </Link>

              {/* NAVIGASI DESKTOP */}
              <nav className="hidden md:flex items-center gap-2 lg:gap-3">
                {studentTopMenus.map((item) => {
                  const isActive = location.pathname === item.to;

                  return (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      className={`px-4 lg:px-5 py-1.5 rounded-full text-[14px] lg:text-[15px] transition ${
                        isActive
                          ? 'bg-white text-[#1D63DC] font-semibold shadow-xs'
                          : 'text-white/95 font-medium hover:bg-white/15'
                      }`}
                    >
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {/* PROFIL MAHASISWA */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-3 text-right focus:outline-none cursor-pointer group"
              >
                <div className="hidden sm:block leading-tight">
                  <p className="text-[13px] font-semibold text-white group-hover:underline">
                    {displayName}
                  </p>

                  <p className="text-[10px] text-white/85 mt-0.5">
                    {displaySub}
                  </p>
                </div>

                <div className="h-10 w-10 rounded-full bg-white/20 border border-white/40 flex items-center justify-center overflow-hidden shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <EmptyAvatar className="h-6 w-6 text-white" />
                  )}
                </div>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2.5 w-52 rounded-xl bg-white shadow-lg border border-gray-100 py-2 text-gray-800 z-40">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-xs font-bold text-gray-900 truncate">
                      {displayName}
                    </p>

                    <p className="text-[11px] text-gray-500 truncate">
                      {user?.email || displaySub}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleProfile}
                    className="w-full flex items-center gap-3 text-left px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
                  >
                    <span>👤</span>
                    <span>Profil Saya</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 text-left px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer"
                  >
                    <span>↪</span>
                    <span>Keluar / Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* NAVIGASI MOBILE */}
          <nav className="flex md:hidden items-center justify-around border-t border-white/15 px-2 py-2 text-xs overflow-x-auto">
            {studentTopMenus.map((item) => {
              const isActive = location.pathname === item.to;

              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={`shrink-0 px-3 py-1.5 rounded-full transition ${
                    isActive
                      ? 'bg-white text-[#1D63DC] font-semibold'
                      : 'text-white/90'
                  }`}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </header>

        {/* KONTEN HALAMAN */}
        <main className="flex-1 w-full">
          <Outlet />
        </main>

        {/* FOOTER */}
        <footer
          className="w-full text-white pt-10 pb-6 px-6 sm:px-12 select-none"
          style={{
            background:
              'linear-gradient(90deg, #1D63DC 0%, #3E8AE8 48%, #98E6A6 100%)',
          }}
        >
          <div className="max-w-[1160px] mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4 pb-8">
              <div className="text-left">
                <span className="text-[22px] sm:text-[24px] font-bold tracking-tight">
                  MeTIKcine
                </span>
              </div>

              <div className="sm:text-center">
                <span className="text-[18px] sm:text-[21px] font-bold text-white whitespace-nowrap">
                  Saling Jaga Kesehatan Kampus
                </span>
              </div>

              <div className="flex items-center sm:justify-end gap-2">
                <a
                  href="https://wa.me/6286578962567"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="WhatsApp MeTIKcine"
                  className="h-9 w-9 rounded-full bg-white flex items-center justify-center shadow-xs hover:scale-105 transition"
                >
                  <img src={whatsappIcon} alt="WhatsApp" className="h-5 w-5 object-contain" />
                </a>

                <a
                  href="https://instagram.com/metikcine.id"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram MeTIKcine"
                  className="h-9 w-9 rounded-full bg-white flex items-center justify-center shadow-xs hover:scale-105 transition"
                >
                  <img src={igIcon} alt="Instagram" className="h-5 w-5 object-contain" />
                </a>

                <a
                  href="tel:086578962567"
                  aria-label="Telepon MeTIKcine"
                  className="h-9 w-9 rounded-full bg-white flex items-center justify-center shadow-xs hover:scale-105 transition"
                >
                  <img src={phoneIcon} alt="Telepon" className="h-5 w-5 object-contain" />
                </a>
              </div>
            </div>

            <div className="border-t border-white/75 pt-5 text-center">
              <p className="text-[12px] sm:text-[13px] font-medium text-white">
                © 2025 MeTIKcine. Semua hak dilindungi.
              </p>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // ========================================
  // TAMPILAN ADMIN
  // ========================================
  const adminName = user?.name || user?.username || 'Admin';
  const adminEmail = user?.email || 'Administrator';

  return (
    <div
      style={{ fontFamily: "'Inter', sans-serif" }}
      className="min-h-screen w-full bg-white flex flex-col md:flex-row"
    >
      <aside
        className="w-full md:w-[270px] lg:w-[285px] shrink-0 flex flex-col justify-between py-10 px-7 text-white select-none"
        style={{
          background:
            'linear-gradient(180deg, #2563EB 0%, #3B82F6 48%, #86D5B0 100%)',
        }}
      >
        <div>
          {/* PROFIL ADMIN + DROPDOWN */}
          <div className="flex flex-col items-center mb-10">
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="h-[132px] w-[132px] rounded-full bg-white/20 flex items-center justify-center shadow-sm hover:scale-[1.03] transition cursor-pointer overflow-hidden border-4 border-white/50 focus:outline-none"
                aria-label="Buka menu profil admin"
                aria-expanded={profileMenuOpen}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Profil Admin"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <EmptyAvatar className="h-16 w-16 text-white" />
                )}
              </button>

              {profileMenuOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-56 rounded-xl bg-white shadow-xl border border-gray-100 py-2 text-gray-800 z-50">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-bold text-gray-900 truncate">
                      {adminName}
                    </p>

                    <p className="text-xs text-gray-500 truncate">
                      {adminEmail}
                    </p>

                    <p className="text-[10px] text-blue-600 font-semibold mt-1">
                      Administrator
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleProfile}
                    className="w-full flex items-center gap-3 text-left px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
                  >
                    <span>👤</span>
                    <span>Profil Saya</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 text-left px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer"
                  >
                    <span>↪</span>
                    <span>Keluar / Logout</span>
                  </button>
                </div>
              )}
            </div>

            <p className="mt-4 text-sm font-bold text-white">
              {adminName}
            </p>

            <p className="mt-1 text-xs text-white/85">
              Administrator
            </p>
          </div>

          {/* NAVIGASI ADMIN */}
          <nav className="flex flex-col space-y-2.5 pl-2">
            {adminMenus.map((item) => {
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

        {/* LOGOUT SIDEBAR */}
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

      {/* KONTEN ADMIN */}
      <main className="flex-1 bg-white px-6 sm:px-12 lg:px-14 py-10 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  );
}
