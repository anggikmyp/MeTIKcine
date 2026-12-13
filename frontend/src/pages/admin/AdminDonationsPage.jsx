
import { useCallback, useEffect, useMemo, useState } from 'react';
import donasiService from '../../services/donasiService';

// Foto bawaan jika donasi tidak menyertakan foto.
import betadineImg from '../../assets/betadine.jpg';
import minyakKayuPutihImg from '../../assets/minyakkayuputih.png';
import panadolImg from '../../assets/panadol.png';
import pembalutImg from '../../assets/pembalut.jpg';
import plasterImg from '../../assets/plaster.png';
import promagImg from '../../assets/promag.jpg';
import termometerImg from '../../assets/termometer.png';

function normalizeName(value = '') {
  return String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getLocalMedicineImage(name = '') {
  const normalized = normalizeName(name);

  if (normalized.includes('betadine')) return betadineImg;

  if (
    normalized.includes('minyakkayuputih') ||
    normalized.includes('kayuputih')
  ) {
    return minyakKayuPutihImg;
  }

  if (normalized.includes('panadol')) return panadolImg;
  if (normalized.includes('pembalut')) return pembalutImg;

  if (
    normalized.includes('plaster') ||
    normalized.includes('plester')
  ) {
    return plasterImg;
  }

  if (
    normalized.includes('promag') ||
    normalized.includes('promaag')
  ) {
    return promagImg;
  }

  if (
    normalized.includes('termometer') ||
    normalized.includes('thermometer')
  ) {
    return termometerImg;
  }

  return null;
}

function getErrorMessage(error, fallback) {
  return (
    error.response?.data?.error?.message ||
    error.response?.data?.message ||
    error.message ||
    fallback
  );
}

// Menyesuaikan field database dengan field yang digunakan halaman.
function mapDonation(item) {
  const medicineName =
    item.medicine_name ||
    item.medicine?.name ||
    item.nama_obat ||
    'Nama obat tidak tersedia';

  const description =
    item.condition_desc ||
    item.description ||
    '';

  const photoUrl =
    item.foto_url ||
    item.image_url ||
    item.image ||
    null;

  return {
    id: item.id,

    nama:
      item.user_name ||
      item.user?.name ||
      item.donor_name ||
      'Mahasiswa',

    nim:
      item.nim ||
      item.user?.nim ||
      '-',

    noTelp:
      item.phone ||
      item.no_telp ||
      item.user?.phone ||
      '-',

    obat: medicineName,

    jumlah: Number(item.qty ?? item.quantity ?? item.jumlah ?? 0),

    tanggalKadaluarsa:
      item.expiry_date ||
      item.expired_date ||
      '-',

    jenisKondisi:
      item.condition_type === 'sisa'
        ? 'Sisa pemakaian'
        : 'Baru',

    keterangan: description,

    status: item.status || 'menunggu',

    foto:
      photoUrl ||
      getLocalMedicineImage(medicineName),

    adminNote: item.admin_note || '',
  };
}

function formatStatus(status) {
  const labels = {
    menunggu: 'Menunggu',
    diterima: 'Diterima',
    ditolak: 'Ditolak',
    dibatalkan: 'Dibatalkan',
  };

  return labels[status] || status;
}

export default function AdminDonationsPage() {
  const [donations, setDonations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDonation, setSelectedDonation] = useState(null);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // =====================================================
  // AMBIL DATA DONASI
  // =====================================================

  const fetchDonations = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await donasiService.getAll();

      // Backend mengirim: { data: [...] }
      const rows = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response)
          ? response
          : [];

      const mapped = rows.map(mapDonation);

      setDonations(mapped);

      // Perbarui detail yang sedang dibuka jika datanya berubah.
      setSelectedDonation((current) => {
        if (!current) return null;

        return mapped.find((item) => item.id === current.id) || null;
      });
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Gagal mengambil data donasi dari server.'
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDonations();
  }, [fetchDonations]);

  // =====================================================
  // SETUJUI / TOLAK DONASI
  // =====================================================

  const handleDonationDecision = async (decision) => {
    if (!selectedDonation || processing) return;

    const donation = selectedDonation;
    const isApprove = decision === 'approve';

    const confirmation = window.confirm(
      isApprove
        ? `Setujui donasi ${donation.obat} dari ${donation.nama}? Stok obat akan ditambahkan.`
        : `Tolak donasi ${donation.obat} dari ${donation.nama}?`
    );

    if (!confirmation) return;

    setProcessing(true);
    setError('');
    setSuccess('');

    try {
      if (isApprove) {
        // Backend menerima medicine_id 'baru'
        // untuk mencari atau membuat obat baru.
        await donasiService.verify(
          donation.id,
          'baru',
          'sekali_pakai',
          ''
        );

        setSuccess(
          'Donasi berhasil diterima. Obat baru telah ditambahkan ke daftar obat.'
        );
      } else {
        await donasiService.reject(donation.id, '');

        setSuccess('Donasi berhasil ditolak.');
      }

      setSelectedDonation(null);

      await fetchDonations();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Gagal memproses donasi. Silakan coba lagi.'
        )
      );
    } finally {
      setProcessing(false);
    }
  };

  // =====================================================
  // PENCARIAN
  // =====================================================

  const filteredDonations = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    if (!keyword) return donations;

    return donations.filter((item) =>
      [
        item.obat,
        item.nama,
        item.nim,
        item.status,
      ].some((value) =>
        String(value || '').toLowerCase().includes(keyword)
      )
    );
  }, [donations, searchQuery]);

  const pendingCount = donations.filter(
    (item) => item.status === 'menunggu'
  ).length;

  // =====================================================
  // DETAIL DONASI
  // =====================================================

  if (selectedDonation) {
    const detailFoto = selectedDonation.foto;

    const fallbackDetailFoto = getLocalMedicineImage(
      selectedDonation.obat
    );

    return (
      <div
        className="w-full"
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        <div className="mb-7">
          <button
            type="button"
            onClick={() => {
              setSelectedDonation(null);
              setError('');
              setSuccess('');
            }}
            className="mb-4 font-semibold text-blue-600 hover:text-blue-800"
          >
            ← Kembali ke daftar donasi
          </button>

          <h1 className="text-[32px] sm:text-[36px] font-bold text-black">
            Detail Donasi
          </h1>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700">
            {success}
          </div>
        )}

        <div className="w-full rounded-2xl border border-blue-100 bg-white p-6 shadow-sm sm:p-10">
          <div className="mb-8 flex flex-wrap items-center gap-7">
            <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-gray-50">
              {detailFoto ? (
                <img
                  src={detailFoto}
                  alt={selectedDonation.obat}
                  className="h-full w-full object-contain p-2"
                  onError={(event) => {
                    if (
                      fallbackDetailFoto &&
                      event.currentTarget.src !== fallbackDetailFoto
                    ) {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = fallbackDetailFoto;
                    } else {
                      event.currentTarget.style.display = 'none';
                    }
                  }}
                />
              ) : (
                <span className="text-sm text-gray-400">
                  Tidak ada foto
                </span>
              )}
            </div>

            <div>
              <h2 className="text-2xl font-bold text-blue-600 sm:text-3xl">
                {selectedDonation.obat}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Status: {formatStatus(selectedDonation.status)}
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block font-bold">
                Nama Mahasiswa
              </label>
              <div className="rounded-xl bg-gray-100 p-4">
                {selectedDonation.nama}
              </div>
            </div>

            <div>
              <label className="mb-2 block font-bold">
                NIM
              </label>
              <div className="rounded-xl bg-gray-100 p-4">
                {selectedDonation.nim}
              </div>
            </div>

            <div>
              <label className="mb-2 block font-bold">
                Nomor Telepon
              </label>
              <div className="rounded-xl bg-gray-100 p-4">
                {selectedDonation.noTelp}
              </div>
            </div>

            <div>
              <label className="mb-2 block font-bold">
                Jumlah Donasi
              </label>
              <div className="rounded-xl bg-gray-100 p-4">
                {selectedDonation.jumlah}
              </div>
            </div>

            <div>
              <label className="mb-2 block font-bold">
                Tanggal Kedaluwarsa
              </label>
              <div className="rounded-xl bg-gray-100 p-4">
                {selectedDonation.tanggalKadaluarsa}
              </div>
            </div>

            <div>
              <label className="mb-2 block font-bold">
                Kondisi Obat
              </label>
              <div className="rounded-xl bg-gray-100 p-4">
                {selectedDonation.jenisKondisi}
              </div>
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 block font-bold">
              Keterangan
            </label>

            <div className="min-h-20 rounded-xl bg-gray-100 p-4">
              {selectedDonation.keterangan?.trim() || '-'}
            </div>
          </div>

          {selectedDonation.adminNote && (
            <div className="mt-5">
              <label className="mb-2 block font-bold">
                Catatan Admin
              </label>

              <div className="rounded-xl bg-gray-100 p-4">
                {selectedDonation.adminNote}
              </div>
            </div>
          )}

          {selectedDonation.status === 'menunggu' && (
            <div className="mt-8 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                disabled={processing}
                onClick={() => handleDonationDecision('reject')}
                className="rounded-xl border border-red-500 px-6 py-3 font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {processing ? 'Memproses...' : 'Tolak Donasi'}
              </button>

              <button
                type="button"
                disabled={processing}
                onClick={() => handleDonationDecision('approve')}
                className="rounded-xl bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {processing ? 'Memproses...' : 'Setujui Donasi'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =====================================================
  // DAFTAR DONASI
  // =====================================================

  return (
    <div
      className="w-full"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold text-black sm:text-[36px]">
            Daftar Donasi
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            {pendingCount} donasi menunggu verifikasi
          </p>
        </div>

        <button
          type="button"
          onClick={fetchDonations}
          disabled={loading}
          className="rounded-xl border border-blue-500 px-5 py-3 font-bold text-blue-600 hover:bg-blue-50 disabled:opacity-50"
        >
          {loading ? 'Memuat...' : 'Muat Ulang'}
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700">
          {success}
        </div>
      )}

      <input
        type="text"
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder="Cari nama mahasiswa, NIM, atau nama obat..."
        className="mb-7 w-full rounded-xl border border-blue-400 bg-white p-4 outline-none focus:ring-2 focus:ring-blue-200"
      />

      {loading ? (
        <div className="rounded-xl bg-white p-10 text-center text-gray-500">
          Memuat data donasi...
        </div>
      ) : filteredDonations.length === 0 ? (
        <div className="rounded-xl border bg-white p-10 text-center text-gray-500">
          {donations.length === 0
            ? 'Belum ada pengajuan donasi dari mahasiswa.'
            : 'Donasi tidak ditemukan.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDonations.map((item) => {
            const fallbackImage = getLocalMedicineImage(item.obat);

            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="mb-4 flex h-44 items-center justify-center overflow-hidden rounded-lg bg-gray-50">
                  {item.foto ? (
                    <img
                      src={item.foto}
                      alt={item.obat}
                      className="h-full w-full object-contain p-3"
                      onError={(event) => {
                        if (
                          fallbackImage &&
                          event.currentTarget.src !== fallbackImage
                        ) {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = fallbackImage;
                        } else {
                          event.currentTarget.style.display = 'none';
                        }
                      }}
                    />
                  ) : (
                    <span className="text-sm text-gray-400">
                      Tidak ada foto
                    </span>
                  )}
                </div>

                <h2 className="text-lg font-bold text-black">
                  {item.obat}
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                  {item.nama}
                </p>

                <p className="text-sm text-gray-500">
                  NIM: {item.nim}
                </p>

                <p className="mt-2 text-sm text-gray-600">
                  Jumlah: <strong>{item.jumlah}</strong>
                </p>

                <div className="mt-3">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                      item.status === 'menunggu'
                        ? 'bg-yellow-100 text-yellow-700'
                        : item.status === 'diterima'
                          ? 'bg-green-100 text-green-700'
                          : item.status === 'ditolak'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {formatStatus(item.status)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedDonation(item);
                    setError('');
                    setSuccess('');
                  }}
                  className="mt-5 w-full rounded-lg bg-blue-600 py-2.5 font-bold text-white hover:bg-blue-700"
                >
                  Detail Donasi
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
