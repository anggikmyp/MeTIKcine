import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const userData = await login({ email, password });
      if (userData?.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Login gagal. Periksa kembali email dan password Anda.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-white flex items-center justify-center overflow-hidden px-4">
      {/* Pendar cahaya biru & hijau lembut di belakang form sesuai Figma */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -z-0 h-[440px] w-[440px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 35% 35%, rgba(59, 130, 246, 0.35), rgba(74, 222, 128, 0.25) 60%, rgba(255, 255, 255, 0) 80%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[540px] flex flex-col items-center">
        {/* Logo MeTIKcine + Politeknik Negeri Jakarta */}
        <div className="flex flex-col items-center mb-10 select-none">
          <div className="flex items-center gap-2.5">
            {/* Ikon Kapsul & Tanda Plus */}
            <svg
              width="74"
              height="64"
              viewBox="0 0 84 72"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
            >
              {/* Kapsul miring */}
              <g transform="rotate(-38 38 36)">
                <rect
                  x="10"
                  y="21"
                  width="58"
                  height="28"
                  rx="14"
                  stroke="#1D63DC"
                  strokeWidth="6"
                  fill="white"
                />
                <path
                  d="M13 35C13 28.9249 17.9249 24 24 24H39V46H24C17.9249 46 13 41.0751 13 35Z"
                  fill="#1D63DC"
                />
              </g>
              {/* Titik gelembung kecil di atas */}
              <circle cx="39" cy="11" r="2.5" stroke="#1D63DC" strokeWidth="2" />
              {/* Tanda Plus medis di kanan bawah */}
              <path
                d="M54 34H62V42H70V50H62V58H54V50H46V42H54V34Z"
                fill="#1D63DC"
                stroke="white"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>

            <span className="text-[30px] sm:text-[34px] font-black tracking-wide text-[#1D63DC] leading-none">
              METIKCINE
            </span>
          </div>

          <p className="mt-1.5 text-[14px] sm:text-[15px] font-medium text-[#1D63DC]">
            Politeknik Negeri Jakarta
          </p>
        </div>

        {/* Pesan Error */}
        {error && (
          <div className="w-full mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600 text-center">
            {error}
          </div>
        )}

        {/* Form Login */}
        <form onSubmit={handleSubmit} className="w-full space-y-6">
          {/* Input Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-[17px] font-semibold text-gray-900 mb-2"
            >
              Email
            </label>
            <input
              id="email"
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Masukan Email Anda"
              className="w-full h-[54px] rounded-xl bg-white px-5 text-[15px] text-gray-800 placeholder-gray-400 shadow-[0_3px_14px_rgba(15,23,42,0.08)] border border-gray-100 focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
            />
          </div>

          {/* Input Password */}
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
                className="w-full h-[54px] rounded-xl bg-white pl-5 pr-12 text-[15px] text-gray-800 placeholder-gray-400 shadow-[0_3px_14px_rgba(15,23,42,0.08)] border border-gray-100 focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
              >
                {showPassword ? (
                  /* Ikon Mata Terbuka */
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
                  /* Ikon Mata Dicoret (sesuai default Figma) */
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

          {/* Tombol Login */}
          <div className="pt-4 flex flex-col items-center">
            <button
              type="submit"
              disabled={loading}
              className="w-full max-w-[330px] h-[50px] rounded-xl bg-[#1D63DC] hover:bg-[#1752B8] active:scale-[0.99] text-white text-[18px] font-bold shadow-[0_6px_18px_rgba(29,99,220,0.28)] transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Memproses...' : 'Login'}
            </button>

            <p className="mt-3.5 text-[13px] text-gray-500">
              Belum ada akun?{' '}
              <Link
                to="/register"
                className="font-bold text-[#1D63DC] hover:underline"
              >
                Daftar
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}