import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import transaksiService from '../../services/transaksiService';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await transaksiService.getStudentDashboard();
        setData(res.data || res);
      } catch (err) {
        setError(err.response?.data?.message || 'Gagal memuat data dashboard.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-slate-500">Memuat ringkasan layanan...</div>;
  }

  const stats = data?.stats || data || {};
  const recentTransactions = data?.recentTransactions || data?.transactions || [];

  return (
    <div className="space-y-6">
      {/* Banner Sambutan */}
      <div className="bg-gradient-to-r from-teal-600 to-teal-700 rounded-2xl p-6 text-white shadow-sm">
        <h1 className="text-2xl font-bold">Halo, {user?.name || 'Mahasiswa'}!</h1>
        <p className="text-teal-100 text-sm mt-1">
          {user?.nim ? `NIM: ${user.nim} • ` : ''}
          {user?.prodi ? `Prodi ${user.prodi} • ` : ''}
          Selamat datang di layanan P3K & Peminjaman Medis Jurusan TIK PNJ.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/medicines"
            className="px-4 py-2 bg-white text-teal-700 font-semibold text-sm rounded-lg hover:bg-teal-50 transition"
          >
            + Ajukan P3K / Pinjam Alat
          </Link>
          <Link
            to="/donations"
            className="px-4 py-2 bg-teal-800/60 text-white border border-teal-400/40 font-semibold text-sm rounded-lg hover:bg-teal-800 transition"
          >
            Donasi Obat
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-200">
          {error}
        </div>
      )}

      {/* Kartu Statistik */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm text-slate-500">Sedang Dipinjam / Aktif</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">
            {stats.activeTransactions ?? stats.borrowed ?? 0}
          </p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm text-slate-500">Total Riwayat Permintaan</p>
          <p className="text-2xl font-bold text-teal-600 mt-1">
            {stats.totalTransactions ?? stats.total ?? 0}
          </p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm text-slate-500">Total Donasi Obat</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {stats.totalDonations ?? stats.donations ?? 0}
          </p>
        </div>
      </div>

      {/* Aktivitas Terbaru */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">Aktivitas Terbaru</h2>
          <Link to="/transactions" className="text-sm text-teal-600 font-medium hover:underline">
            Lihat Semua →
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada riwayat permintaan obat atau peminjaman alat.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentTransactions.slice(0, 5).map((item) => (
              <div key={item._id || item.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-slate-800 text-sm">
                    {item.medicine?.name || item.medicineName || 'Item Medis'} ({item.quantity || 1}x)
                  </p>
                  <p className="text-xs text-slate-500 capitalize">
                    Jenis: {item.type || item.kind || 'P3K'}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 capitalize">
                  {item.status || 'Menunggu'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}