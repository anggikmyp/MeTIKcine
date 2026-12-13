
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import authService from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import maskotAdmin from '../../assets/Maskot.png';

function MascotPanel() {
  return (
    <div
      className="relative w-full lg:w-[34%] min-h-[380px] lg:min-h-screen flex flex-col items-center justify-center py-12 px-6 text-white select-none overflow-hidden shrink-0"
      style={{
        background:
          'linear-gradient(180deg, #1E5CD9 0%, #4C8CD4 52%, #7CC9A8 100%)',
      }}
    >
      <div className="relative flex flex-col items-center justify-center w-full max-w-[453px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[28rem] h-[28rem] sm:w-[34rem] sm:h-[34rem] rounded-full blur-2xl opacity-95"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 253, 224, 0.96) 0%, rgba(254, 240, 138, 0.52) 40%, rgba(255, 255, 255, 0.16) 64%, rgba(255, 255, 255, 0) 80%)',
          }}
        />

        <svg
          viewBox="0 0 420 175"
          className="relative z-20 w-[330px] sm:w-[400px] h-auto -mb-32 overflow-visible drop-shadow-[0_3px_10px_rgba(15,23,42,0.22)]"
          aria-label="Hi! User"
        >
          <defs>
            <path
              id="hiUserArc"
              d="M 28,155 A 192,135 0 0,1 392,155"
              fill="none"
            />
          </defs>

          <text
            fill="#FFFFFF"
            fontFamily="'Inter', sans-serif"
            fontSize="48"
            fontWeight="700"
            letterSpacing="0"
          >
            <textPath
              href="#hiUserArc"
              startOffset="41%"
              textAnchor="middle"
            >
              Hi! User
            </textPath>
          </text>
        </svg>

        <img
          src={maskotAdmin}
          alt="Maskot MeTIKcine"
          className="relative z-10 w-[26rem] h-[26rem] sm:w-[453px] sm:h-[453px] max-w-full object-contain drop-shadow-[0_0_26px_rgba(255,251,200,0.85)]"
        />
      </div>
    </div>
  );
}

export default function RegisterPage() {
  const [role, setRole] = useState('mahasiswa');

  // State Mahasiswa
  const [name, setName] = useState('');
  const [nim, setNim] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // State Admin
  const [adminUsername, setAdminUsername] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [gender, setGender] = useState('Male');

  // State Umum
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // State Registrasi Google
  const [googleCredential, setGoogleCredential] = useState('');
  const [googleProfile, setGoogleProfile] = useState(null);

  const { googleRegister } = useAuth();
  const navigate = useNavigate();

  const getGoogleProfile = (credential) => {
    try {
      const payload = credential.split('.')[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/');

      const decoded = decodeURIComponent(
        Array.from(atob(payload), (char) =>
          '%' + char.charCodeAt(0).toString(16).padStart(2, '0')
        ).join('')
      );

      return JSON.parse(decoded);
    } catch {
      return null;
    }
  };

  const handleGoogleRegisterSuccess = (response) => {
    const credential = response?.credential;

    if (!credential) {
      setError('Gagal mendapatkan data akun Google.');
      return;
    }

    const profile = getGoogleProfile(credential);

    if (!profile?.email) {
      setError('Gagal membaca informasi akun Google.');
      return;
    }

    if (!profile.email.toLowerCase().endsWith('@stu.pnj.ac.id')) {
      setError('Gunakan email kampus dengan domain @stu.pnj.ac.id.');
      return;
    }

    setGoogleCredential(credential);
    setGoogleProfile({
      name: profile.name || '',
      email: profile.email,
    });

    setName(profile.name || '');
    setEmail(profile.email);
    setError('');
  };

  const handleGoogleRegisterSubmit = async (e) => {
    e.preventDefault();

    if (!googleCredential || !googleProfile) {
      setError('Silakan pilih akun Google terlebih dahulu.');
      return;
    }

    if (!nim.trim()) {
      setError('NIM wajib diisi.');
      return;
    }

    if (!/^\d{8,12}$/.test(nim.trim())) {
      setError('NIM harus terdiri dari 8 sampai 12 angka.');
      return;
    }

    if (!phone.trim()) {
      setError('Nomor HP wajib diisi.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await googleRegister(googleCredential, {
        nim: nim.trim(),
        phone: phone.trim(),
      });

      navigate('/dashboard');
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          'Registrasi Google gagal. Silakan coba kembali.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancelGoogleRegister = () => {
    setGoogleCredential('');
    setGoogleProfile(null);
    setError('');
    setNim('');
    setPhone('');
    setName('');
    setEmail('');
  };

  const handleSwitchRole = (targetRole) => {
    setRole(targetRole);
    setError('');
    setShowPassword(false);
    setGoogleCredential('');
    setGoogleProfile(null);
  };

  // Registrasi Mahasiswa Manual
  const handleMahasiswaSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await authService.register({
        name,
        nim,
        phone,
        email,
        password,
      });

      navigate('/login');
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          'Registrasi gagal. Periksa kembali data yang Anda masukkan.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Registrasi Admin
  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const autoNim = String(
        Math.floor(1000000000 + Math.random() * 9000000000)
      );

      await authService.register({
        name: adminUsername,
        nim: autoNim,
        email: adminEmail,
        password: adminPassword,
        phone: adminPhone,
        gender,
        role: 'admin',
      });

      navigate('/login');
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          'Registrasi admin gagal. Periksa kembali data yang Anda masukkan.'
      );
    } finally {
      setLoading(false);
    }
  };

  const RoleSwitchBar = () => (
    <div className="inline-flex rounded-full bg-gray-100 p-1 shadow-inner border border-gray-200">
      <button
        type="button"
        onClick={() => handleSwitchRole('mahasiswa')}
        className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
          role === 'mahasiswa'
            ? 'bg-[#1D63DC] text-white shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        Daftar sebagai Mahasiswa
      </button>

      <button
        type="button"
        onClick={() => handleSwitchRole('admin')}
        className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
          role === 'admin'
            ? 'bg-[#1D63DC] text-white shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        Daftar sebagai Admin
      </button>
    </div>
  );

  // =========================================================
  // TAMPILAN REGISTRASI ADMIN
  // =========================================================

  if (role === 'admin') {
    return (
      <div
        style={{ fontFamily: "'Inter', sans-serif" }}
        className="min-h-screen w-full bg-white flex flex-col lg:flex-row"
      >
        <MascotPanel />

        <div className="flex-1 flex flex-col justify-center px-6 sm:px-14 lg:px-20 py-10">
          <div className="w-full max-w-[660px] mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">
                Registrasi
              </h2>

              <RoleSwitchBar />
            </div>

            {error && (
              <div className="w-full mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleAdminSubmit} className="space-y-6">
              <div>
                <label
                  htmlFor="adminUsername"
                  className="block text-[16px] font-bold text-gray-900 mb-2"
                >
                  Username
                </label>

                <input
                  id="adminUsername"
                  type="text"
                  required
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  placeholder="Masukan Username Admin"
                  className="w-full h-[46px] rounded-xl bg-[#DCDCDC] px-4 text-[15px] text-gray-800 placeholder-gray-500 focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/30 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="adminEmail"
                  className="block text-[16px] font-bold text-gray-900 mb-2"
                >
                  Email
                </label>

                <input
                  id="adminEmail"
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="Contoh: admin.rio@mhsw.pnj.ac.id"
                  className="w-full h-[46px] rounded-xl bg-[#DCDCDC] px-4 text-[15px] text-gray-800 placeholder-gray-500 focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/30 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="adminPassword"
                    className="block text-[16px] font-bold text-gray-900 mb-2"
                  >
                    Password
                  </label>

                  <div className="relative">
                    <input
                      id="adminPassword"
                      type={showPassword ? 'text' : 'password'}
                      minLength={8}
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      className="w-full h-[46px] rounded-xl bg-[#DCDCDC] pl-4 pr-11 text-[15px] text-gray-800 placeholder-gray-500 focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/30 transition"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? 'Sembunyikan password'
                          : 'Lihat password'
                      }
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-700 hover:text-gray-900 focus:outline-none cursor-pointer"
                    >
                      {showPassword ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.8}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          />
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.8}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="adminPhone"
                    className="block text-[16px] font-bold text-gray-900 mb-2"
                  >
                    No Telp
                  </label>

                  <input
                    id="adminPhone"
                    type="tel"
                    required
                    value={adminPhone}
                    onChange={(e) => setAdminPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full h-[46px] rounded-xl bg-[#DCDCDC] px-4 text-[15px] text-gray-800 placeholder-gray-500 focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/30 transition"
                  />
                </div>
              </div>

              <div>
                <span className="block text-[16px] font-bold text-gray-900 mb-3">
                  Gender
                </span>

                <div className="flex items-center gap-10">
                  {['Male', 'Female'].map((item) => (
                    <label
                      key={item}
                      className="inline-flex items-center gap-3 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={gender === item}
                        onChange={() => setGender(item)}
                        className="sr-only"
                      />

                      <span
                        className={`w-7 h-7 rounded-md shadow-sm flex items-center justify-center transition ${
                          gender === item
                            ? 'bg-[#1D63DC] text-white'
                            : 'bg-[#DCDCDC]'
                        }`}
                      >
                        {gender === item && (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 00-1.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </span>

                      <span className="text-[15px] font-medium text-gray-900">
                        {item}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-[13px] text-gray-500">
                  Sudah Memiliki Akun?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-gray-900 hover:underline"
                  >
                    Login
                  </Link>
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-[175px] h-[48px] rounded-xl bg-[#2557D6] hover:bg-[#1D48B8] active:scale-[0.99] text-white text-[16px] font-bold shadow-[0_6px_16px_rgba(37,87,214,0.28)] transition disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'Memproses...' : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // TAMPILAN REGISTRASI MAHASISWA
  // =========================================================

  return (
    <div
      style={{ fontFamily: "'Inter', sans-serif" }}
      className="min-h-screen w-full bg-white flex flex-col lg:flex-row"
    >
      <MascotPanel />

      <div className="flex-1 flex flex-col justify-center px-6 sm:px-10 lg:px-14 xl:px-16 py-10">
        <div className="w-full max-w-[760px] mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">
              Registrasi
            </h2>

            <RoleSwitchBar />
          </div>

          {error && (
            <div className="w-full mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* REGISTRASI GOOGLE */}
          <div className="w-full flex flex-col items-center mb-5">
            {!googleProfile ? (
              <>
                <p className="text-sm text-gray-600 mb-3 text-center">
                  Daftar lebih cepat menggunakan akun Google kampus
                </p>

                <GoogleLogin
                  onSuccess={handleGoogleRegisterSuccess}
                  onError={() =>
                    setError('Gagal menghubungkan akun Google.')
                  }
                  theme="outline"
                  size="large"
                  text="continue_with"
                  shape="rectangular"
                  width="330"
                />

                <p className="text-xs text-gray-500 mt-2">
                  Gunakan email kampus @stu.pnj.ac.id
                </p>
              </>
            ) : (
              <form
                onSubmit={handleGoogleRegisterSubmit}
                className="w-full space-y-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-5"
              >
                <div className="text-center mb-3">
                  <h3 className="font-bold text-gray-900">
                    Lengkapi Registrasi Google
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Nama dan email diambil dari akun Google.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                    Nama Lengkap
                  </label>

                  <input
                    type="text"
                    value={googleProfile.name}
                    readOnly
                    className="w-full h-[48px] rounded-xl bg-gray-100 px-4 text-sm text-gray-700 border border-gray-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                    Email Kampus
                  </label>

                  <input
                    type="email"
                    value={googleProfile.email}
                    readOnly
                    className="w-full h-[48px] rounded-xl bg-gray-100 px-4 text-sm text-gray-700 border border-gray-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                    NIM
                  </label>

                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    minLength={8}
                    maxLength={12}
                    value={nim}
                    onChange={(e) => setNim(e.target.value)}
                    placeholder="Contoh: 2507431082"
                    className="w-full h-[48px] rounded-xl bg-white px-4 text-sm text-gray-800 border border-gray-200 focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                    No. WhatsApp / HP
                  </label>

                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full h-[48px] rounded-xl bg-white px-4 text-sm text-gray-800 border border-gray-200 focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[48px] rounded-xl bg-[#1D63DC] hover:bg-[#1752B8] text-white font-bold transition disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'MEMPROSES...' : 'DAFTAR DENGAN GOOGLE'}
                </button>

                <button
                  type="button"
                  onClick={handleCancelGoogleRegister}
                  disabled={loading}
                  className="w-full text-sm text-gray-600 hover:text-gray-900 font-semibold py-2"
                >
                  Pilih akun Google lain
                </button>
              </form>
            )}
          </div>

          <div className="w-full flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400 text-center">
              ATAU DAFTAR DENGAN EMAIL
            </span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* REGISTRASI MANUAL MAHASISWA */}
          <form onSubmit={handleMahasiswaSubmit} className="w-full space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block text-[16px] font-semibold text-gray-900 mb-1.5"
              >
                Nama Lengkap
              </label>

              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Masukan Nama Lengkap Anda"
                className="w-full h-[50px] rounded-xl bg-[#EAEAEA]/90 px-5 text-[15px] text-gray-800 placeholder-gray-500 shadow-[0_4px_12px_rgba(15,23,42,0.08)] border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="nim"
                  className="block text-[16px] font-semibold text-gray-900 mb-1.5"
                >
                  NIM
                </label>

                <input
                  id="nim"
                  type="text"
                  inputMode="numeric"
                  required
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  placeholder="Contoh: 2507431082"
                  className="w-full h-[50px] rounded-xl bg-[#EAEAEA]/90 px-5 text-[15px] text-gray-800 placeholder-gray-500 shadow-[0_4px_12px_rgba(15,23,42,0.08)] border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-[16px] font-semibold text-gray-900 mb-1.5"
                >
                  No. WhatsApp / HP
                </label>

                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full h-[50px] rounded-xl bg-[#EAEAEA]/90 px-5 text-[15px] text-gray-800 placeholder-gray-500 shadow-[0_4px_12px_rgba(15,23,42,0.08)] border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-[16px] font-semibold text-gray-900 mb-1.5"
              >
                Email Kampus
              </label>

              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Contoh: nama@stu.pnj.ac.id"
                className="w-full h-[50px] rounded-xl bg-[#EAEAEA]/90 px-5 text-[15px] text-gray-800 placeholder-gray-500 shadow-[0_4px_12px_rgba(15,23,42,0.08)] border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-[16px] font-semibold text-gray-900 mb-1.5"
              >
                Password (minimal 8 karakter)
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full h-[50px] rounded-xl bg-[#EAEAEA]/90 pl-5 pr-12 text-[15px] text-gray-800 placeholder-gray-500 shadow-[0_4px_12px_rgba(15,23,42,0.08)] border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Sembunyikan password' : 'Lihat password'
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-800 focus:outline-none cursor-pointer"
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.8}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.8}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-3 flex flex-col items-center">
              <button
                type="submit"
                disabled={loading}
                className="w-full max-w-[330px] h-[50px] rounded-xl bg-[#1D63DC] hover:bg-[#1752B8] active:scale-[0.99] text-white text-[18px] font-bold tracking-wide shadow-[0_6px_18px_rgba(29,99,220,0.28)] transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'MEMPROSES...' : 'REGISTER'}
              </button>

              <p className="mt-3.5 text-[13px] font-normal text-gray-500">
                Sudah Memiliki Akun?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-gray-900 hover:underline"
                >
                  Login
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
