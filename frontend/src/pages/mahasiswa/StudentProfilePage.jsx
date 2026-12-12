
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const API_ORIGIN =
  import.meta.env.VITE_API_ORIGIN || 'http://localhost:3000';

const resolveAvatarUrl = (avatar) => {
  if (!avatar) return null;

  if (
    avatar.startsWith('blob:') ||
    avatar.startsWith('http://') ||
    avatar.startsWith('https://')
  ) {
    return avatar;
  }

  return `${API_ORIGIN}${avatar.startsWith('/') ? '' : '/'}${avatar}`;
};

export default function StudentProfilePage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: user?.name || user?.username || '',
    email: user?.email || '',
    phone: user?.phone || user?.no_telp || '',
    class_name: user?.class_name || user?.kelas || '',
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(
    resolveAvatarUrl(user?.avatar || user?.photo)
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;

    setFormData({
      name: user.name || user.username || '',
      email: user.email || '',
      phone: user.phone || user.no_telp || '',
      class_name: user.class_name || user.kelas || '',
    });

    setPhotoPreview(
      resolveAvatarUrl(user.avatar || user.photo)
    );
  }, [user]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Format foto harus JPG, PNG, WEBP, atau GIF.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran foto maksimal 2 MB.');
      return;
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setError('Nama tidak boleh kosong.');
      return;
    }

    if (!formData.email.trim()) {
      setError('Email tidak boleh kosong.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let response;

      if (photoFile) {
        const payload = new FormData();

        payload.append('name', formData.name.trim());
        payload.append('email', formData.email.trim());
        payload.append('phone', formData.phone.trim());
        payload.append('class_name', formData.class_name.trim());
        payload.append('avatar', photoFile);

        response = await api.put('/auth/profile', payload);
      } else {
        response = await api.put('/auth/profile', {
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          class_name: formData.class_name.trim(),
        });
      }

      const serverUser =
        response.data?.data?.user ||
        response.data?.user ||
        response.data?.data ||
        {};

      const mergedUser = {
        ...user,
        ...serverUser,
        name: serverUser.name || formData.name.trim(),
        email: serverUser.email || formData.email.trim(),
        phone: serverUser.phone ?? formData.phone.trim(),
        class_name:
          serverUser.class_name ?? formData.class_name.trim(),
        avatar:
          serverUser.avatar ??
          user?.avatar ??
          user?.photo ??
          null,
        role: serverUser.role || user?.role || 'mahasiswa',
      };

      localStorage.setItem('user', JSON.stringify(mergedUser));

      setUser(mergedUser);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      setPhotoFile(null);

      // Langsung kembali ke dashboard setelah berhasil menyimpan.
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const serverMessage =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Gagal memperbarui profil.';

      setError(
        `${serverMessage} (Status: ${err.response?.status ?? 'Network'})`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{ fontFamily: "'Inter', sans-serif" }}
      className="w-full"
    >
      <h1 className="text-[32px] sm:text-[36px] font-bold text-black mb-8">
        Profil Saya
      </h1>

      <div className="w-full rounded-2xl bg-white p-8 sm:p-11 border border-blue-100/80 shadow-[0_6px_28px_rgba(37,99,235,0.14)]">
        {error && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="flex flex-wrap items-center gap-7 sm:gap-9 mb-9">
            <div className="h-[130px] w-[130px] rounded-xl bg-[#DCDCDC] flex items-center justify-center shrink-0 overflow-hidden">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Foto Profil"
                  className="h-full w-full object-cover"
                  onError={() => setPhotoPreview(null)}
                />
              ) : (
                <span className="text-[13px] font-bold text-black">
                  FOTO
                </span>
              )}
            </div>

            <div className="flex flex-col items-start gap-3">
              <h2 className="text-[28px] sm:text-[32px] font-bold text-black leading-tight">
                {formData.name || 'Nama Mahasiswa'}
              </h2>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handlePhotoChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2.5 h-[40px] px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-bold shadow-sm transition cursor-pointer"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.3}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 15V4m0 0L8 8m4-4l4 4M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3"
                  />
                </svg>

                <span>Unggah Foto</span>
              </button>

              <p className="text-xs text-gray-500">
                JPG, PNG, WEBP, atau GIF. Maksimal 2 MB.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 mb-10">
            <div>
              <label
                htmlFor="student-profile-name"
                className="block text-[16px] font-bold text-black mb-2"
              >
                Nama
              </label>

              <input
                id="student-profile-name"
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    name: e.target.value,
                  }))
                }
                placeholder="Nama lengkap"
                required
                className="w-full h-[46px] rounded-xl bg-[#E5E7EB] px-4 text-[14px] font-medium text-gray-800 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition"
              />
            </div>

            <div>
              <label
                htmlFor="student-profile-email"
                className="block text-[16px] font-bold text-black mb-2"
              >
                Email
              </label>

              <input
                id="student-profile-email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }
                placeholder="nama@metikcine.pnj.ac.id"
                required
                className="w-full h-[46px] rounded-xl bg-[#E5E7EB] px-4 text-[14px] font-medium text-gray-800 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition"
              />
            </div>

            <div>
              <label
                htmlFor="student-profile-phone"
                className="block text-[16px] font-bold text-black mb-2"
              >
                No. Telepon
              </label>

              <input
                id="student-profile-phone"
                type="text"
                value={formData.phone}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    phone: e.target.value,
                  }))
                }
                placeholder="08xxxxxxxxxx"
                className="w-full h-[46px] rounded-xl bg-[#E5E7EB] px-4 text-[14px] font-medium text-gray-800 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition"
              />
            </div>

            <div>
              <label
                htmlFor="student-profile-class"
                className="block text-[16px] font-bold text-black mb-2"
              >
                Kelas
              </label>

              <input
                id="student-profile-class"
                type="text"
                value={formData.class_name}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    class_name: e.target.value,
                  }))
                }
                placeholder="Contoh: TI 2A"
                className="w-full h-[46px] rounded-xl bg-[#E5E7EB] px-4 text-[14px] font-medium text-gray-800 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-4">
            <button
              type="submit"
              disabled={loading}
              className="w-[124px] h-[44px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[14px] font-bold shadow-sm transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Menyimpan...' : 'Simpan'}
            </button>

            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              disabled={loading}
              className="w-[124px] h-[44px] rounded-xl bg-white hover:bg-blue-50 text-[#2563EB] text-[14px] font-bold border border-[#60A5FA] transition cursor-pointer"
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
