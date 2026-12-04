import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authService from '../../services/authService';
import logoMetikcine from '../../assets/LOGOMETIKCINE.png';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [nim, setNim] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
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

  return (
    <div
      style={{ fontFamily: "'Inter', sans-serif" }}
      className="relative min-h-screen w-full bg-white flex items-center justify-center overflow-hidden px-4 py-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -z-0 h-[480px] w-[480px] rounded-full opacity-65 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 38% 38%, rgba(59, 130, 246, 0.34), rgba(74, 222, 128, 0.28) 58%, rgba(255, 255, 255, 0) 80%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[540px] flex flex-col items-center">
        <div className="flex flex-col items-center mb-8 select-none">
          <img
            src={logoMetikcine}
            alt="MeTIKcine"
            className="h-24 sm:h-28 w-auto object-contain"
          />
        </div>

        {error && (
          <div className="w-full mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="w-full space-y-4">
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
              placeholder="Contoh: nama@mhsw.pnj.ac.id"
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
                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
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
  );
}