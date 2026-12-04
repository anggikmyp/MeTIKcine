import { useState, useEffect } from 'react';
import donasiService from '../../services/donasiService';

export default function DonationsPage() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [form, setForm] = useState({
    medicine_name: '',
    type: 'sekali_pakai',
    quantity: 1,
    expired_date: '',
    notes: '',
  });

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      await donasiService.create({
        medicine_name: form.medicine_name,
        type: form.type,
        quantity: Number(form.quantity),
        expired_date: form.expired_date || null,
        notes: form.notes,
      });
      setFeedback({
        type: 'success',
        message: 'Pengajuan donasi berhasil dikirim! Silakan serahkan item ke admin untuk diverifikasi.',
      });
      setForm({
        medicine_name: '',
        type: 'sekali_pakai',
        quantity: 1,
        expired_date: '',
        notes: '',
      });
      fetchDonations();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal mengirim pengajuan donasi.',
      });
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
    if (s.includes('verified') || s.includes('approved') || s.includes('diterima')) return 'bg-emerald-100 text-emerald-700';
    if (s.includes('cancel') || s.includes('reject') || s.includes('batal') || s.includes('tolak')) return 'bg-red-100 text-red-700';
    return 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Donasi Obat & Alat Medis</h1>
        <p className="text-sm text-slate-500">
          Bantu lengkapi kotak P3K Jurusan TIK dengan mendonasikan obat atau alat kesehatan layak pakai.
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

      {/* Form Pengajuan Donasi */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="font-semibold text-slate-800 mb-4">Form Pengajuan Donasi</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nama Obat / Alat</label>
            <input
              type="text"
              required
              value={form.medicine_name}
              onChange={(e) => setForm({ ...form, medicine_name: e.target.value })}
              placeholder="Contoh: Paracetamol 500mg / Plester Luka"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kategori</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="sekali_pakai">Obat P3K (Sekali Pakai)</option>
                <option value="pinjam">Alat Medis (Pinjam)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Jumlah</label>
              <input
                type="number"
                min={1}
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tanggal Kedaluwarsa (Opsional untuk alat)
            </label>
            <input
              type="date"
              value={form.expired_date}
              onChange={(e) => setForm({ ...form, expired_date: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Catatan Kondisi</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Contoh: Kemasan masih tersegel rapi"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg transition disabled:opacity-50"
            >
              {submitting ? 'Mengirim...' : 'Kirim Pengajuan Donasi'}
            </button>
          </div>
        </form>
      </div>

      {/* Riwayat Donasi Mahasiswa */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-semibold text-slate-800">Riwayat Donasi Saya</h2>
        </div>

        {loading ? (
          <div className="py-10 text-center text-slate-500 text-sm">Memuat riwayat donasi...</div>
        ) : donations.length === 0 ? (
          <div className="py-10 text-center text-slate-500 text-sm">
            Kamu belum pernah mengajukan donasi obat.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Item Donasi</th>
                <th className="py-3 px-4">Jumlah</th>
                <th className="py-3 px-4">Kedaluwarsa</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {donations.map((don) => {
                const id = don.id || don._id;
                const status = (don.status || '').toLowerCase();
                const isPending = status === 'pending' || status === 'menunggu';
                const expDate = don.expired_date || don.expiryDate;

                return (
                  <tr key={id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {don.medicine_name || don.medicineName || don.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{don.quantity}</td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {expDate ? new Date(expDate).toLocaleDateString('id-ID') : '-'}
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
                    <td className="py-3.5 px-4 text-right">
                      {isPending ? (
                        <button
                          disabled={actionLoading === id}
                          onClick={() => handleCancel(id)}
                          className="px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
                        >
                          Batalkan
                        </button>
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