
import { useState, useEffect, useCallback, useMemo } from 'react';
import transaksiService from '../../services/transaksiService';
import donasiService from '../../services/donasiService';

const STATUS_CONFIG = {
  menunggu: {
    label: 'Menunggu Verifikasi',
    color: 'bg-amber-100 text-amber-700',
    description: 'Pengajuan kamu sedang menunggu pemeriksaan admin.',
  },
  disetujui: {
    label: 'Disetujui',
    color: 'bg-emerald-100 text-emerald-700',
    description: 'Pengajuan disetujui. Silakan ikuti instruksi pengambilan.',
  },
  ditolak: {
    label: 'Ditolak',
    color: 'bg-red-100 text-red-700',
    description: 'Pengajuan ditolak oleh admin.',
  },
  diserahkan: {
    label: 'Sudah Diserahkan',
    color: 'bg-blue-100 text-blue-700',
    description: 'Obat atau alat sudah diserahkan kepada kamu.',
  },
  dikembalikan: {
    label: 'Sudah Dikembalikan',
    color: 'bg-emerald-100 text-emerald-700',
    description: 'Pengembalian sudah dikonfirmasi oleh admin.',
  },
  dibatalkan: {
    label: 'Dibatalkan',
    color: 'bg-slate-100 text-slate-600',
    description: 'Pengajuan ini sudah dibatalkan.',
  },
  diterima: {
    label: 'Diterima',
    color: 'bg-emerald-100 text-emerald-700',
    description: 'Donasi sudah diterima dan diverifikasi oleh admin.',
  },
};

const FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'pinjam', label: 'Dipinjam' },
  { id: 'ambil', label: 'Diambil' },
  { id: 'donasi', label: 'Donasi' },
];

function normalize(value, fallback = '') {
  return String(value ?? fallback).trim().toLowerCase();
}

function getStatus(status) {
  const key = normalize(status, 'menunggu');

  return STATUS_CONFIG[key] || {
    label: status || 'Menunggu',
    color: 'bg-slate-100 text-slate-700',
    description: '',
  };
}

function getList(response) {
  const payload = response?.data ?? response;

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.transactions)) return payload.transactions;
  if (Array.isArray(payload?.donations)) return payload.donations;
  if (Array.isArray(payload?.items)) return payload.items;

  return [];
}

function isReturnRequested(value) {
  return (
    value === true ||
    Number(value) === 1 ||
    normalize(value) === 'true'
  );
}

function formatDate(value) {
  if (!value) return '-';

  const date = String(value).slice(0, 10);
  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return '-';

  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getTransactionKind(trx) {
  const type = normalize(
    trx.type || trx.medicine_type || trx.transaction_type,
    'ambil'
  );

  return type === 'pinjam' ? 'pinjam' : 'ambil';
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [donations, setDonations] = useState([]);
  const [activeFilter, setActiveFilter] = useState('semua');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState('');

  const [feedback, setFeedback] = useState({
    type: '',
    message: '',
  });

  const fetchHistory = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const results = await Promise.allSettled([
        transaksiService.getAll(),
        donasiService.getAll(),
      ]);

      if (results[0].status === 'fulfilled') {
        setTransactions(getList(results[0].value));
      } else {
        throw results[0].reason;
      }

      if (results[1].status === 'fulfilled') {
        setDonations(getList(results[1].value));
      } else {
        // Riwayat transaksi tetap ditampilkan jika riwayat donasi gagal.
        setDonations([]);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          err.response?.data?.error?.message ||
          'Gagal memuat riwayat pengajuan.',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();

    const interval = setInterval(() => {
      fetchHistory(false);
    }, 15000);

    return () => clearInterval(interval);
  }, [fetchHistory]);

  // DATA RIWAYAT YANG SUDAH DIGABUNG
  const history = useMemo(() => {
    const transactionItems = transactions.map((trx) => ({
      ...trx,
      historyType: getTransactionKind(trx),
      isDonation: false,
    }));

    const donationItems = donations.map((don) => ({
      ...don,
      historyType: 'donasi',
      isDonation: true,
    }));

    return [...transactionItems, ...donationItems].sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime();
      const dateB = new Date(b.created_at || 0).getTime();

      return dateB - dateA;
    });
  }, [transactions, donations]);

  // JUMLAH FILTER
  const filterCounts = useMemo(() => ({
    semua: history.length,
    pinjam: history.filter((item) => item.historyType === 'pinjam').length,
    ambil: history.filter((item) => item.historyType === 'ambil').length,
    donasi: history.filter((item) => item.historyType === 'donasi').length,
  }), [history]);

  // DATA SESUAI FILTER AKTIF
  const filteredHistory = useMemo(() => {
    if (activeFilter === 'semua') return history;

    return history.filter(
      (item) => item.historyType === activeFilter
    );
  }, [history, activeFilter]);

  // STATISTIK
  const pendingCount = history.filter(
    (item) => normalize(item.status) === 'menunggu'
  ).length;

  const borrowedCount = history.filter((item) => {
    return (
      item.historyType === 'pinjam' &&
      normalize(item.status) === 'diserahkan' &&
      !isReturnRequested(item.return_requested)
    );
  }).length;

  const completedCount = transactions.filter((trx) => {
    const status = normalize(trx.status);
    return status === 'dikembalikan' || status === 'selesai';
  }).length;

  // MEMBATALKAN PENGAJUAN
  const handleCancel = async (item) => {
    const id = item.id ?? item._id;

    if (!window.confirm('Batalkan pengajuan ini?')) return;

    setActionLoading(String(id));
    setFeedback({ type: '', message: '' });

    try {
      if (item.isDonation) {
        await donasiService.cancel(id);
      } else {
        await transaksiService.cancel(id);
      }

      setFeedback({
        type: 'success',
        message: 'Pengajuan berhasil dibatalkan.',
      });

      await fetchHistory(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          err.response?.data?.error?.message ||
          'Gagal membatalkan pengajuan.',
      });
    } finally {
      setActionLoading('');
    }
  };

  // MAHASISWA MENGAJUKAN PENGEMBALIAN
  const handleRequestReturn = async (id) => {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin mengajukan pengembalian alat medis ini?'
    );

    if (!confirmed) return;

    setActionLoading(String(id));
    setFeedback({ type: '', message: '' });

    try {
      await transaksiService.requestReturn(id);

      setFeedback({
        type: 'success',
        message:
          'Pengajuan pengembalian berhasil dikirim. Silakan serahkan alat kepada admin untuk diperiksa.',
      });

      await fetchHistory(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          err.response?.data?.error?.message ||
          'Gagal mengajukan pengembalian.',
      });

      await fetchHistory(false);
    } finally {
      setActionLoading('');
    }
  };

  return (
    <div className="w-full max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-6">

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900">
            Riwayat Pengajuan
          </h1>

          <p className="text-sm sm:text-base text-slate-500 mt-1">
            Pantau pengajuan peminjaman, pengambilan obat, dan donasi kamu.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchHistory(false)}
          disabled={refreshing}
          className="w-fit px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
        >
          {refreshing ? 'Memperbarui...' : '↻ Perbarui'}
        </button>
      </div>

      {/* FEEDBACK */}
      {feedback.message && (
        <div
          className={`p-4 rounded-xl text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-red-50 text-red-600 border-red-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* STATISTIK */}
      {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-sm text-slate-500">
              Total Riwayat
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-1">
              {history.length}
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <p className="text-sm text-amber-700">
              Menunggu Verifikasi
            </p>
            <p className="text-3xl font-bold text-amber-700 mt-1">
              {pendingCount}
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
            <p className="text-sm text-blue-700">
              Alat Sedang Dipinjam
            </p>
            <p className="text-3xl font-bold text-blue-700 mt-1">
              {borrowedCount}
            </p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
            <p className="text-sm text-emerald-700">
              Pengembalian Selesai
            </p>
            <p className="text-3xl font-bold text-emerald-700 mt-1">
              {completedCount}
            </p>
          </div>

        </div>
      )}

      {/* FILTER RIWAYAT */}
      {!loading && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Filter Riwayat
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Pilih kategori riwayat yang ingin ditampilkan.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {FILTERS.map((filter) => {
                const active = activeFilter === filter.id;

                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setActiveFilter(filter.id)}
                    className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                      active
                        ? 'bg-[#2864D8] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {filter.label}

                    <span
                      className={`ml-2 ${
                        active ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {filterCounts[filter.id]}
                    </span>
                  </button>
                );
              })}
            </div>

          </div>
        </section>
      )}

      {/* LOADING */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl py-16 text-center text-slate-500">
          Memuat riwayat pengajuan...
        </div>
      ) : filteredHistory.length === 0 ? (

        /* EMPTY STATE */
        <div className="bg-white rounded-2xl border border-slate-200 p-10 sm:p-14 text-center">
          <div className="text-4xl mb-3">📋</div>

          <h3 className="font-semibold text-slate-800">
            {activeFilter === 'semua'
              ? 'Belum Ada Riwayat'
              : `Belum Ada Riwayat ${FILTERS.find((f) => f.id === activeFilter)?.label}`}
          </h3>

          <p className="text-sm text-slate-500 mt-2">
            Riwayat pengajuan kamu akan muncul di sini.
          </p>
        </div>

      ) : (

        /* DAFTAR RIWAYAT */
        <div className="space-y-4">

          {filteredHistory.map((item) => {
            const id = item.id ?? item._id;

            const status = normalize(item.status, 'menunggu');
            const config = getStatus(status);

            const isDonation = item.isDonation;
            const kind = item.historyType;

            const isPending = status === 'menunggu';

            const isBorrowed =
              kind === 'pinjam' &&
              status === 'diserahkan';

            const returnRequested = isReturnRequested(
              item.return_requested
            );

            const canRequestReturn =
              isBorrowed && !returnRequested;

            const waitingReturn =
              isBorrowed && returnRequested;

            const medicineName =
              item.medicine_name ||
              item.medicine?.name ||
              item.medicineName ||
              'Item Medis';

            const quantity = item.qty ?? item.quantity ?? 1;

            const reason = isDonation
              ? item.condition_desc || 'Donasi obat'
              : item.reason || item.notes || '-';

            const adminNote =
              item.admin_note || item.adminNote;

            const returnCondition =
              normalize(item.return_condition);

            const dueDate =
              item.due_date || item.return_date;

            return (
              <article
                key={`${isDonation ? 'donasi' : 'transaksi'}-${id}`}
                className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
              >
                <div className="p-5 sm:p-6">

                  {/* NAMA ITEM DAN STATUS */}
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">

                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-base sm:text-lg break-words">
                        {medicineName}
                      </h3>

                      <p className="text-sm text-slate-500 mt-1">
                        {isDonation
                          ? 'Donasi Obat'
                          : kind === 'pinjam'
                            ? 'Peminjaman Alat Medis'
                            : 'Pengambilan Obat'}
                        {' · '}
                        Jumlah: {quantity}
                      </p>

                      {isDonation && item.expiry_date && (
                        <p className="text-xs text-slate-500 mt-1">
                          Kedaluwarsa: {formatDate(item.expiry_date)}
                        </p>
                      )}

                      {!isDonation && dueDate && kind === 'pinjam' && (
                        <p className="text-xs text-slate-500 mt-1">
                          Batas pengembalian: {formatDate(dueDate)}
                        </p>
                      )}

                      {item.created_at && (
                        <p className="text-xs text-slate-400 mt-1">
                          Tanggal pengajuan: {formatDate(item.created_at)}
                        </p>
                      )}
                    </div>

                    <span
                      className={`w-fit shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold ${config.color}`}
                    >
                      {config.label}
                    </span>

                  </div>

                  {/* INFORMASI */}
                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">

                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-xs text-slate-500 mb-1">
                        {isDonation ? 'Keterangan Donasi' : 'Alasan Pengajuan'}
                      </p>

                      <p className="text-sm text-slate-700 break-words">
                        {reason}
                      </p>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-xs text-slate-500 mb-1">
                        Informasi Status
                      </p>

                      <p className="text-sm text-slate-700">
                        {config.description}
                      </p>
                    </div>

                  </div>

                  {/* MENUNGGU PENGEMBALIAN */}
                  {waitingReturn && (
                    <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200">
                      <p className="font-semibold text-amber-800 text-sm">
                        ⏳ Menunggu Verifikasi Pengembalian
                      </p>

                      <p className="text-xs text-amber-700 mt-1">
                        Permintaan pengembalian sudah dikirim.
                        Silakan serahkan alat kepada admin dan tunggu pemeriksaan.
                      </p>
                    </div>
                  )}

                  {/* PENGEMBALIAN SELESAI */}
                  {status === 'dikembalikan' && (
                    <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                      <p className="font-semibold text-emerald-800 text-sm">
                        ✓ Pengembalian Selesai
                      </p>

                      <p className="text-xs text-emerald-700 mt-1">
                        {returnCondition === 'rusak'
                          ? 'Admin mencatat alat dalam kondisi rusak. Stok tidak ditambahkan.'
                          : returnCondition === 'baik'
                            ? 'Alat telah dikonfirmasi dalam kondisi baik dan stok sudah diperbarui.'
                            : 'Pengembalian telah dikonfirmasi oleh admin.'}
                      </p>
                    </div>
                  )}

                  {/* CATATAN ADMIN */}
                  {adminNote && (
                    <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-100">
                      <p className="text-xs font-bold text-blue-700 mb-1">
                        Catatan Admin
                      </p>

                      <p className="text-sm text-blue-800 break-words">
                        {adminNote}
                      </p>
                    </div>
                  )}

                  {/* TOMBOL AKSI */}
                  <div className="flex flex-wrap justify-end gap-2 mt-5">

                    {isPending && (
                      <button
                        type="button"
                        disabled={actionLoading === String(id)}
                        onClick={() => handleCancel(item)}
                        className="px-4 py-2.5 text-xs font-semibold text-red-600 border border-red-200 rounded-xl hover:bg-red-50 disabled:opacity-50 transition"
                      >
                        {actionLoading === String(id)
                          ? 'Memproses...'
                          : 'Batalkan Pengajuan'}
                      </button>
                    )}

                    {canRequestReturn && (
                      <button
                        type="button"
                        disabled={actionLoading === String(id)}
                        onClick={() => handleRequestReturn(id)}
                        className="px-4 py-2.5 text-xs font-semibold text-white bg-teal-600 rounded-xl hover:bg-teal-700 disabled:opacity-50 transition"
                      >
                        {actionLoading === String(id)
                          ? 'Memproses...'
                          : 'Ajukan Pengembalian'}
                      </button>
                    )}

                    {waitingReturn && (
                      <button
                        type="button"
                        disabled
                        className="px-4 py-2.5 text-xs font-semibold text-amber-700 bg-amber-100 rounded-xl cursor-not-allowed"
                      >
                        Pengembalian Diajukan
                      </button>
                    )}

                  </div>

                </div>
              </article>
            );
          })}

        </div>
      )}

    </div>
  );
}
