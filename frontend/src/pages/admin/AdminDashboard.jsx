
import { useEffect, useState } from 'react';
import api from '../../services/api';

const FALLBACK_STATS = {
  totalMahasiswa: 0,
  totalObat: 0,
  selesai: 0,
};

export default function AdminDashboard() {
  const [stats, setStats] = useState(FALLBACK_STATS);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await api.get('/admin/dashboard');

        const result = response.data?.data || response.data;
        const dashboardStats = result.stats || {};

        // Statistik
        setStats({
          totalMahasiswa: Number(
            dashboardStats.total_mahasiswa ?? 0
          ),
          totalObat: Number(
            dashboardStats.total_obat ?? dashboardStats.obat ?? 0
          ),
          selesai: Number(
            dashboardStats.selesai ?? 0
          ),
        });

        // Transaksi terbaru
        const list = result.latest_transactions || [];

        setTransactions(
          list.slice(0, 8).map((item, idx) => ({
            id: item.id ?? idx,
            mahasiswa: item.user_name || '-',
            obat: item.medicine_name || '-',
            status: item.status || 'menunggu',
          }))
        );

      } catch (err) {
        console.error(
          'Gagal mengambil dashboard:',
          err
        );

        setError(
          err.response?.data?.message ||
          'Gagal mengambil data dashboard.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // ========================================
  // BADGE STATUS
  // ========================================
  const renderStatusBadge = (status) => {
    const normalized = String(status).toLowerCase().trim();

    // SELESAI
    if (
      normalized === 'dikembalikan' ||
      normalized === 'selesai'
    ) {
      return (
        <span className="inline-flex items-center justify-center w-[130px] h-[32px] rounded-md bg-[#98F591] text-[#15803D] text-[13px] font-bold">
          Selesai
        </span>
      );
    }

    // DISETUJUI
    if (
      normalized === 'disetujui' ||
      normalized === 'approved'
    ) {
      return (
        <span className="inline-flex items-center justify-center w-[130px] h-[32px] rounded-md bg-[#BFDBFE] text-[#1D4ED8] text-[13px] font-bold">
          Disetujui
        </span>
      );
    }

    // DISERAHKAN
    if (normalized === 'diserahkan') {
      return (
        <span className="inline-flex items-center justify-center w-[130px] h-[32px] rounded-md bg-[#FDE09B] text-[#D97706] text-[13px] font-bold">
          Diserahkan
        </span>
      );
    }

    // DITOLAK
    if (
      normalized === 'ditolak' ||
      normalized === 'rejected'
    ) {
      return (
        <span className="inline-flex items-center justify-center w-[130px] h-[32px] rounded-md bg-[#FCA5A5] text-[#DC2626] text-[13px] font-bold">
          Ditolak
        </span>
      );
    }

    // DIBATALKAN
    if (
      normalized === 'dibatalkan' ||
      normalized === 'batal'
    ) {
      return (
        <span className="inline-flex items-center justify-center w-[130px] h-[32px] rounded-md bg-gray-200 text-gray-700 text-[13px] font-bold">
          Dibatalkan
        </span>
      );
    }

    // MENUNGGU
    return (
      <span className="inline-flex items-center justify-center w-[130px] h-[32px] rounded-md bg-[#FDE09B] text-[#D97706] text-[13px] font-bold">
        Menunggu
      </span>
    );
  };

  return (
    <div
      style={{ fontFamily: "'Inter', sans-serif" }}
      className="w-full"
    >

      {/* JUDUL */}
      <h1 className="text-[32px] sm:text-[36px] font-bold text-black mb-7">
        Dashboard
      </h1>

      {/* ========================================
          STATISTIK
      ======================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-7 mb-11 w-full">

        {/* TOTAL MAHASISWA */}
        <div className="h-[180px] rounded-2xl bg-[#2563EB] p-7 text-white flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between pt-2">
            <span className="text-[42px] font-bold leading-none">
              {stats.totalMahasiswa}
            </span>

            <div className="h-[66px] w-[66px] rounded-full bg-white flex items-center justify-center text-[#2563EB]">
              <svg
                className="h-8 w-8"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
              </svg>
            </div>
          </div>

          <p className="text-[17px] font-semibold">
            Total Mahasiswa
          </p>
        </div>

        {/* TOTAL OBAT */}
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

          <p className="text-[17px] font-semibold">
            Total Obat
          </p>
        </div>

        {/* SELESAI */}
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

          <p className="text-[17px] font-semibold">
            Selesai
          </p>
        </div>

      </div>

      {/* ========================================
          TABEL TRANSAKSI TERBARU
      ======================================== */}
      <div className="w-full overflow-x-auto">

        <table className="w-full border-collapse text-center">

          <thead>
            <tr className="bg-[#2563EB] text-white text-[15px] font-bold">

              <th className="w-1/3 py-4 px-6 rounded-l-xl text-center">
                Mahasiswa
              </th>

              <th className="w-1/3 py-4 px-6 text-center">
                Obat
              </th>

              <th className="w-1/3 py-4 px-6 rounded-r-xl text-center">
                Status
              </th>

            </tr>
          </thead>

          <tbody>

            {loading ? (
              <tr>
                <td
                  colSpan="3"
                  className="py-8 text-gray-500"
                >
                  Memuat data dashboard...
                </td>
              </tr>

            ) : error ? (
              <tr>
                <td
                  colSpan="3"
                  className="py-8 text-red-500"
                >
                  {error}
                </td>
              </tr>

            ) : transactions.length === 0 ? (
              <tr>
                <td
                  colSpan="3"
                  className="py-8 text-gray-500"
                >
                  Belum ada transaksi.
                </td>
              </tr>

            ) : (
              transactions.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-[#60A5FA]/70 text-[15px] font-semibold text-gray-900 hover:bg-blue-50/40 transition"
                >

                  <td className="py-4 px-6 text-center">
                    {row.mahasiswa}
                  </td>

                  <td className="py-4 px-6 text-center">
                    {row.obat}
                  </td>

                  <td className="py-4 px-6 text-center">
                    {renderStatusBadge(row.status)}
                  </td>

                </tr>
              ))
            )}

          </tbody>

        </table>
      </div>

    </div>
  );
}
