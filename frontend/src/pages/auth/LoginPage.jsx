
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';

import { useAuth } from '../../context/AuthContext';
import logoMetikcine from '../../assets/LOGOMETIKCINE.png';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();

  // ======================================================
  // LOGIN EMAIL / NIM DAN PASSWORD
  // ======================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      const userData = await login({
        identifier: email,
        email,
        password,
      });

      if (userData?.role === 'admin') {
        navigate('/admin');
      } else if (userData?.role === 'mahasiswa') {
        navigate('/dashboard');
      } else {
        setError('Role akun tidak dikenali.');
      }
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          'Login gagal. Periksa kembali email/NIM dan password Anda.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ======================================================
  // LOGIN GOOGLE
  // ======================================================

  const handleGoogleSuccess = async (response) => {
    setError('');

    if (!response?.credential) {
      setError('Credential Google tidak ditemukan.');
      return;
    }

    setLoading(true);

    try {
      const userData = await googleLogin(response.credential);

      if (userData?.role === 'mahasiswa') {
        navigate('/dashboard');
      } else {
        setError('Login Google hanya diperbolehkan untuk mahasiswa.');
      }
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          'Login Google gagal. Pastikan menggunakan email mahasiswa PNJ yang sudah terdaftar.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{ fontFamily: "'Inter', sans-serif" }}
      className="relative min-h-screen w-full bg-white flex items-center justify-center overflow-hidden px-4 py-8"
    >
      {/* BACKGROUND */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -z-0 h-[460px] w-[460px] rounded-full opacity-65 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 38% 38%, rgba(59, 130, 246, 0.34), rgba(74, 222, 128, 0.28) 58%, rgba(255, 255, 255, 0) 80%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[540px] flex flex-col items-center">

        {/* LOGO */}
        <div className="flex flex-col items-center mb-10 select-none">
          <img
            src={logoMetikcine}
            alt="MeTIKcine Politeknik Negeri Jakarta"
            className="h-24 sm:h-28 w-auto object-contain"
          />

          <p className="mt-1 text-[16px] sm:text-[17px] font-medium text-[#1D63DC] tracking-tight">
            Politeknik Negeri Jakarta
          </p>
        </div>

        {/* ERROR */}
        {error && (
          <div className="w-full mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600 text-center">
            {error}
          </div>
        )}

        {/* FORM LOGIN */}
        <form onSubmit={handleSubmit} className="w-full space-y-6">

          {/* EMAIL / NIM */}
          <div>
            <label
              htmlFor="email"
              className="block text-[17px] font-semibold text-gray-900 mb-2"
            >
              Email atau NIM
            </label>

            <input
              id="email"
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Masukan Email atau NIM Anda"
              className="w-full h-[54px] rounded-xl bg-[#EAEAEA]/90 px-5 text-[15px] font-normal text-gray-800 placeholder-gray-500 shadow-[0_4px_12px_rgba(15,23,42,0.08)] border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
            />
          </div>

          {/* PASSWORD */}
          <div>
            <label
              htmlFor="password"
              className="block text-[17px] font-semibold text-gray-900 mb-2"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukan Password Disini"
                className="w-full h-[54px] rounded-xl bg-[#EAEAEA]/90 pl-5 pr-12 text-[15px] font-normal text-gray-800 placeholder-gray-500 shadow-[0_4px_12px_rgba(15,23,42,0.08)] border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? 'Sembunyikan password'
                    : 'Lihat password'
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

          {/* TOMBOL LOGIN */}
          <div className="pt-4 flex flex-col items-center">
            <button
              type="submit"
              disabled={loading}
              className="w-full max-w-[330px] h-[50px] rounded-xl bg-[#1D63DC] hover:bg-[#1752B8] active:scale-[0.99] text-white text-[18px] font-bold shadow-[0_6px_18px_rgba(29,99,220,0.28)] transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Memproses...' : 'Login'}
            </button>

            <p className="mt-3.5 text-[13px] font-normal text-gray-500">
              Belum ada akun?{' '}
              <Link
                to="/register"
                className="font-semibold text-gray-900 hover:underline"
              >
                Daftar
              </Link>
            </p>
          </div>
        </form>

        {/* PEMISAH */}
        <div className="w-full mt-7 mb-5 flex items-center gap-3">
          <div className="flex-1 h-px bg-gray-200" />

          <span className="text-sm text-gray-400">
            atau masuk dengan
          </span>

          <div className="flex-1 h-px bg-gray-200" />
        </div>

        {/* GOOGLE LOGIN */}
        <div className="w-full flex flex-col items-center">
          <div className="max-w-full">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => {
                setError(
                  'Gagal menghubungkan akun Google. Silakan coba lagi.'
                );
              }}
              theme="outline"
              size="large"
              text="continue_with"
              shape="rectangular"
              width="330"
            />
          </div>

          <p className="mt-3 text-xs text-gray-500 text-center">
            Khusus mahasiswa dengan email @mhsw.pnj.ac.id
          </p>
        </div>

      </div>
    </div>
  );
}
