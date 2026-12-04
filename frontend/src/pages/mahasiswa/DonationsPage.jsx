import { useState, useEffect, useRef } from 'react';
import donasiService from '../../services/donasiService';
import { useAuth } from '../../context/AuthContext';

const DONATION_STEPS = [
  {
    number: '1',
    title: 'Isi Formulir & Upload foto',
    description:
      'Lengkapi nama lengkap, nama obat atau alat medis, tanggal kedaluwarsa, total unit, serta unggah foto kemasan obat yang akan didonasikan.',
  },
  {
    number: '2',
    title: 'Menunggu Disetujui Oleh MeTIKcine',
    description:
      'Tim admin kami akan meninjau detail serta foto pengajuan donasimu (maksimal 1x24 jam) untuk memastikan kelayakan pakai dan keamanan stok.',
  },
  {
    number: '3',
    title: 'Serah terima obat',
    description:
      'Setelah disetujui, serahkan obat atau alat medis ke posko layanan kesehatan Jurusan TIK agar langsung masuk ke katalog dan bermanfaat bagi mahasiswa.',
  },
];

export default function DonationsPage() {
  const { user } = useAuth();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const fileInputRef = useRef(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const [form, setForm] = useState({
    full_name: user?.name || '',
    medicine_name: '',
    expired_date: '',
    quantity: '',
  });

  useEffect(() => {
    if (user?.name && !form.full_name) {
      setForm((prev) => ({ ...prev, full_name: user.name }));
    }
  }, [user]);

  const fetchDonations = async () => {
    setLoading(true);
    try {
      const res = await donasiService.getAll();
      const list = res.donations || res.data || res;
      setDonations(Array.isArray(list) ? list : []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal memuat riwayat donasi.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!photoFile) {
      setFeedback({
        type: 'error',
        message: 'Silakan upload foto obat terlebih dahulu.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: '', message: '' });

    try {
      // Kirim sebagai FormData (jika backend memakai multer) dengan fallback JSON-compatible fields
      const formData = new FormData();
      formData.append('donor_name', form.full_name);
      formData.append('medicine_name', form.medicine_name);
      formData.append('type', 'sekali_pakai');
      formData.append('expired_date', form.expired_date);
      formData.append('quantity', Number(form.quantity));
      formData.append('notes', `Donatur: ${form.full_name}`);
      formData.append('image', photoFile);

      await donasiService.create(formData);

      setFeedback({
        type: 'success',
        message:
          'Pengajuan donasi berhasil dikirim! Silakan serahkan obat ke posko MeTIKcine untuk diverifikasi admin.',
      });
      setForm({
        full_name: user?.name || '',
        medicine_name: '',
        expired_date: '',
        quantity: '',
      });
      setPhotoFile(null);
      setPhotoPreview('');
      setShowForm(false);
      fetchDonations();
    } catch (err) {
      try {
        await donasiService.create({
          medicine_name: form.medicine_name,
          type: 'sekali_pakai',
          expired_date: form.expired_date,
          quantity: Number(form.quantity),
          notes: `Donatur: ${form.full_name} (Foto: ${photoFile.name})`,
        });

        setFeedback({
          type: 'success',
          message:
            'Pengajuan donasi berhasil dikirim! Silakan serahkan obat ke posko MeTIKcine untuk diverifikasi admin.',
        });
        setForm({
          full_name: user?.name || '',
          medicine_name: '',
          expired_date: '',
          quantity: '',
        });
        setPhotoFile(null);
        setPhotoPreview('');
        setShowForm(false);
        fetchDonations();
      } catch (fallbackErr) {
        setFeedback({
          type: 'error',
          message:
            fallbackErr.response?.data?.message ||
            err.response?.data?.message ||
            'Gagal mengirim pengajuan donasi.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Batalkan pengajuan donasi ini?')) return;
    setActionLoading(id);
    setFeedback({ type: '', message: '' });
    try {
      await donasiService.cancel(id);
      setFeedback({ type: 'success', message: 'Donasi berhasil dibatalkan.' });
      fetchDonations();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal membatalkan donasi.',
      });
    } finally {
      setActionLoading('');
    }
  };

  const statusBadge = (status = '') => {
    const s = status.toLowerCase();
    if (s.includes('pending') || s.includes('menunggu')) return 'bg-amber-100 text-amber-700';
    if (s.includes('verified') || s.includes('approved') || s.includes('diterima'))
      return 'bg-emerald-100 text-emerald-700';
    if (s.includes('cancel') || s.includes('reject') || s.includes('batal') || s.includes('tolak'))
      return 'bg-red-100 text-red-700';
    return 'bg-slate-100 text-slate-700';
  };

  if (showForm) {
    return (
      <div className="w-full bg-white">
        <div className="max-w-[1040px] mx-auto px-5 sm:px-10 pt-10 pb-20">
          {/* Tombol Kembali Halus */}
          <button
            type="button"
            onClick={() => {
              setShowForm(false);
              setFeedback({ type: '', message: '' });
            }}
            className="text-xs font-semibold text-[#2864D8] hover:underline mb-4 inline-flex items-center gap-1 cursor-pointer"
          >
            ← Kembali ke info donasi
          </button>

          {/* Judul Tengah */}
          <h1 className="text-center text-2xl sm:text-[28px] font-bold text-gray-950 tracking-tight">
            Formulir Donasi Obat
          </h1>

          {/* Notifikasi Error/Sukses */}
          {feedback.message && (
            <div
              className={`mt-6 max-w-3xl mx-auto p-3.5 rounded-xl text-sm border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-red-50 text-red-600 border-red-200'
              }`}
            >
              {feedback.message}
            </div>
          )}

          {/* Form 2 Kolom sesuai Figma */}
          <form onSubmit={handleSubmit} className="mt-10 sm:mt-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
              {/* Kolom Kiri: 4 Field Input */}
              <div className="md:col-span-7 space-y-5">
                <div>
                  <label className="block text-xs sm:text-[13px] font-semibold text-gray-900 mb-2">
                    Nama Lengkap <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="Masukkan nama lengkap"
                    className="w-full h-[42px] px-4 text-sm bg-[#EAF0FB] text-gray-900 placeholder:text-gray-400 rounded-xl border border-transparent focus:border-[#2864D8] focus:bg-white focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-xs sm:text-[13px] font-semibold text-gray-900 mb-2">
                    Nama Obat <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.medicine_name}
                    onChange={(e) => setForm({ ...form, medicine_name: e.target.value })}
                    placeholder="Contoh: Paracetamol 500mg"
                    className="w-full h-[42px] px-4 text-sm bg-[#EAF0FB] text-gray-900 placeholder:text-gray-400 rounded-xl border border-transparent focus:border-[#2864D8] focus:bg-white focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-xs sm:text-[13px] font-semibold text-gray-900 mb-2">
                    Tanggal Kadarluwasa <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={form.expired_date}
                    onChange={(e) => setForm({ ...form, expired_date: e.target.value })}
                    className="w-full h-[42px] px-4 text-sm bg-[#EAF0FB] text-gray-900 rounded-xl border border-transparent focus:border-[#2864D8] focus:bg-white focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-xs sm:text-[13px] font-semibold text-gray-900 mb-2">
                    Total Obat <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    placeholder="Contoh: 10"
                    className="w-full h-[42px] px-4 text-sm bg-[#EAF0FB] text-gray-900 placeholder:text-gray-400 rounded-xl border border-transparent focus:border-[#2864D8] focus:bg-white focus:outline-none transition"
                  />
                </div>
              </div>

              {/* Kolom Kanan: Upload Foto Obat */}
              <div className="md:col-span-5">
                <label className="block text-xs sm:text-[13px] font-semibold text-gray-900 mb-2">
                  Upload foto Obat <span className="text-red-500">*</span>
                </label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                  className="w-full aspect-square max-w-[330px] rounded-2xl bg-[#EAF0FB] hover:bg-[#DFE8F9] border-2 border-dashed border-transparent hover:border-[#2864D8]/40 flex flex-col items-center justify-center overflow-hidden cursor-pointer transition relative group"
                >
                  {photoPreview ? (
                    <>
                      <img
                        src={photoPreview}
                        alt="Preview Foto Obat"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                        <span className="px-3.5 py-1.5 rounded-lg bg-white text-xs font-semibold text-gray-900">
                          Ganti Foto
                        </span>
                      </div>
                    </>
                  ) : (
                    <svg
                      viewBox="0 0 64 64"
                      fill="none"
                      className="w-20 h-20 text-[#2864D8]"
                      aria-hidden="true"
                    >
                      <rect
                        x="10"
                        y="12"
                        width="38"
                        height="38"
                        rx="5"
                        stroke="currentColor"
                        strokeWidth="4.5"
                      />
                      <circle cx="22" cy="24" r="3.5" fill="currentColor" />
                      <path
                        d="M14 43L24 32L31 39L37 33L44 43"
                        stroke="currentColor"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="48" cy="48" r="11" fill="#EAF0FB" />
                      <path
                        d="M48 41V55M41 48H55"
                        stroke="currentColor"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </div>

                {photoFile && (
                  <p className="mt-2 text-xs text-gray-500 truncate max-w-[330px]">
                    File terpilih: {photoFile.name}
                  </p>
                )}
              </div>
            </div>

            {/* Tombol Submit Tengah */}
            <div className="mt-12 flex justify-center">
              <button
                type="submit"
                disabled={submitting}
                className="px-9 py-2.5 rounded-lg bg-[#2864D8] hover:bg-[#1E53BA] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold shadow-[0_6px_18px_rgba(40,100,216,0.24)] transition disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Mengajukan...' : 'Ajukan Donasi'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden bg-white">
      {/* Pendar cahaya biru & hijau lembut di latar belakang */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-24 h-[460px] w-[460px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(59, 130, 246, 0.28) 0%, rgba(255, 255, 255, 0) 75%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 top-1/3 h-[440px] w-[440px] rounded-full opacity-50 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(74, 222, 128, 0.26) 0%, rgba(255, 255, 255, 0) 75%)',
        }}
      />

      <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-10 pt-8 pb-20">
        {/* Hero Banner Donasi */}
        <section className="w-full h-[210px] sm:h-[260px] rounded-2xl bg-[#D9D9D9] p-6 sm:p-10 flex flex-col justify-end shadow-xs">
          <span className="inline-block w-fit mb-2 px-3.5 py-1 rounded-full bg-[#2864D8]/15 text-[#2864D8] text-xs font-semibold">
            Program Donasi Kampus
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            Berbagi Obat Layak Pakai untuk Sesama Mahasiswa TIK
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl">
            Salurkan obat P3K tersegel maupun alat kesehatan yang masih berfungsi baik untuk membantu kebutuhan darurat di lingkungan Jurusan TIK PNJ.
          </p>
        </section>

        {/* Notifikasi Sukses setelah submit form */}
        {feedback.message && (
          <div
            className={`mt-8 max-w-4xl mx-auto p-3.5 rounded-xl text-sm border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-red-50 text-red-600 border-red-200'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* 3 Langkah Mudah Berdonasi Obat */}
        <section className="mt-14 sm:mt-16">
          <h2 className="text-center text-2xl sm:text-[28px] font-bold text-gray-950 tracking-tight">
            3 Langkah Mudah Berdonasi Obat
          </h2>

          <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0">
            {DONATION_STEPS.map((step, index) => (
              <div
                key={step.number}
                className={`px-2 sm:px-8 ${
                  index > 0 ? 'md:border-l md:border-[#2864D8]/35' : ''
                }`}
              >
                <div className="h-9 w-9 rounded-full bg-[#2864D8] text-white font-bold text-sm flex items-center justify-center shadow-xs">
                  {step.number}
                </div>

                <h3 className="mt-5 text-[15px] sm:text-base font-bold text-gray-950 leading-snug max-w-[220px]">
                  {step.title}
                </h3>

                <p className="mt-3 text-xs sm:text-[13px] text-gray-500 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 sm:mt-14 flex justify-center">
            <button
              type="button"
              onClick={() => {
                setFeedback({ type: '', message: '' });
                setShowForm(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-8 py-3 rounded-lg bg-[#2864D8] hover:bg-[#1E53BA] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold shadow-[0_6px_18px_rgba(40,100,216,0.24)] transition cursor-pointer"
            >
              Mulai Berdonasi
            </button>
          </div>
        </section>

        {/* Riwayat Donasi Mahasiswa */}
        {!loading && donations.length > 0 && (
          <section className="mt-16 max-w-4xl mx-auto bg-white/95 rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Riwayat Pengajuan Donasi Saya</h3>
              <span className="text-xs text-gray-500">{donations.length} pengajuan</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/80 text-[11px] font-semibold text-gray-500 uppercase">
                    <th className="py-3 px-6">Item Donasi</th>
                    <th className="py-3 px-4">Jumlah</th>
                    <th className="py-3 px-4">Kedaluwarsa</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs sm:text-sm">
                  {donations.map((don) => {
                    const id = don.id || don._id;
                    const status = (don.status || '').toLowerCase();
                    const isPending = status === 'pending' || status === 'menunggu';
                    const expDate = don.expired_date || don.expiryDate;

                    return (
                      <tr key={id} className="hover:bg-gray-50/60">
                        <td className="py-3.5 px-6 font-semibold text-gray-900">
                          {don.medicine_name || don.medicineName || don.name}
                        </td>
                        <td className="py-3.5 px-4 text-gray-600">{don.quantity}</td>
                        <td className="py-3.5 px-4 text-gray-500">
                          {expDate ? new Date(expDate).toLocaleDateString('id-ID') : '-'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${statusBadge(
                              don.status
                            )}`}
                          >
                            {don.status || 'pending'}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          {isPending ? (
                            <button
                              type="button"
                              disabled={actionLoading === id}
                              onClick={() => handleCancel(id)}
                              className="px-3 py-1 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                            >
                              Batalkan
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}