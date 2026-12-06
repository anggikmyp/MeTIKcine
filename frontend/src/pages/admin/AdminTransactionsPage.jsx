import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';

import betadineImg from '../../assets/betadine.jpg';
import minyakKayuPutihImg from '../../assets/minyakkayuputih.png';
import panadolImg from '../../assets/panadol.png';
import pembalutImg from '../../assets/pembalut.jpg';
import plasterImg from '../../assets/plaster.png';
import promagImg from '../../assets/promag.jpg';
import termometerImg from '../../assets/termometer.png';

function getLocalMedicineImage(name = '') {
  const normalized = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (normalized.includes('betadine')) return betadineImg;
  if (normalized.includes('minyakkayuputih') || normalized.includes('kayuputih')) {
    return minyakKayuPutihImg;
  }
  if (normalized.includes('panadol')) return panadolImg;
  if (normalized.includes('pembalut')) return pembalutImg;
  if (normalized.includes('plaster') || normalized.includes('plester')) {
    return plasterImg;
  }
  if (normalized.includes('promag') || normalized.includes('promaag')) {
    return promagImg;
  }
  if (normalized.includes('termometer') || normalized.includes('thermometer')) {
    return termometerImg;
  }
  return null;
}

function getMedicineThumbClass(name = '') {
  const normalized = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (normalized.includes('plaster') || normalized.includes('plester')) {
    return 'h-full w-full object-contain p-1 scale-115 mix-blend-multiply';
  }
  return 'h-full w-full object-contain p-1.5 mix-blend-multiply';
}

const FALLBACK_SUBMISSIONS = [
  {
    id: 1,
    nama: 'Nadia Rahma',
    nim: '2507431012',
    kelas: 'TMD 3B',
    tanggal: '12/02/26',
    obat: 'Panadol',
    jumlah: 1,
    alasan: 'Sakit kepala setelah praktikum di lab.',
    status: 'Menunggu',
    foto: panadolImg,
  },
  {
    id: 2,
    nama: 'Bima Pratama',
    nim: '2507431024',
    kelas: 'TMD 3A',
    tanggal: '12/02/26',
    obat: 'Minyak Kayu Putih',
    jumlah: 1,
    alasan: 'Masuk angin dan pusing.',
    status: 'Selesai',
    foto: minyakKayuPutihImg,
  },
  {
    id: 3,
    nama: 'Salsa Amelia',
    nim: '2507431036',
    kelas: 'TMD 3B',
    tanggal: '12/02/26',
    obat: 'Promag',
    jumlah: 2,
    alasan: 'Nyeri lambung / maag.',
    status: 'Selesai',
    foto: promagImg,
  },
  {
    id: 4,
    nama: 'Rizky Hidayat',
    nim: '2507431048',
    kelas: 'TI 3A',
    tanggal: '12/02/26',
    obat: 'Betadine',
    jumlah: 1,
    alasan: 'Luka lecet ringan saat olahraga.',
    status: 'Menunggu',
    foto: betadineImg,
  },
  {
    id: 5,
    nama: 'Aulia Putri',
    nim: '2507431060',
    kelas: 'TMD 3B',
    tanggal: '12/02/26',
    obat: 'Plaster Luka',
    jumlah: 2,
    alasan: 'Menutup luka kecil di jari.',
    status: 'Batal',
    foto: plasterImg,
  },
];

const FALLBACK_RETURNS = [
  {
    id: 101,
    nama: 'Nadia Rahma',
    nim: '2507431012',
    tanggal: '12/02/26',
    obat: 'Termometer',
    jumlah: 1,
    kondisi: 'Alat menyala normal dan dalam kondisi baik.',
    status: 'Dipinjam',
    foto: termometerImg,
  },
  {
    id: 102,
    nama: 'Bima Pratama',
    nim: '2507431024',
    tanggal: '12/02/26',
    obat: 'Minyak Kayu Putih',
    jumlah: 1,
    kondisi: 'Botol utuh, isi masih tersisa setengah, tutup rapat.',
    status: 'Selesai',
    foto: minyakKayuPutihImg,
  },
  {
    id: 103,
    nama: 'Salsa Amelia',
    nim: '2507431036',
    tanggal: '12/02/26',
    obat: 'Promag',
    jumlah: 1,
    kondisi: 'Kemasan utuh dan tidak rusak.',
    status: 'Selesai',
    foto: promagImg,
  },
  {
    id: 104,
    nama: 'Rizky Hidayat',
    nim: '2507431048',
    tanggal: '12/02/26',
    obat: 'Betadine',
    jumlah: 1,
    kondisi: 'Botol dalam kondisi baik tanpa kebocoran.',
    status: 'Dipinjam',
    foto: betadineImg,
  },
  {
    id: 105,
    nama: 'Dimas Saputra',
    nim: '2507431072',
    tanggal: '12/02/26',
    obat: 'Pembalut',
    jumlah: 1,
    kondisi: 'Belum diserahkan kembali ke posko layanan TIK.',
    status: 'Belum dikembalikan',
    foto: pembalutImg,
  },
];

export default function AdminTransactionsPage() {
  const [searchParams] = useSearchParams();
  const isReturnsTab = searchParams.get('tab') === 'returns';

  const [submissions, setSubmissions] = useState(FALLBACK_SUBMISSIONS);
  const [returnsList, setReturnsList] = useState(FALLBACK_RETURNS);

  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [loading, setLoading] = useState(false);

  const formatDate = (rawDate) => {
    if (!rawDate) return '12/02/26';
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return rawDate;
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(-2);
    return `${dd}/${mm}/${yy}`;
  };

  const fetchTransactions = async () => {
    try {
      const res = await api.get('/transactions');
      const list = res.data?.data || res.data;
      if (Array.isArray(list) && list.length > 0) {
        const mappedSubmissions = list.map((item, idx) => {
          const medicineName = item.medicine?.name || 'Panadol';
          return {
            id: item.id || idx + 1,
            nama: item.user?.name || item.user?.username || 'Mahasiswa TIK',
            nim: item.user?.nim || '2507431001',
            kelas: item.user?.kelas || item.kelas || 'TMD 3B',
            tanggal: formatDate(item.created_at || item.date),
            obat: medicineName,
            jumlah: item.quantity || item.jumlah || 1,
            alasan: item.reason || item.alasan || '-',
            status: item.status || 'Menunggu',
            foto:
              item.medicine?.image_url ||
              item.medicine?.image ||
              getLocalMedicineImage(medicineName) ||
              null,
          };
        });
        setSubmissions(mappedSubmissions);

        const mappedReturns = list.map((item, idx) => {
          const medicineName = item.medicine?.name || 'Termometer';
          return {
            id: item.id || idx + 100,
            nama: item.user?.name || item.user?.username || 'Mahasiswa TIK',
            nim: item.user?.nim || '2507431001',
            tanggal: formatDate(item.return_date || item.created_at),
            obat: medicineName,
            jumlah: item.quantity || item.jumlah || 1,
            kondisi: item.condition || item.notes || 'Kondisi baik dan lengkap.',
            status: item.return_status || 'Dipinjam',
            foto:
              item.medicine?.image_url ||
              item.medicine?.image ||
              getLocalMedicineImage(medicineName) ||
              null,
          };
        });
        setReturnsList(mappedReturns);
      }
    } catch {
      //
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  useEffect(() => {
    setSelectedSubmission(null);
    setSelectedReturn(null);
  }, [isReturnsTab]);

  const handleSubmissionDecision = async (decision) => {
    if (!selectedSubmission) return;
    setLoading(true);
    const nextStatus = decision === 'approve' ? 'Selesai' : 'Batal';

    try {
      await api.put(`/transactions/${selectedSubmission.id}`, {
        status: decision === 'approve' ? 'approved' : 'rejected',
      });
      await fetchTransactions();
    } catch {
      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === selectedSubmission.id
            ? { ...item, status: nextStatus }
            : item
        )
      );
    } finally {
      setLoading(false);
      setSelectedSubmission(null);
    }
  };

  const handleReturnDecision = async (decision) => {
    if (!selectedReturn) return;
    setLoading(true);
    const nextStatus =
      decision === 'approve' ? 'Selesai' : 'Belum dikembalikan';

    try {
      await api.put(`/transactions/${selectedReturn.id}/return`, {
        status: decision === 'approve' ? 'returned' : 'unreturned',
      });
      await fetchTransactions();
    } catch {
      setReturnsList((prev) =>
        prev.map((item) =>
          item.id === selectedReturn.id ? { ...item, status: nextStatus } : item
        )
      );
    } finally {
      setLoading(false);
      setSelectedReturn(null);
    }
  };

  const renderSubmissionBadge = (status) => {
    const normalized = String(status).toLowerCase();
    if (
      normalized === 'selesai' ||
      normalized === 'approved' ||
      normalized === 'disetujui'
    ) {
      return (
        <span className="inline-flex items-center justify-center w-[132px] h-[34px] rounded-md bg-[#98F591] text-[#15803D] text-[13px] font-bold">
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
        <span className="inline-flex items-center justify-center w-[132px] h-[34px] rounded-md bg-[#FCA5A5] text-[#DC2626] text-[13px] font-bold">
          Batal
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-[132px] h-[34px] rounded-md bg-[#FDE09B] text-[#D97706] text-[13px] font-bold">
        Menunggu
      </span>
    );
  };

  const renderReturnBadge = (status) => {
    const normalized = String(status).toLowerCase();
    if (normalized === 'selesai' || normalized === 'returned') {
      return (
        <span className="inline-flex items-center justify-center w-[136px] h-[36px] rounded-md bg-[#98F591] text-[#15803D] text-[13px] font-bold">
          Selesai
        </span>
      );
    }
    if (
      normalized === 'belum dikembalikan' ||
      normalized === 'unreturned' ||
      normalized === 'batal'
    ) {
      return (
        <span className="inline-flex items-center justify-center w-[136px] min-h-[38px] px-2 py-1 rounded-md bg-[#FCA5A5] text-[#DC2626] text-[12px] font-bold leading-tight text-center">
          Belum
          <br />
          dikembalikan
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-[136px] h-[36px] rounded-md bg-[#FDE09B] text-[#D97706] text-[13px] font-bold">
        Dipinjam
      </span>
    );
  };

  if (!isReturnsTab && selectedSubmission) {
    const detailSubmissionFoto =
      selectedSubmission.foto || getLocalMedicineImage(selectedSubmission.obat);

    return (
      <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
        <div className="mb-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedSubmission(null)}
              aria-label="Kembali ke Daftar Pengajuan"
              className="inline-flex items-center gap-1.5 text-black hover:text-[#2563EB] transition cursor-pointer focus:outline-none"
            >
              <span className="h-5 w-[3px] bg-current rounded-full" />
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16 5l-9 7 9 7V5z" />
              </svg>
            </button>
            <h1 className="text-[32px] sm:text-[36px] font-bold text-black">
              Detail Pengajuan
            </h1>
          </div>
          <p className="text-[18px] font-bold text-black mt-1 pl-7">
            Daftar Pengajuan
          </p>
        </div>

        <div className="w-full rounded-2xl bg-white p-8 sm:p-11 border border-blue-100/80 shadow-[0_6px_28px_rgba(37,99,235,0.14)]">
          <div className="flex flex-wrap items-center gap-7 sm:gap-9 mb-8">
            <div className="h-[118px] w-[118px] rounded-xl bg-white border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
              {detailSubmissionFoto ? (
                <img
                  src={detailSubmissionFoto}
                  alt={selectedSubmission.obat}
                  className={getMedicineThumbClass(selectedSubmission.obat)}
                />
              ) : (
                <span className="text-[13px] font-bold text-gray-400">FOTO</span>
              )}
            </div>
            <h2 className="text-[28px] sm:text-[32px] font-bold text-[#2563EB]">
              {selectedSubmission.obat}
            </h2>
          </div>

          <div className="mb-6">
            <label className="block text-[16px] font-bold text-black mb-2">
              Nama &amp; NIM
            </label>
            <div className="w-full min-h-[44px] rounded-xl bg-[#E5E7EB] px-4 py-2.5 text-[14px] font-medium text-gray-800 flex items-center">
              {selectedSubmission.nama} - {selectedSubmission.nim}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-[16px] font-bold text-black mb-2">
              Kelas
            </label>
            <div className="w-full min-h-[44px] rounded-xl bg-[#E5E7EB] px-4 py-2.5 text-[14px] font-medium text-gray-800 flex items-center">
              {selectedSubmission.kelas}
            </div>
          </div>

          <div className="flex flex-wrap items-start gap-8 sm:gap-10 mb-8">
            <div>
              <label className="block text-[16px] font-bold text-black mb-2">
                Jumlah
              </label>
              <div className="h-[72px] w-[76px] rounded-xl bg-[#E5E7EB] flex items-center justify-center text-[18px] font-bold text-gray-800">
                {selectedSubmission.jumlah}
              </div>
            </div>

            <div className="flex-1 min-w-[240px] max-w-[340px]">
              <label className="block text-[16px] font-bold text-black mb-2">
                Alasan
              </label>
              <div className="min-h-[72px] w-full rounded-xl bg-[#E5E7EB] p-3.5 text-[14px] font-medium text-gray-800">
                {selectedSubmission.alasan}
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-4">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSubmissionDecision('approve')}
              className="w-[124px] h-[44px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-[14px] font-bold shadow-sm transition disabled:opacity-60 cursor-pointer"
            >
              Setuju
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSubmissionDecision('reject')}
              className="w-[124px] h-[44px] rounded-xl bg-white hover:bg-blue-50 text-[#2563EB] text-[14px] font-bold border border-[#60A5FA] transition disabled:opacity-60 cursor-pointer"
            >
              Tidak
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isReturnsTab && selectedReturn) {
    const detailReturnFoto =
      selectedReturn.foto || getLocalMedicineImage(selectedReturn.obat);

    return (
      <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
        <div className="mb-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedReturn(null)}
              aria-label="Kembali ke Detail Pengembalian"
              className="inline-flex items-center gap-1.5 text-black hover:text-[#2563EB] transition cursor-pointer focus:outline-none"
            >
              <span className="h-5 w-[3px] bg-current rounded-full" />
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16 5l-9 7 9 7V5z" />
              </svg>
            </button>
            <h1 className="text-[32px] sm:text-[36px] font-bold text-black">
              Edit Detail Pengambilan
            </h1>
          </div>
          <p className="text-[18px] font-bold text-black mt-1 pl-7">
            Detail Pengembalian
          </p>
        </div>

        <div className="w-full rounded-2xl bg-white p-8 sm:p-11 border border-blue-100/80 shadow-[0_6px_28px_rgba(37,99,235,0.14)]">
          <div className="flex flex-wrap items-center gap-7 sm:gap-9 mb-8">
            <div className="h-[118px] w-[118px] rounded-xl bg-white border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
              {detailReturnFoto ? (
                <img
                  src={detailReturnFoto}
                  alt={selectedReturn.obat}
                  className={getMedicineThumbClass(selectedReturn.obat)}
                />
              ) : (
                <span className="text-[13px] font-bold text-gray-400">FOTO</span>
              )}
            </div>
            <h2 className="text-[28px] sm:text-[32px] font-bold text-[#2563EB]">
              {selectedReturn.obat}
            </h2>
          </div>

          <div className="mb-6">
            <label className="block text-[16px] font-bold text-black mb-2">
              Nama &amp; NIM
            </label>
            <div className="w-full min-h-[44px] rounded-xl bg-[#E5E7EB] px-4 py-2.5 text-[14px] font-medium text-gray-800 flex items-center">
              {selectedReturn.nama} - {selectedReturn.nim}
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-start gap-8 md:gap-10 mb-8">
            <div className="w-full md:max-w-[500px]">
              <label
                htmlFor="return-condition"
                className="block text-[16px] font-bold text-black mb-2"
              >
                Kondisi
              </label>
              <textarea
                id="return-condition"
                rows={4}
                value={selectedReturn.kondisi}
                onChange={(e) =>
                  setSelectedReturn((prev) => ({
                    ...prev,
                    kondisi: e.target.value,
                  }))
                }
                className="w-full rounded-xl bg-[#E5E7EB] p-4 text-[14px] font-medium text-gray-800 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition resize-none"
              />
            </div>

            <div>
              <label className="block text-[16px] font-bold text-black mb-2">
                Jumlah
              </label>
              <div className="h-[88px] w-[82px] rounded-xl bg-[#E5E7EB] flex items-center justify-center text-[18px] font-bold text-gray-800">
                {selectedReturn.jumlah}
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-4">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleReturnDecision('approve')}
              className="w-[124px] h-[44px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-[14px] font-bold shadow-sm transition disabled:opacity-60 cursor-pointer"
            >
              Setuju
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleReturnDecision('reject')}
              className="w-[124px] h-[44px] rounded-xl bg-white hover:bg-blue-50 text-[#2563EB] text-[14px] font-bold border border-[#60A5FA] transition disabled:opacity-60 cursor-pointer"
            >
              Tidak
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isReturnsTab) {
    return (
      <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
        <h1 className="text-[32px] sm:text-[36px] font-bold text-black mb-7">
          Detail Pengembalian
        </h1>

        <div className="w-full overflow-x-auto">
          <table className="w-full table-fixed border-collapse text-center">
            <thead>
              <tr className="bg-[#2563EB] text-white text-[15px] font-bold">
                <th className="w-[26%] py-4 px-5 rounded-l-xl text-left">
                  Mahasiswa
                </th>
                <th className="w-[17%] py-4 px-4 text-center">Tanggal</th>
                <th className="w-[25%] py-4 px-4 text-center">Obat</th>
                <th className="w-[24%] py-4 px-4 text-center">Status</th>
                <th className="w-[8%] py-4 px-5 rounded-r-xl text-center">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-white" />
                </th>
              </tr>
            </thead>
            <tbody>
              {returnsList.map((row) => {
                const rowFoto = row.foto || getLocalMedicineImage(row.obat);

                return (
                  <tr
                    key={row.id}
                    className="text-[15px] font-bold text-gray-900 hover:bg-blue-50/40 transition"
                  >
                    <td className="py-4 px-5 text-left">
                      <div className="flex items-center gap-3.5 text-left">
                        <div className="h-[64px] w-[64px] rounded-xl bg-white border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
                          {rowFoto ? (
                            <img
                              src={rowFoto}
                              alt={row.obat}
                              className={getMedicineThumbClass(row.obat)}
                            />
                          ) : (
                            <span className="text-[11px] font-bold text-gray-400">
                              FOTO
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="text-[16px] font-bold text-black leading-tight">
                            {row.nama}
                          </div>
                          <div className="text-[13px] font-semibold text-gray-800 mt-0.5">
                            {row.nim}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center font-bold text-gray-900">
                      {row.tanggal}
                    </td>
                    <td className="py-4 px-4 text-center font-bold text-gray-900">
                      {row.obat}
                    </td>
                    <td className="py-4 px-4 text-center">
                      {renderReturnBadge(row.status)}
                    </td>
                    <td className="py-4 px-5 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedReturn(row)}
                        title="Edit Detail Pengambilan"
                        className="inline-flex items-center justify-center p-2 text-[#2563EB] hover:bg-blue-100/70 rounded-lg transition cursor-pointer"
                      >
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1.003 1.003 0 000-1.42l-2.34-2.34a1.003 1.003 0 00-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
      <h1 className="text-[32px] sm:text-[36px] font-bold text-black mb-7">
        Daftar Pengajuan
      </h1>

      <div className="w-full overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-center">
          <thead>
            <tr className="bg-[#2563EB] text-white text-[15px] font-bold">
              <th className="w-[26%] py-4 px-5 rounded-l-xl text-left">
                Mahasiswa
              </th>
              <th className="w-[17%] py-4 px-4 text-center">Tanggal</th>
              <th className="w-[25%] py-4 px-4 text-center">Obat</th>
              <th className="w-[24%] py-4 px-4 text-center">Status</th>
              <th className="w-[8%] py-4 px-5 rounded-r-xl text-center">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-white" />
              </th>
            </tr>
          </thead>
          <tbody>
            {submissions.map((row) => {
              const rowFoto = row.foto || getLocalMedicineImage(row.obat);

              return (
                <tr
                  key={row.id}
                  className="text-[15px] font-bold text-gray-900 hover:bg-blue-50/40 transition"
                >
                  <td className="py-4 px-5 text-left">
                    <div className="flex items-center gap-3.5 text-left">
                      <div className="h-[64px] w-[64px] rounded-xl bg-white border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
                        {rowFoto ? (
                          <img
                            src={rowFoto}
                            alt={row.obat}
                            className={getMedicineThumbClass(row.obat)}
                          />
                        ) : (
                          <span className="text-[11px] font-bold text-gray-400">
                            FOTO
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="text-[16px] font-bold text-black leading-tight">
                          {row.nama}
                        </div>
                        <div className="text-[13px] font-semibold text-gray-800 mt-0.5">
                          {row.nim}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-center font-bold text-gray-900">
                    {row.tanggal}
                  </td>
                  <td className="py-4 px-4 text-center font-bold text-gray-900">
                    {row.obat}
                  </td>
                  <td className="py-4 px-4 text-center">
                    {renderSubmissionBadge(row.status)}
                  </td>
                  <td className="py-4 px-5 text-center">
                    <button
                      type="button"
                      onClick={() => setSelectedSubmission(row)}
                      title="Lihat Detail Pengajuan"
                      className="inline-flex items-center justify-center p-2 text-[#2563EB] hover:bg-blue-100/70 rounded-lg transition cursor-pointer"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1.003 1.003 0 000-1.42l-2.34-2.34a1.003 1.003 0 00-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z" />
                      </svg>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}