import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import adminService from '../../services/adminService';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAdminDashboard = async () => {
      try {
        const res = await adminService.getDashboard();
        setData(res.data || res);
      } catch (err) {
        setError(err.response?.data?.message || 'Gagal memuat dashboard admin.');
      } finally {
        setLoading(false);
      }
    };
    fetchAdminDashboard();
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-slate-500">Memuat data admin...</div>;
  }

  const stats = data?.stats || data || {};
  const lowStock = data?.lowStockMedicines || data?.lowStock || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard Admin MeTIKcine</h1>
          <p className="text-sm text-slate-500">Ringkasan stok obat P3K, peminjaman alat, dan verifikasi donasi.</p>
        </div>
        <Link
          to="/admin/medicines"
          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg transition self-start"
        >
          + Kelola Obat & Alat
        </Link>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-200">
          {error}
        </div>
      )}

      {/* Statistik Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Item Medis</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{stats.totalMedicines ?? 0}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Transaksi Pending</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{stats.pendingTransactions ?? 0}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Donasi Pending</p>
          <p className="text-2xl font-bold text-teal-600 mt-1">{stats.pendingDonations ?? 0}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Mahasiswa</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{stats.totalStudents ?? stats.totalUsers ?? 0}</p>
        </div>
      </div>

      {/* Peringatan Stok Menipis */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">Peringatan Stok Menipis</h2>
          <Link to="/admin/medicines" className="text-sm text-teal-600 font-medium hover:underline">
            Restock →
          </Link>
        </div>

        {lowStock.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Semua stok obat dan alat medis dalam kondisi aman.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {lowStock.map((med) => (
              <div key={med._id || med.id} className="px-5 py-3.5 flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800 text-sm">{med.name}</p>
                  <p className="text-xs text-slate-500 capitalize">{med.type || med.kind}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                  Sisa: {med.stock ?? med.quantity ?? 0}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}