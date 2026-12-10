
import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';

import betadineImg from '../../assets/betadine.jpg';
import minyakKayuPutihImg from '../../assets/minyakkayuputih.png';
import panadolImg from '../../assets/panadol.png';
import pembalutImg from '../../assets/pembalut.jpg';
import plasterImg from '../../assets/plaster.png';
import promagImg from '../../assets/promag.jpg';
import termometerImg from '../../assets/termometer.png';

function getMedicineImage(name = '') {
  const normalized = name.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (normalized.includes('betadine')) return betadineImg;
  if (normalized.includes('kayuputih')) return minyakKayuPutihImg;
  if (normalized.includes('panadol')) return panadolImg;
  if (normalized.includes('pembalut')) return pembalutImg;
  if (normalized.includes('plaster') || normalized.includes('plester')) {
    return plasterImg;
  }
  if (normalized.includes('promag')) return promagImg;
  if (normalized.includes('termometer')) return termometerImg;

  return null;
}

function formatDate(value) {
  if (!value) return '-';

  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(String(value))
      ? `${value}T00:00:00`
      : value
  );

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function statusLabel(status) {
  const labels = {
    menunggu: 'Menunggu',
    disetujui: 'Disetujui',
    ditolak: 'Ditolak',
    diserahkan: 'Dipinjam',
    dikembalikan: 'Selesai',
    dibatalkan: 'Dibatalkan',
  };

  return labels[String(status || '').toLowerCase()] || status || '-';
}

function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();

  let color = 'bg-amber-100 text-amber-700';

  if (['disetujui', 'diserahkan'].includes(normalized)) {
    color = 'bg-blue-100 text-blue-700';
  }

  if (normalized === 'dikembalikan') {
    color = 'bg-green-100 text-green-700';
  }

  if (['ditolak', 'dibatalkan'].includes(normalized)) {
    color = 'bg-red-100 text-red-700';
  }

  return (
    <span className={`inline-flex px-4 py-2 rounded-lg text-xs font-bold ${color}`}>
      {statusLabel(status)}
    </span>
  );
}

export default function AdminTransactionsPage() {
  const [searchParams] = useSearchParams();

  const isReturnsTab = searchParams.get('tab') === 'returns';

  const [submissions, setSubmissions] = useState([]);
  const [returnsList, setReturnsList] = useState([]);

  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [selectedReturn, setSelectedReturn] = useState(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState({
    type: '',
    message: '',
  });

  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);

      const res = await api.get('/admin/transactions');
      const data = res.data?.data;

      setSubmissions(
        Array.isArray(data?.submissions) ? data.submissions : []
      );

      setReturnsList(
        Array.isArray(data?.returns) ? data.returns : []
      );

      setFeedback({ type: '', message: '' });
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error.response?.data?.message ||
          'Gagal mengambil data transaksi.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  useEffect(() => {
    setSelectedSubmission(null);
    setSelectedReturn(null);
  }, [isReturnsTab]);

  const handleSubmissionDecision = async (decision) => {
    if (!selectedSubmission || actionLoading) return;

    const approved = decision === 'approve';

    if (
      !window.confirm(
        approved
          ? 'Apakah kamu yakin ingin menyetujui pengajuan ini?'
          : 'Apakah kamu yakin ingin menolak pengajuan ini?'
      )
    ) {
      return;
    }

    try {
      setActionLoading(true);

      await api.put(
        `/admin/transactions/${selectedSubmission.id}`,
        {
          status: approved ? 'disetujui' : 'ditolak',
        }
      );

      setSelectedSubmission(null);

      setFeedback({
        type: 'success',
        message: approved
          ? 'Pengajuan berhasil disetujui.'
          : 'Pengajuan berhasil ditolak.',
      });

      await fetchTransactions();
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error.response?.data?.message ||
          'Gagal memproses pengajuan.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturnDecision = async (decision) => {
    if (!selectedReturn || actionLoading) return;

    const approved = decision === 'approve';

    if (
      !window.confirm(
        approved
          ? 'Konfirmasi bahwa barang sudah diterima kembali?'
          : 'Apakah kamu yakin ingin menolak pengembalian ini?'
      )
    ) {
      return;
    }

    try {
      setActionLoading(true);

      await api.put(
        `/admin/transactions/${selectedReturn.id}/return`,
        {
          decision,
          condition: selectedReturn.kondisi || 'baik',
        }
      );

      setSelectedReturn(null);

      setFeedback({
        type: 'success',
        message: approved
          ? 'Pengembalian berhasil dikonfirmasi.'
          : 'Pengembalian berhasil ditolak.',
      });

      await fetchTransactions();
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error.response?.data?.message ||
          'Gagal memproses pengembalian.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const getImage = (item) => {
    return item.foto || getMedicineImage(item.obat);
  };

  const renderMedicineImage = (item, size = 'h-24 w-24') => {
    const image = getImage(item);

    return (
      <div className={`${size} rounded-xl bg-white border border-gray-200 flex items-center justify-center overflow-hidden shrink-0`}>
        {image ? (
          <img
            src={image}
            alt={item.obat}
            className="h-full w-full object-contain p-2"
          />
        ) : (
          <span className="text-xs text-gray-400">FOTO</span>
        )}
      </div>
    );
  };

  const renderActionButton = (onClick, label, color) => (
    <button
      type="button"
      disabled={actionLoading}
      onClick={onClick}
      className={`px-6 py-3 rounded-xl text-white text-sm font-bold transition disabled:opacity-50 ${color}`}
    >
      {actionLoading ? 'Memproses...' : label}
    </button>
  );

  // ========================================
  // DETAIL PENGAJUAN
  // ========================================

  if (!isReturnsTab && selectedSubmission) {
    const item = selectedSubmission;

    return (
      <div className="w-full" style={{ fontFamily: "'Inter', sans-serif" }}>
        <button
          type="button"
          onClick={() => setSelectedSubmission(null)}
          className="mb-6 text-blue-600 font-semibold hover:underline"
        >
          ← Kembali ke Daftar Pengajuan
        </button>

        <h1 className="text-3xl font-bold text-black mb-7">
          Detail Pengajuan
        </h1>

        <div className="bg-white rounded-2xl border border-blue-100 shadow-lg p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-6 mb-9">
            {renderMedicineImage(item)}

            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-blue-600">
                {item.obat}
              </h2>

              <p className="text-sm text-gray-500 mt-2">
                ID Transaksi: #{item.id}
              </p>

              <div className="mt-3">
                <StatusBadge status={item.status} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block font-bold mb-2">
                Nama Mahasiswa
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {item.nama || '-'}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-2">
                NIM
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {item.nim || '-'}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-2">
                Kelas
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {item.kelas || '-'}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-2">
                Jenis Transaksi
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {item.type === 'pinjam' ? 'Peminjaman' : 'Pengambilan'}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-2">
                Jumlah
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {item.jumlah} item
              </div>
            </div>

            <div>
              <label className="block font-bold mb-2">
                Tanggal Pengajuan
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {formatDate(item.tanggal)}
              </div>
            </div>

            {item.type === 'pinjam' && (
              <div>
                <label className="block font-bold mb-2">
                  Batas Pengembalian
                </label>
                <div className="p-4 rounded-xl bg-gray-100">
                  {formatDate(item.due_date)}
                </div>
              </div>
            )}

            <div>
              <label className="block font-bold mb-2">
                Nomor Telepon
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {item.phone || '-'}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <label className="block font-bold mb-2">
              Alasan Pengajuan
            </label>
            <div className="p-4 rounded-xl bg-gray-100 min-h-20">
              {item.alasan || '-'}
            </div>
          </div>

          {item.status === 'menunggu' && (
            <div className="mt-9 flex flex-wrap justify-end gap-3">
              {renderActionButton(
                () => handleSubmissionDecision('approve'),
                'Setuju',
                'bg-blue-600 hover:bg-blue-700'
              )}

              {renderActionButton(
                () => handleSubmissionDecision('reject'),
                'Tolak',
                'bg-red-500 hover:bg-red-600'
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ========================================
  // DETAIL PENGEMBALIAN
  // ========================================

  if (isReturnsTab && selectedReturn) {
    const item = selectedReturn;

    return (
      <div className="w-full" style={{ fontFamily: "'Inter', sans-serif" }}>
        <button
          type="button"
          onClick={() => setSelectedReturn(null)}
          className="mb-6 text-blue-600 font-semibold hover:underline"
        >
          ← Kembali ke Daftar Pengembalian
        </button>

        <h1 className="text-3xl font-bold text-black mb-7">
          Detail Pengembalian
        </h1>

        <div className="bg-white rounded-2xl border border-blue-100 shadow-lg p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-6 mb-9">
            {renderMedicineImage(item)}

            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-blue-600">
                {item.obat}
              </h2>

              <p className="text-sm text-gray-500 mt-2">
                ID Transaksi: #{item.id}
              </p>

              <StatusBadge status={item.status} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block font-bold mb-2">
                Nama Mahasiswa
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {item.nama || '-'}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-2">
                NIM
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {item.nim || '-'}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-2">
                Kelas
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {item.class_name || item.kelas || '-'}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-2">
                Jumlah Barang
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {item.jumlah} item
              </div>
            </div>

            <div>
              <label className="block font-bold mb-2">
                Tanggal Peminjaman
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {formatDate(item.pickup_date)}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-2">
                Batas Pengembalian
              </label>
              <div className="p-4 rounded-xl bg-gray-100">
                {formatDate(item.due_date)}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <label className="block font-bold mb-2">
              Kondisi Barang
            </label>

            <select
              value={item.kondisi || 'baik'}
              disabled={item.status === 'dikembalikan'}
              onChange={(e) =>
                setSelectedReturn((prev) => ({
                  ...prev,
                  kondisi: e.target.value,
                }))
              }
              className="w-full p-4 rounded-xl bg-gray-100 border border-gray-200 outline-none focus:border-blue-500"
            >
              <option value="baik">Baik / Utuh</option>
              <option value="rusak">Rusak</option>
            </select>
          </div>

          {item.status !== 'dikembalikan' && (
            <div className="mt-9 flex flex-wrap justify-end gap-3">
              {renderActionButton(
                () => handleReturnDecision('approve'),
                'Konfirmasi Pengembalian',
                'bg-blue-600 hover:bg-blue-700'
              )}

              {renderActionButton(
                () => handleReturnDecision('reject'),
                'Tolak',
                'bg-red-500 hover:bg-red-600'
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ========================================
  // DAFTAR PENGAJUAN / PENGEMBALIAN
  // ========================================

  const currentList = isReturnsTab ? returnsList : submissions;

  return (
    <div className="w-full" style={{ fontFamily: "'Inter', sans-serif" }}>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-7">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-black">
            {isReturnsTab ? 'Detail Pengembalian' : 'Daftar Pengajuan'}
          </h1>

          <p className="text-sm text-gray-500 mt-2">
            {isReturnsTab
              ? 'Daftar permintaan pengembalian barang mahasiswa.'
              : 'Daftar pengajuan pengambilan dan peminjaman mahasiswa.'}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={fetchTransactions}
          className="px-5 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {feedback.message && (
        <div
          className={`mb-5 p-4 rounded-xl text-sm ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-green-50 text-green-700 border border-green-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-x-auto">
        <table className="w-full min-w-[750px] border-collapse text-center">
          <thead>
            <tr className="bg-blue-600 text-white text-sm">
              <th className="py-4 px-5 text-left">Mahasiswa</th>
              <th className="py-4 px-4">Tanggal</th>
              <th className="py-4 px-4">Obat</th>
              <th className="py-4 px-4">Status</th>
              <th className="py-4 px-4">Detail</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="py-12 text-gray-500">
                  Memuat data...
                </td>
              </tr>
            ) : currentList.length === 0 ? (
              <tr>
                <td colSpan="5" className="py-12 text-gray-500">
                  {isReturnsTab
                    ? 'Belum ada permintaan pengembalian.'
                    : 'Belum ada pengajuan mahasiswa.'}
                </td>
              </tr>
            ) : (
              currentList.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-gray-100 hover:bg-blue-50/50 text-sm"
                >
                  <td className="py-4 px-5 text-left">
                    <div className="font-bold text-black">
                      {item.nama || '-'}
                    </div>

                    <div className="text-xs text-gray-500 mt-1">
                      {item.nim || '-'}
                    </div>
                  </td>

                  <td className="py-4 px-4">
                    {formatDate(item.tanggal)}
                  </td>

                  <td className="py-4 px-4 font-semibold">
                    {item.obat || '-'}
                  </td>

                  <td className="py-4 px-4">
                    <StatusBadge status={item.status} />
                  </td>

                  <td className="py-4 px-4">
                    <button
                      type="button"
                      onClick={() =>
                        isReturnsTab
                          ? setSelectedReturn(item)
                          : setSelectedSubmission(item)
                      }
                      className="px-4 py-2 rounded-lg bg-blue-50 text-blue-600 font-bold hover:bg-blue-100"
                    >
                      Lihat Detail
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-5 text-sm text-gray-500">
        Total data: <b>{currentList.length}</b>
      </div>
    </div>
  );
}
