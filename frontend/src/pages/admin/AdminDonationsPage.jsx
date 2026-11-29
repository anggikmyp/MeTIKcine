import { useState, useEffect } from 'react';
import donasiService from '../../services/donasiService';

export default function AdminDonationsPage() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const fetchDonations = async () => {
    setLoading(true);
    try {
      const res = await donasiService.getAll();
      const list = res.donations || res.data || res;
      setDonations(Array.isArray(list) ? list : []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal memuat daftar donasi.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  const handleAction = async (id, action) => {
    setActionLoading(id);
    setFeedback({ type: '', message: '' });
    try {
      if (action === 'verify') {
        await donasiService.verify(id);
        setFeedback({
          type: 'success',
          message: 'Donasi berhasil diverifikasi dan ditambahkan ke stok!',
        });
      } else {
        await donasiService.reject(id);
        setFeedback({ type: 'success', message: 'Donasi ditolak.' });
      }
      fetchDonations();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal memproses verifikasi donasi.',
      });
    } finally {
      setActionLoading('');
    }
  };

  const statusBadge = (status = '') => {
    const s = status.toLowerCase();
    if (s.includes('pending') || s.includes('menunggu')) return 'bg-amber-100 text-amber-700';
    if (s.includes('verified') || s.includes('approved') || s.includes('diterima')) return 'bg-emerald-100 text-emerald-700';
    if (s.includes('cancel') || s.includes('reject') || s.includes('batal') || s.includes('tolak')) return 'bg-red-100 text-red-700';
    return 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Verifikasi Donasi Obat & Alat</h1>
        <p className="text-sm text-slate-500">
          Periksa kelayakan dan tanggal kedaluwarsa item donasi dari mahasiswa sebelum diterima ke stok.
        </p>
      </div>

      {feedback.message && (
        <div
          className={`p-3 rounded-lg text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-red-50 text-red-600 border-red-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="py-12 text-center text-slate-500 text-sm">Memuat daftar donasi...</div>
        ) : donations.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">Belum ada pengajuan donasi.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Donatur</th>
                <th className="py-3 px-4">Item & Jumlah</th>
                <th className="py-3 px-4">Kedaluwarsa</th>
                <th className="py-3 px-4">Catatan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {donations.map((don) => {
                const id = don._id || don.id;
                const status = (don.status || '').toLowerCase();
                const isPending = status === 'pending' || status === 'menunggu';

                return (
                  <tr key={id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">
                        {don.user?.name || don.donorName || 'Mahasiswa'}
                      </p>
                      <p className="text-xs text-slate-500">{don.user?.nim || ''}</p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {don.medicineName || don.name} ({don.quantity}x)
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {don.expiryDate ? new Date(don.expiryDate).toLocaleDateString('id-ID') : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                      {don.notes || '-'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${statusBadge(
                          don.status
                        )}`}
                      >
                        {don.status || 'pending'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      {isPending ? (
                        <>
                          <button
                            disabled={actionLoading === id}
                            onClick={() => handleAction(id, 'verify')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-50"
                          >
                            Terima & Verifikasi
                          </button>
                          <button
                            disabled={actionLoading === id}
                            onClick={() => handleAction(id, 'reject')}
                            className="px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
                          >
                            Tolak
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}