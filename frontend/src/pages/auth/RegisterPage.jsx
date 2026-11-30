import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authService from '../../services/authService';
import heroMascot from '../../assets/hero.png';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    no_telp: '',
    gender: 'Male',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authService.register({
        ...formData,
        name: formData.username,
      });
      navigate('/login');
    } catch (err) {
      setError(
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
      className="min-h-screen w-full bg-white flex flex-col md:flex-row overflow-hidden"
    >
      {/* Panel Kiri: Gradasi Biru ke Hijau Toska + MeTIKcine + Maskot */}
      <div
        className="w-full md:w-[33%] min-h-[260px] md:min-h-screen flex flex-col items-center justify-between py-12 px-6 text-white select-none"
        style={{
          background:
            'linear-gradient(180deg, #1D63DC 0%, #3B82F6 52%, #74C6B1 100%)',
        }}
      >
        <h1 className="text-[36px] lg:text-[44px] font-bold tracking-normal mt-2 leading-tight">
          MeTIKcine
        </h1>

        <div className="my-auto flex flex-col items-center justify-center py-6">
          <img
            src={heroMascot}
            alt="Maskot MeTIKcine"
            className="w-44 sm:w-52 md:w-60 lg:w-64 h-auto object-contain drop-shadow-md"
          />
        </div>

        <div className="h-4" />
      </div>

      {/* Panel Kanan: Form Registrasi */}
      <div className="flex-1 bg-white flex items-center justify-center px-6 sm:px-14 lg:px-24 py-12">
        <div className="w-full max-w-[680px]">
          <h2 className="text-[32px] sm:text-[36px] font-bold text-black mb-8 tracking-normal">
            Registrasi
          </h2>

          {error && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Username */}
            <div className="pl-0 sm:pl-4">
              <label
                htmlFor="username"
                className="block text-[15px] font-bold text-black mb-2"
              >
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={formData.username}
                onChange={handleChange}
                className="w-full h-[44px] rounded-lg bg-[#E0E0E0] px-4 text-[14px] font-normal text-gray-800 border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
              />
            </div>

            {/* Email */}
            <div className="pl-0 sm:pl-4">
              <label
                htmlFor="email"
                className="block text-[15px] font-bold text-black mb-2"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full h-[44px] rounded-lg bg-[#E0E0E0] px-4 text-[14px] font-normal text-gray-800 border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
              />
            </div>

            {/* Password & No Telp */}
            <div className="pl-0 sm:pl-4 grid grid-cols-1 sm:grid-cols-12 gap-6">
              <div className="sm:col-span-6">
                <label
                  htmlFor="password"
                  className="block text-[15px] font-bold text-black mb-2"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full h-[44px] rounded-lg bg-[#E0E0E0] pl-4 pr-11 text-[14px] font-normal text-gray-800 border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-700 hover:text-black focus:outline-none"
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

              <div className="sm:col-span-5 sm:col-start-8">
                <label
                  htmlFor="no_telp"
                  className="block text-[15px] font-bold text-black mb-2"
                >
                  No Telp
                </label>
                <input
                  id="no_telp"
                  name="no_telp"
                  type="tel"
                  required
                  value={formData.no_telp}
                  onChange={handleChange}
                  className="w-full h-[44px] rounded-lg bg-[#E0E0E0] px-4 text-[14px] font-normal text-gray-800 border border-transparent focus:bg-white focus:border-[#1D63DC] focus:outline-none focus:ring-2 focus:ring-[#1D63DC]/20 transition"
                />
              </div>
            </div>

            {/* Gender */}
            <div className="pl-0 sm:pl-4 pt-1">
              <span className="block text-[15px] font-bold text-black mb-3">
                Gender
              </span>
              <div className="flex items-center gap-12">
                {['Male', 'Female'].map((option) => {
                  const isSelected = formData.gender === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, gender: option }))
                      }
                      className="inline-flex items-center gap-3.5 cursor-pointer select-none focus:outline-none"
                    >
                      <span
                        className={`h-7 w-7 rounded-md shadow-inner flex items-center justify-center transition ${
                          isSelected
                            ? 'bg-[#1D63DC] text-white'
                            : 'bg-[#E0E0E0] hover:bg-gray-300'
                        }`}
                      >
                        {isSelected && (
                          <svg
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={3}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        )}
                      </span>
                      <span className="text-[15px] font-medium text-gray-900">
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Baris Bawah: Link Login & Tombol Submit di Kanan Bawah */}
            <div className="pl-0 sm:pl-4 pt-8 flex items-center justify-between">
              <p className="text-[13px] font-normal text-gray-500">
                Sudah punya akun?{' '}
                <Link
                  to="/login"
                  className="font-bold text-[#1D63DC] hover:underline"
                >
                  Login
                </Link>
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-[156px] h-[46px] rounded-xl bg-[#1D63DC] hover:bg-[#1752B8] active:scale-[0.99] text-white text-[15px] font-bold shadow-[0_4px_14px_rgba(29,99,220,0.28)] transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Memproses...' : 'Login'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}