import { useState, useEffect } from 'react';
import transaksiService from '../../services/transaksiService';

export default function TransactionsPage() {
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
        message: err.response?.data?.message || 'Gagal memuat riwayat transaksi.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Batalkan pengajuan ini?')) return;
    setActionLoading(id);
    setFeedback({ type: '', message: '' });
    try {
      await transaksiService.cancel(id);
      setFeedback({ type: 'success', message: 'Pengajuan berhasil dibatalkan.' });
      fetchTransactions();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal membatalkan pengajuan.',
      });
    } finally {
      setActionLoading('');
    }
  };

  const handleRequestReturn = async (id) => {
    if (!window.confirm('Ajukan pengembalian alat medis ini sekarang?')) return;
    setActionLoading(id);
    setFeedback({ type: '', message: '' });
    try {
      await transaksiService.requestReturn(id);
      setFeedback({
        type: 'success',
        message: 'Permintaan pengembalian terkirim. Silakan serahkan alat ke petugas/admin.',
      });
      fetchTransactions();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal mengajukan pengembalian.',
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
        <h1 className="text-2xl font-bold text-slate-800">Riwayat & Pengembalian</h1>
        <p className="text-sm text-slate-500">
          Pantau status permintaan P3K dan ajukan pengembalian untuk alat medis yang dipinjam.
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

      {loading ? (
        <div className="py-12 text-center text-slate-500">Memuat riwayat transaksi...</div>
      ) : transactions.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          Belum ada riwayat transaksi.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Item Medis</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4">Jumlah</th>
                <th className="py-3 px-4">Catatan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {transactions.map((trx) => {
                const id = trx.id || trx._id;
                const status = (trx.status || '').toLowerCase();
                const kind = (trx.type || trx.medicine_type || 'sekali_pakai').toLowerCase();
                const isPending = status === 'pending' || status === 'menunggu';
                const isBorrowed =
                  kind === 'pinjam' &&
                  (status === 'approved' || status === 'dipinjam' || status === 'disetujui');

                return (
                  <tr key={id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {trx.medicine_name || trx.medicine?.name || trx.medicineName || 'Item Medis'}
                    </td>
                    <td className="py-3.5 px-4 capitalize text-slate-600">
                      {kind === 'pinjam' ? 'Pinjam Alat' : 'Sekali Pakai'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{trx.quantity || 1}</td>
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
                        <button
                          disabled={actionLoading === id}
                          onClick={() => handleCancel(id)}
                          className="px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
                        >
                          Batalkan
                        </button>
                      )}
                      {isBorrowed && (
                        <button
                          disabled={actionLoading === id}
                          onClick={() => handleRequestReturn(id)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-50"
                        >
                          Kembalikan Alat
                        </button>
                      )}
                      {!isPending && !isBorrowed && (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}