
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import transaksiService from '../../services/transaksiService';

import foto1Img from '../../assets/foto1.png';
import foto2Img from '../../assets/foto2.png';
import foto3Img from '../../assets/foto3.png';
import foto4Img from '../../assets/foto4.png';
import foto5Img from '../../assets/foto5.JPG';

const BANNER_SLIDES = [
  [
    {
      id: 1,
      image: foto1Img,
      title: 'Layanan P3K Gratis Mahasiswa TIK',
      subtitle:
        'Akses obat pertolongan pertama dan alat kesehatan kampus dengan cepat.',
    },
    {
      id: 2,
      image: foto2Img,
      title: 'Peminjaman Alat Kesehatan Praktis',
      subtitle:
        'Pinjam termometer, tensimeter, dan perlengkapan medis kegiatan himpunan.',
    },
  ],
  [
    {
      id: 3,
      image: foto2Img,
      title: 'Peminjaman Alat Kesehatan Praktis',
      subtitle:
        'Pinjam termometer, tensimeter, dan perlengkapan medis kegiatan himpunan.',
    },
    {
      id: 4,
      image: foto3Img,
      title: 'Donasi Obat Layak Pakai',
      subtitle:
        'Berbagi stok obat tersegel untuk membantu sesama mahasiswa PNJ.',
    },
  ],
  [
    {
      id: 5,
      image: foto3Img,
      title: 'Donasi Obat Layak Pakai',
      subtitle:
        'Berbagi stok obat tersegel untuk membantu sesama mahasiswa PNJ.',
    },
    {
      id: 6,
      image: foto4Img,
      title: 'Pantau Status Pengajuan Real-Time',
      subtitle:
        'Cek riwayat pengambilan obat dan jadwal pengembalian alat kapan saja.',
    },
  ],
  [
    {
      id: 7,
      image: foto4Img,
      title: 'Pantau Status Pengajuan Real-Time',
      subtitle:
        'Cek riwayat pengambilan obat dan jadwal pengembalian alat kapan saja.',
    },
    {
      id: 8,
      image: foto5Img,
      title: 'Kesiapsiagaan Kesehatan Kampus',
      subtitle:
        'Dukungan medis cepat untuk aktivitas perkuliahan dan acara mahasiswa.',
    },
  ],
  [
    {
      id: 9,
      image: foto5Img,
      title: 'Kesiapsiagaan Kesehatan Kampus',
      subtitle:
        'Dukungan medis cepat untuk aktivitas perkuliahan dan acara mahasiswa.',
    },
    {
      id: 10,
      image: foto1Img,
      title: 'MeTIKcine Politeknik Negeri Jakarta',
      subtitle:
        'Solusi digital layanan P3K dan donasi obat mahasiswa Jurusan TIK.',
    },
  ],
];

const FEATURE_CARDS = [
  {
    id: 1,
    image: foto3Img,
    title: 'Ambil Obat P3K',
    desc: 'Permintaan obat ringan untuk kebutuhan darurat di kampus.',
    to: '/medicines',
  },
  {
    id: 2,
    image: foto4Img,
    title: 'Pinjam Alat Medis',
    desc: 'Peminjaman alat kesehatan untuk mahasiswa maupun kepanitiaan.',
    to: '/medicines',
  },
  {
    id: 3,
    image: foto5Img,
    title: 'Donasi Obat',
    desc: 'Salurkan obat berlebih yang masih tersegel dan layak guna.',
    to: '/donations',
  },
];

const STATUS_CONFIG = {
  menunggu: {
    label: 'Menunggu Verifikasi Admin',
    color: 'bg-amber-100 text-amber-700',
    icon: '⏳',
    description:
      'Pengajuan berhasil dikirim. Silakan tunggu admin memeriksa pengajuan kamu.',
  },
  disetujui: {
    label: 'Pengajuan Disetujui',
    color: 'bg-emerald-100 text-emerald-700',
    icon: '✓',
    description:
      'Admin sudah menyetujui pengajuan kamu.',
  },
  ditolak: {
    label: 'Pengajuan Ditolak',
    color: 'bg-red-100 text-red-700',
    icon: '✕',
    description:
      'Admin menolak pengajuan kamu. Periksa catatan admin.',
  },
  diserahkan: {
    label: 'Sudah Diserahkan',
    color: 'bg-blue-100 text-blue-700',
    icon: '✓',
    description:
      'Obat atau alat sudah diserahkan kepada kamu.',
  },
  dikembalikan: {
    label: 'Sudah Dikembalikan',
    color: 'bg-emerald-100 text-emerald-700',
    icon: '✓',
    description:
      'Pengembalian alat sudah selesai.',
  },
  dibatalkan: {
    label: 'Pengajuan Dibatalkan',
    color: 'bg-slate-100 text-slate-600',
    icon: '—',
    description:
      'Pengajuan ini sudah dibatalkan.',
  },
};

function getTransactionList(response) {
  const payload = response?.data ?? response;

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.transactions)) return payload.transactions;
  if (Array.isArray(payload?.items)) return payload.items;

  return [];
}

export default function StudentDashboard() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchDashboard = async () => {
      try {
        const res = await transaksiService.getAll();
        const list = getTransactionList(res);

        if (mounted) {
          setRecentTransactions(list);
        }
      } catch (err) {
        console.error('Gagal mengambil pengajuan:', err);
      } finally {
        if (mounted) {
          setDashboardLoading(false);
        }
      }
    };

    fetchDashboard();

    const interval = setInterval(fetchDashboard, 15000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const currentBanners =
    BANNER_SLIDES[activeSlide] || BANNER_SLIDES[0];

  const pendingCount = recentTransactions.filter(
    (item) => item.status === 'menunggu'
  ).length;

  return (
    <div className="relative w-full overflow-hidden bg-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/3 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[520px] w-[520px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 38% 42%, rgba(59, 130, 246, 0.28), rgba(74, 222, 128, 0.24) 58%, rgba(255, 255, 255, 0) 80%)',
        }}
      />

      <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-10 pt-8 pb-16">
        {/* Banner */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="relative md:col-span-5 h-[195px] sm:h-[225px] rounded-2xl overflow-hidden shadow-xs transition-all">
              <img
                src={currentBanners[0].image}
                alt={currentBanners[0].title}
                className="absolute inset-0 w-full h-full object-cover object-center scale-[1.06]"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

              <div className="relative z-10 h-full p-6 sm:p-7 flex flex-col justify-end">
                <span className="inline-block w-fit mb-2 px-3 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-white text-xs font-semibold">
                  Info Layanan
                </span>

                <h2 className="text-lg sm:text-xl font-bold text-white leading-snug">
                  {currentBanners[0].title}
                </h2>

                <p className="text-xs sm:text-sm text-white/85 mt-1 line-clamp-2">
                  {currentBanners[0].subtitle}
                </p>
              </div>
            </div>

            <div className="relative md:col-span-7 h-[195px] sm:h-[225px] rounded-2xl overflow-hidden shadow-xs transition-all">
              <img
                src={currentBanners[1].image}
                alt={currentBanners[1].title}
                className="absolute inset-0 w-full h-full object-cover object-center scale-[1.06]"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

              <div className="relative z-10 h-full p-6 sm:p-7 flex flex-col justify-end">
                <span className="inline-block w-fit mb-2 px-3 py-0.5 rounded-full bg-emerald-500/80 text-white text-xs font-semibold">
                  MeTIKcine PNJ
                </span>

                <h2 className="text-lg sm:text-xl font-bold text-white leading-snug">
                  {currentBanners[1].title}
                </h2>

                <p className="text-xs sm:text-sm text-white/85 mt-1 line-clamp-2">
                  {currentBanners[1].subtitle}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-3.5 pl-1">
            {BANNER_SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setActiveSlide(idx)}
                className={`h-2 w-2 rounded-full transition-all cursor-pointer ${
                  activeSlide === idx
                    ? 'bg-[#1D63DC] scale-110'
                    : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
            ))}
          </div>
        </section>

        {/* Fitur */}
        <section className="mt-12 sm:mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4">
            <h1 className="text-[26px] sm:text-[32px] font-bold text-gray-950 leading-[1.25] tracking-tight">
              Saling Jaga
              <br />
              Kesehatan Kampus
            </h1>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            {FEATURE_CARDS.map((card) => (
              <Link
                key={card.id}
                to={card.to}
                className="group relative h-[155px] sm:h-[170px] rounded-2xl overflow-hidden p-5 flex flex-col justify-between transition shadow-xs"
              >
                <img
                  src={card.image}
                  alt={card.title}
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15" />

                <span className="relative z-10 h-8 w-8 rounded-lg bg-white/90 text-[#1D63DC] font-bold text-sm flex items-center justify-center group-hover:bg-[#1D63DC] group-hover:text-white transition">
                  0{card.id}
                </span>

                <div className="relative z-10">
                  <h3 className="text-[15px] font-bold text-white">
                    {card.title}
                  </h3>

                  <p className="text-xs text-white/85 mt-1 line-clamp-2">
                    {card.desc}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Tombol CTA */}
        <section className="mt-14 sm:mt-16 flex justify-center">
          <Link
            to="/medicines"
            className="inline-flex items-center justify-center px-8 h-[48px] rounded-xl bg-[#1D63DC] hover:bg-[#1752B8] active:scale-[0.99] text-white text-[15px] sm:text-[16px] font-semibold shadow-[0_6px_18px_rgba(29,99,220,0.25)] transition"
          >
            Mulai pinjam / ambil obat
          </Link>
        </section>

        {/* Status Pengajuan */}
        <section className="mt-14 max-w-[960px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Status Pengajuan Kamu
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Pantau proses pinjam dan pengambilan obat.
              </p>
            </div>

            <Link
              to="/transactions"
              className="text-sm font-semibold text-[#1D63DC] hover:underline"
            >
              Lihat Semua Riwayat →
            </Link>
          </div>

          {!dashboardLoading && recentTransactions.length > 0 && (
            <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-amber-800">
                    Pengajuan Menunggu Verifikasi
                  </p>

                  <p className="text-xs text-amber-700 mt-1">
                    Kamu memiliki {pendingCount} pengajuan yang belum diperiksa admin.
                  </p>
                </div>

                <span className="text-2xl font-bold text-amber-700">
                  {pendingCount}
                </span>
              </div>
            </div>
          )}

          {dashboardLoading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500">
              Memuat pengajuan...
            </div>
          ) : recentTransactions.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
              <div className="text-4xl mb-3">📋</div>

              <h3 className="font-semibold text-slate-800">
                Belum Ada Pengajuan
              </h3>

              <p className="text-sm text-slate-500 mt-1">
                Setelah kamu mengajukan pinjam atau ambil obat,
                statusnya akan muncul di sini.
              </p>

              <Link
                to="/medicines"
                className="inline-block mt-4 px-5 py-2 rounded-lg bg-[#1D63DC] text-white text-sm font-semibold hover:bg-blue-700"
              >
                Lihat Katalog Obat
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentTransactions.slice(0, 3).map((item) => {
                const status = String(
                  item.status || 'menunggu'
                ).toLowerCase();

                const info =
                  STATUS_CONFIG[status] || STATUS_CONFIG.menunggu;

                const name =
                  item.medicine_name ||
                  item.medicine?.name ||
                  item.medicineName ||
                  'Item Medis';

                const qty = item.qty ?? item.quantity ?? 1;

                const type = String(item.type || 'ambil').toLowerCase();

                return (
                  <div
                    key={item.id || item._id}
                    className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-800">
                          {name}
                        </h3>

                        <p className="text-sm text-slate-500 mt-1">
                          {type === 'pinjam'
                            ? 'Peminjaman Alat'
                            : 'Pengambilan Obat'}{' '}
                          · {qty} item
                        </p>
                      </div>

                      <span
                        className={`w-fit px-3 py-1.5 rounded-full text-xs font-semibold ${info.color}`}
                      >
                        {info.icon} {info.label}
                      </span>
                    </div>

                    <p className="text-sm text-slate-500 mt-3">
                      {info.description}
                    </p>

                    {item.admin_note && (
                      <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                        <p className="text-xs font-bold text-blue-700">
                          Catatan Admin
                        </p>

                        <p className="text-sm text-blue-800 mt-1">
                          {item.admin_note}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
