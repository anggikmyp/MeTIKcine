import { useState } from 'react';

const FAQ_BY_TOPIC = {
  keamanan: [
    {
      question: 'Apakah obat yang disediakan oleh MeTIKcine terjamin aman?',
      answer:
        'Ya. Seluruh obat dan alat kesehatan yang tersedia di MeTIKcine telah melalui pemeriksaan tanggal kedaluwarsa, keutuhan segel kemasan, serta verifikasi oleh tim admin layanan kesehatan Jurusan TIK PNJ sebelum masuk ke katalog.',
    },
    {
      question: 'Bagaimana perlindungan data akun mahasiswa saat mengajukan P3K?',
      answer:
        'Sistem MeTIKcine hanya menerima pendaftaran menggunakan email resmi mahasiswa PNJ (@mhsw.pnj.ac.id) dan NIM terverifikasi. Data riwayat pengambilan obat hanya dapat diakses oleh pemilik akun dan petugas admin yang berwenang.',
    },
    {
      question: 'Apa yang harus dilakukan jika menerima obat dengan kemasan rusak?',
      answer:
        'Jangan konsumsi atau gunakan item tersebut. Segera laporkan ke petugas posko MeTIKcine atau hubungi admin melalui WhatsApp agar item langsung diganti dengan stok baru yang tersegel.',
    },
  ],
  masalah_obat: [
    {
      question: 'Bagaimana jika obat yang saya butuhkan sedang berstatus Habis?',
      answer:
        'Kamu dapat memantau pembaruan stok secara berkala di halaman Obat atau menghubungi kontak admin MeTIKcine di bawah untuk menanyakan jadwal pengisian ulang stok maupun alternatif obat sejenis yang tersedia.',
    },
    {
      question: 'Berapa batas maksimal pengambilan obat P3K atau peminjaman alat?',
      answer:
        'Pengambilan obat sekali pakai disesuaikan dengan kebutuhan pertolongan pertama harian (umumnya 1–2 strip/sachet), sedangkan peminjaman alat medis untuk kegiatan himpunan dapat diajukan sesuai ketersediaan stok di katalog.',
    },
    {
      question: 'Bagaimana prosedur jika alat kesehatan yang dipinjam mengalami kendala?',
      answer:
        'Segera informasikan kondisi alat kepada tim admin saat proses pengembalian melalui menu Riwayat Transaksi agar dapat segera ditindaklanjuti dan diperiksa kelayakannya.',
    },
  ],
  tips_penggunaan: [
    {
      question: 'Bagaimana cara mengajukan pengambilan obat atau peminjaman alat?',
      answer:
        'Buka menu Obat, pilih kategori yang sesuai (Dapat dipinjam atau Dapat diambil), klik tombol Pinjam atau Ambil pada item yang tersedia, isi jumlah serta keluhan/keperluan, lalu kirim pengajuan.',
    },
    {
      question: 'Bagaimana cara mendonasikan obat atau alat medis layak pakai?',
      answer:
        'Masuk ke menu Donasi, klik tombol Mulai Berdonasi, lengkapi formulir beserta foto kemasan obat yang masih tersegel dan belum kedaluwarsa, lalu serahkan fisik obat ke posko setelah pengajuan disetujui.',
    },
    {
      question: 'Di mana saya bisa melihat status pengajuan dan pengembalian alat?',
      answer:
        'Klik ikon profil di pojok kanan atas atau buka halaman Riwayat untuk memantau status persetujuan pengajuan obat, riwayat donasi, serta tombol ajukan pengembalian alat medis.',
    },
  ],
  layanan: [
    {
      question: 'Kapan jam operasional layanan posko MeTIKcine di kampus?',
      answer:
        'Layanan serah terima obat dan alat kesehatan beroperasi mengikuti jam perkuliahan aktif di Gedung Jurusan Teknik Informatika dan Komputer (TIK) PNJ, Senin hingga Jumat pukul 08.00 – 16.00 WIB.',
    },
    {
      question: 'Apakah layanan P3K dan peminjaman alat di MeTIKcine berbayar?',
      answer:
        'Tidak. Seluruh layanan permintaan obat P3K darurat maupun peminjaman alat kesehatan untuk mahasiswa aktif Jurusan TIK PNJ bersifat gratis 100%.',
    },
    {
      question: 'Bagaimana cara menghubungi petugas jika ada kondisi darurat di kampus?',
      answer:
        'Kamu dapat langsung menghubungi nomor WhatsApp layanan MeTIKcine di 0865-7896-2567 atau mendatangi ruang sekretariat/posko layanan kesehatan Jurusan TIK.',
    },
  ],
};

const TOPICS = [
  {
    id: 'keamanan',
    label: 'Keamanan',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7 shrink-0">
        <path d="M12 2L4 5.5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5.5L12 2zm1 11h-2v-2H9V9h2V7h2v2h2v2h-2v2z" />
      </svg>
    ),
  },
  {
    id: 'masalah_obat',
    label: 'Masalah\nObat',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7 shrink-0">
        <path d="M17.73 6.27a4.5 4.5 0 00-6.36 0l-5.1 5.1a4.5 4.5 0 006.36 6.36l5.1-5.1a4.5 4.5 0 000-6.36zm-1.41 4.95l-2.12 2.12-3.54-3.54 2.12-2.12a2.5 2.5 0 013.54 3.54z" />
      </svg>
    ),
  },
  {
    id: 'tips_penggunaan',
    label: 'Tips\nPenggunaan',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7 shrink-0">
        <path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z" />
      </svg>
    ),
  },
  {
    id: 'layanan',
    label: 'Layanan\nMeTIKcine',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7 shrink-0">
        <path d="M12 3a9 9 0 00-9 9v5a3 3 0 003 3h2v-7H5v-1a7 7 0 0114 0v1h-3v7h2a3 3 0 003-3v-5a9 9 0 00-9-9z" />
      </svg>
    ),
  },
];

export default function HelpPage() {
  const [activeTopic, setActiveTopic] = useState('keamanan');
  const [openIndex, setOpenIndex] = useState(null);

  const currentFaqs = FAQ_BY_TOPIC[activeTopic] || FAQ_BY_TOPIC.keamanan;

  const handleSelectTopic = (topicId) => {
    setActiveTopic(topicId);
    setOpenIndex(null);
  };

  const toggleFaq = (idx) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="relative w-full overflow-hidden bg-white">
      {/* Pendar cahaya biru lembut di sisi kiri bawah sesuai Figma */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-28 bottom-10 h-[500px] w-[500px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(59, 130, 246, 0.30) 0%, rgba(255, 255, 255, 0) 75%)',
        }}
      />

      <div className="relative z-10 max-w-[1120px] mx-auto px-5 sm:px-10 pt-10 pb-20">
        {/* Bagian 1: Hero 2 Kolom */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 space-y-4">
            <h1 className="text-2xl sm:text-[32px] font-bold text-gray-950 leading-[1.25] tracking-tight">
              Ada Masalah atau Pertanyaan
              <br />
              Soal MeTIKcine?
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed max-w-md">
              Sampaikan ke kami! Tim MeTIKcine siap membantu segala pertanyaan dan kendala yang kamu alami.
            </p>
          </div>

          <div className="md:col-span-6 flex md:justify-end">
            <div className="w-full max-w-[440px] h-[210px] sm:h-[235px] rounded-2xl overflow-hidden bg-[#95B5C4] shadow-xs">
              <img
                src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80"
                alt="Pusat Bantuan MeTIKcine"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </section>

        {/* Bagian 2: Pilihan Topik Bantuan */}
        <section className="mt-14 sm:mt-16">
          <h2 className="text-center text-base sm:text-lg font-bold text-gray-950">
            Pilih topik yang sesuai dengan pertanyaan atau kendalamu!
          </h2>

          <div className="mt-7 max-w-[780px] mx-auto grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
            {TOPICS.map((topic) => {
              const isActive = activeTopic === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => handleSelectTopic(topic.id)}
                  className={`h-[68px] px-4 rounded-xl flex items-center justify-center gap-3 text-left transition cursor-pointer ${
                    isActive
                      ? 'bg-[#1D53BA] text-white ring-2 ring-[#2864D8] ring-offset-2 shadow-sm'
                      : 'bg-[#2864D8] hover:bg-[#1F56C2] text-white'
                  }`}
                >
                  {topic.icon}
                  <span className="text-xs sm:text-[13px] font-semibold leading-tight whitespace-pre-line">
                    {topic.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bagian 3: Daftar Pertanyaan Accordion */}
        <section className="mt-8 space-y-2.5">
          {currentFaqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.question}
                className="rounded-lg overflow-hidden bg-[#A3BFF5]/85 transition"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left text-xs sm:text-[13px] font-semibold text-gray-950 hover:bg-[#93B4F3] transition cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className={`w-4 h-4 shrink-0 text-gray-800 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 7.5l5 5 5-5" />
                  </svg>
                </button>

                {isOpen && (
                  <div className="px-5 pb-4 pt-1 text-xs sm:text-[13px] text-gray-800 bg-[#D7E4FC]/90 leading-relaxed border-t border-white/50">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Bagian 4: Hubungi Kami */}
        <section className="mt-16 sm:mt-20 pt-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-950 shrink-0">
              Hubungi Kami
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-12 flex-1 max-w-[760px]">
              {/* WhatsApp */}
              <a
                href="https://wa.me/6286578962567"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3.5 group"
              >
                <div className="w-9 h-9 rounded-full border-2 border-gray-900 flex items-center justify-center text-gray-900 group-hover:border-[#2864D8] group-hover:text-[#2864D8] transition shrink-0">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                    <path d="M16.6 14c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.6.8-.8 1-.1.2-.3.2-.5.1-.7-.3-1.4-.7-2-1.2-.5-.5-1-1.1-1.4-1.7-.1-.2 0-.4.1-.5.1-.1.2-.3.4-.4.1-.1.2-.3.2-.4.1-.1.1-.3 0-.4-.1-.1-.6-1.3-.8-1.8-.1-.7-.3-.7-.5-.7h-.5c-.2 0-.5.2-.6.3-.6.6-.9 1.3-.9 2.1.1.9.4 1.8 1 2.6 1.1 1.6 2.5 2.9 4.2 3.7.5.2.9.4 1.4.5.5.2 1 .2 1.6.1.7-.1 1.3-.6 1.7-1.2.2-.4.2-.8.1-1.2l-.4-.2z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-950 group-hover:text-[#2864D8] transition">
                    WhatsApp
                  </p>
                  <p className="text-xs text-gray-600">0865-7896-2567</p>
                </div>
              </a>

              {/* Email */}
              <a
                href="mailto:metikcine@gmail.com"
                className="flex items-center gap-3.5 group"
              >
                <div className="w-9 h-9 flex items-center justify-center text-gray-900 group-hover:text-[#2864D8] transition shrink-0">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="w-7 h-7"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2.5" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 7l9 6 9-6" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-950 group-hover:text-[#2864D8] transition">
                    Email
                  </p>
                  <p className="text-xs text-gray-600">metikcine@gmail.com</p>
                </div>
              </a>

              {/* Instagram */}
              <a
                href="https://instagram.com/metikcine.id"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3.5 group"
              >
                <div className="w-9 h-9 flex items-center justify-center text-gray-900 group-hover:text-[#2864D8] transition shrink-0">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="w-7 h-7"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-950 group-hover:text-[#2864D8] transition">
                    Instagram
                  </p>
                  <p className="text-xs text-gray-600">@metikcine.id</p>
                </div>
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}