import { useEffect, useState } from 'react';
import api from '../../services/api';

const FALLBACK_STATS = {
  totalMahasiswa: 12,
  totalObat: 4,
  selesai: 7,
};

const FALLBACK_ROWS = [
  { id: 1, mahasiswa: 'Putri', obat: 'Paramex', status: 'Menunggu' },
  { id: 2, mahasiswa: 'Daniel', obat: 'Minyak Kayu Putih', status: 'Selesai' },
  { id: 3, mahasiswa: 'Rama', obat: 'Paramex', status: 'Selesai' },
  { id: 4, mahasiswa: 'Mahdi', obat: 'Paramex', status: 'Menunggu' },
  { id: 5, mahasiswa: 'Mahdi', obat: 'Minyak Kayu Putih', status: 'Batal' },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState(FALLBACK_STATS);
  const [transactions, setTransactions] = useState(FALLBACK_ROWS);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsRes, txRes] = await Promise.allSettled([
          api.get('/admin/dashboard'),
          api.get('/transactions'),
        ]);

        if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
          const d = statsRes.value.data.data || statsRes.value.data;
          setStats({
            totalMahasiswa: d.total_mahasiswa ?? d.totalMahasiswa ?? 12,
            totalObat: d.total_obat ?? d.totalObat ?? 4,
            selesai: d.selesai ?? d.total_selesai ?? 7,
          });
        }

        if (txRes.status === 'fulfilled' && txRes.value?.data) {
          const list = txRes.value.data.data || txRes.value.data;
          if (Array.isArray(list) && list.length > 0) {
            setTransactions(
              list.slice(0, 8).map((item, idx) => ({
                id: item.id || idx,
                mahasiswa:
                  item.user?.username ||
                  item.user?.name ||
                  item.mahasiswa ||
                  '-',
                obat: item.medicine?.name || item.obat || '-',
                status: item.status || 'Menunggu',
              }))
            );
          }
        }
      } catch {
        // Tetap tampilkan data preview Figma saat backend belum aktif
      }
    };

    fetchDashboardData();
  }, []);

  const renderStatusBadge = (status) => {
    const normalized = String(status).toLowerCase();
    if (
      normalized === 'selesai' ||
      normalized === 'approved' ||
      normalized === 'disetujui'
    ) {
      return (
        <span className="inline-flex items-center justify-center w-[130px] h-[32px] rounded-md bg-[#98F591] text-[#15803D] text-[13px] font-bold">
          Selesai
        </span>
      );
    }
    if (
      normalized === 'batal' ||
      normalized === 'rejected' ||
      normalized === 'ditolak'
    ) {
      return (
        <span className="inline-flex items-center justify-center w-[130px] h-[32px] rounded-md bg-[#FCA5A5] text-[#DC2626] text-[13px] font-bold">
          Batal
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-[130px] h-[32px] rounded-md bg-[#FDE09B] text-[#D97706] text-[13px] font-bold">
        Menunggu
      </span>
    );
  };

  return (
    <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
      {/* Judul Halaman */}
      <h1 className="text-[32px] sm:text-[36px] font-bold text-black mb-7">
        Dashboard
      </h1>

      {/* 3 Kartu Statistik Full-Width */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-7 mb-11 w-full">
        {/* Kartu 1: Total Mahasiswa */}
        <div className="h-[180px] rounded-2xl bg-[#2563EB] p-7 text-white flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between pt-2">
            <span className="text-[42px] font-bold leading-none">
              {stats.totalMahasiswa}
            </span>
            <div className="h-[66px] w-[66px] rounded-full bg-white flex items-center justify-center text-[#2563EB]">
              <svg className="h-8 w-8" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
              </svg>
            </div>
          </div>
          <p className="text-[17px] font-semibold">Total Mahasiswa</p>
        </div>

        {/* Kartu 2: Total Obat */}
        <div className="h-[180px] rounded-2xl bg-[#3B82F6] p-7 text-white flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between pt-2">
            <span className="text-[42px] font-bold leading-none">
              {stats.totalObat}
            </span>
            <div className="h-[66px] w-[66px] rounded-full bg-white flex items-center justify-center text-[#3B82F6]">
              <svg
                className="h-8 w-8"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.5 6.5L17.5 13.5M8.2 15.8a4.5 4.5 0 010-6.36l5.24-5.24a4.5 4.5 0 016.36 6.36l-5.24 5.24a4.5 4.5 0 01-6.36 0z"
                />
              </svg>
            </div>
          </div>
          <p className="text-[17px] font-semibold">Total Obat</p>
        </div>

        {/* Kartu 3: Selesai */}
        <div className="h-[180px] rounded-2xl bg-[#58D6B9] p-7 text-white flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between pt-2">
            <span className="text-[42px] font-bold leading-none">
              {stats.selesai}
            </span>
            <div className="h-[66px] w-[66px] rounded-full bg-white flex items-center justify-center text-[#58D6B9]">
              <svg
                className="h-8 w-8"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
          </div>
          <p className="text-[17px] font-semibold">Selesai</p>
        </div>
      </div>

      {/* Tabel Pengajuan Full-Width Rata Tengah Semua Kolom */}
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-center">
          <thead>
            <tr className="bg-[#2563EB] text-white text-[15px] font-bold">
              <th className="w-1/3 py-4 px-6 rounded-l-xl text-center">
                Mahasiswa
              </th>
              <th className="w-1/3 py-4 px-6 text-center">Obat</th>
              <th className="w-1/3 py-4 px-6 rounded-r-xl text-center">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((row) => (
              <tr
                key={row.id}
                className="border-b border-[#60A5FA]/70 text-[15px] font-semibold text-gray-900 hover:bg-blue-50/40 transition"
              >
                <td className="py-4 px-6 text-center">{row.mahasiswa}</td>
                <td className="py-4 px-6 text-center">{row.obat}</td>
                <td className="py-4 px-6 text-center">
                  {renderStatusBadge(row.status)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}