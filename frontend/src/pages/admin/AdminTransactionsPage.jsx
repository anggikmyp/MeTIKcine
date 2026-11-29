import { useState, useEffect } from 'react';
import transaksiService from '../../services/transaksiService';

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await transaksiService.getAll();
      const list = res.transactions || res.data || res;
      setTransactions(Array.isArray(list) ? list : []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal memuat daftar transaksi.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleAction = async (id, action) => {
    setActionLoading(id);
    setFeedback({ type: '', message: '' });
    try {
      if (action === 'approve') {
        await transaksiService.approve(id);
        setFeedback({ type: 'success', message: 'Permintaan berhasil disetujui.' });
      } else if (action === 'reject') {
        await transaksiService.reject(id);
        setFeedback({ type: 'success', message: 'Permintaan berhasil ditolak.' });
      } else if (action === 'return') {
        await transaksiService.completeReturn(id);
        setFeedback({ type: 'success', message: 'Pengembalian alat dikonfirmasi selesai.' });
      }
      fetchTransactions();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal memproses aksi transaksi.',
      });
    } finally {
      setActionLoading('');
    }
  };

  const statusBadge = (status = '') => {
    const s = status.toLowerCase();
    if (s.includes('pending') || s.includes('menunggu')) return 'bg-amber-100 text-amber-700';
    if (s.includes('approved') || s.includes('dipinjam') || s.includes('disetujui')) return 'bg-blue-100 text-blue-700';
    if (s.includes('return') || s.includes('kembali')) return 'bg-purple-100 text-purple-700';
    if (s.includes('done') || s.includes('selesai') || s.includes('returned')) return 'bg-emerald-100 text-emerald-700';
    if (s.includes('cancel') || s.includes('reject') || s.includes('batal') || s.includes('tolak')) return 'bg-red-100 text-red-700';
    return 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Kelola Transaksi & Peminjaman</h1>
        <p className="text-sm text-slate-500">
          Verifikasi pengambilan obat P3K, peminjaman alat medis, dan konfirmasi pengembalian.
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
          <div className="py-12 text-center text-slate-500 text-sm">Memuat transaksi...</div>
        ) : transactions.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">Belum ada transaksi masuk.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Mahasiswa</th>
                <th className="py-3 px-4">Item & Jumlah</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4">Keperluan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {transactions.map((trx) => {
                const id = trx._id || trx.id;
                const status = (trx.status || '').toLowerCase();
                const kind = (trx.type || trx.kind || 'p3k').toLowerCase();
                const isPending = status === 'pending' || status === 'menunggu';
                const canReturn =
                  kind === 'pinjam' &&
                  (status === 'approved' ||
                    status === 'dipinjam' ||
                    status === 'disetujui' ||
                    status === 'returning' ||
                    status === 'return_requested');

                return (
                  <tr key={id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">
                        {trx.user?.name || trx.studentName || 'Mahasiswa'}
                      </p>
                      <p className="text-xs text-slate-500">{trx.user?.nim || ''}</p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {trx.medicine?.name || trx.medicineName || 'Item'} ({trx.quantity || 1}x)
                    </td>
                    <td className="py-3.5 px-4 capitalize text-slate-600">{kind}</td>
                    <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                      {trx.notes || '-'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${statusBadge(
                          trx.status
                        )}`}
                      >
                        {trx.status || 'pending'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      {isPending && (
                        <>
                          <button
                            disabled={actionLoading === id}
                            onClick={() => handleAction(id, 'approve')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-50"
                          >
                            Setujui
                          </button>
                          <button
                            disabled={actionLoading === id}
                            onClick={() => handleAction(id, 'reject')}
                            className="px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
                          >
                            Tolak
                          </button>
                        </>
                      )}
                      {canReturn && (
                        <button
                          disabled={actionLoading === id}
                          onClick={() => handleAction(id, 'return')}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                        >
                          Konfirmasi Kembali
                        </button>
                      )}
                      {!isPending && !canReturn && (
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