import { useEffect, useState } from 'react';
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

const FALLBACK_DONATIONS = [
  {
    id: 1,
    nama: 'Nadia Rahma',
    nim: '2507431012',
    obat: 'Betadine',
    noTelp: '081234567890',
    jumlah: 2,
    status: 'Menunggu',
    foto: betadineImg,
  },
  {
    id: 2,
    nama: 'Bima Pratama',
    nim: '2507431024',
    obat: 'Minyak Kayu Putih',
    noTelp: '081345678901',
    jumlah: 3,
    status: 'Menunggu',
    foto: minyakKayuPutihImg,
  },
  {
    id: 3,
    nama: 'Salsa Amelia',
    nim: '2507431036',
    obat: 'Panadol',
    noTelp: '081456789012',
    jumlah: 4,
    status: 'Menunggu',
    foto: panadolImg,
  },
  {
    id: 4,
    nama: 'Rizky Hidayat',
    nim: '2507431048',
    obat: 'Promag',
    noTelp: '081567890123',
    jumlah: 2,
    status: 'Menunggu',
    foto: promagImg,
  },
  {
    id: 5,
    nama: 'Aulia Putri',
    nim: '2507431060',
    obat: 'Plaster Luka',
    noTelp: '081678901234',
    jumlah: 5,
    status: 'Menunggu',
    foto: plasterImg,
  },
  {
    id: 6,
    nama: 'Dimas Saputra',
    nim: '2507431072',
    obat: 'Termometer',
    noTelp: '081789012345',
    jumlah: 1,
    status: 'Menunggu',
    foto: termometerImg,
  },
];

export default function AdminDonationsPage() {
  const [donations, setDonations] = useState(FALLBACK_DONATIONS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchDonations = async () => {
    try {
      const res = await api.get('/donations');
      const list = res.data?.data || res.data;
      if (Array.isArray(list) && list.length > 0) {
        setDonations(
          list.map((item, idx) => {
            const medicineName =
              item.medicine?.name || item.medicine_name || 'Panadol';
            return {
              id: item.id || idx + 1,
              nama:
                item.user?.name ||
                item.user?.username ||
                item.donor_name ||
                'Mahasiswa TIK',
              nim: item.user?.nim || item.nim || '2507431001',
              obat: medicineName,
              noTelp:
                item.phone || item.no_telp || item.user?.phone || '081234567890',
              jumlah: item.quantity || item.jumlah || 1,
              status: item.status || 'Menunggu',
              foto:
                item.image_url ||
                item.image ||
                item.medicine?.image_url ||
                getLocalMedicineImage(medicineName) ||
                null,
            };
          })
        );
      }
    } catch {
      //
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  const handleDonationDecision = async (decision) => {
    if (!selectedDonation) return;
    setLoading(true);
    const nextStatus = decision === 'approve' ? 'Disetujui' : 'Ditolak';

    try {
      await api.put(`/donations/${selectedDonation.id}`, {
        status: decision === 'approve' ? 'approved' : 'rejected',
      });
      await fetchDonations();
    } catch {
      setDonations((prev) =>
        prev.map((item) =>
          item.id === selectedDonation.id ? { ...item, status: nextStatus } : item
        )
      );
    } finally {
      setLoading(false);
      setSelectedDonation(null);
    }
  };

  if (selectedDonation) {
    const detailFoto =
      selectedDonation.foto || getLocalMedicineImage(selectedDonation.obat);

    return (
      <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
        <div className="mb-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedDonation(null)}
              aria-label="Kembali ke Daftar Donasi"
              className="inline-flex items-center gap-1.5 text-black hover:text-[#2563EB] transition cursor-pointer focus:outline-none"
            >
              <span className="h-5 w-[3px] bg-current rounded-full" />
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16 5l-9 7 9 7V5z" />
              </svg>
            </button>
            <h1 className="text-[32px] sm:text-[36px] font-bold text-black">
              Edit Detail Donasi
            </h1>
          </div>
          <p className="text-[18px] font-bold text-black mt-1 pl-7">Donasi</p>
        </div>

        <div className="w-full rounded-2xl bg-white p-8 sm:p-11 border border-blue-100/80 shadow-[0_6px_28px_rgba(37,99,235,0.14)]">
          <div className="flex flex-wrap items-center gap-7 sm:gap-9 mb-8">
            <div className="h-[118px] w-[118px] rounded-xl bg-white border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
              {detailFoto ? (
                <img
                  src={detailFoto}
                  alt={selectedDonation.obat}
                  className="h-full w-full object-contain p-2 mix-blend-multiply"
                />
              ) : (
                <span className="text-[13px] font-bold text-gray-400">FOTO</span>
              )}
            </div>
            <h2 className="text-[28px] sm:text-[32px] font-bold text-[#2563EB]">
              {selectedDonation.obat}
            </h2>
          </div>

          <div className="mb-6">
            <label className="block text-[16px] font-bold text-black mb-2">
              Nama &amp; NIM
            </label>
            <div className="w-full min-h-[44px] rounded-xl bg-[#E5E7EB] px-4 py-2.5 text-[14px] font-medium text-gray-800 flex items-center">
              {selectedDonation.nama} - {selectedDonation.nim}
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-start gap-8 md:gap-10 mb-8">
            <div className="w-full md:max-w-[500px]">
              <label className="block text-[16px] font-bold text-black mb-2">
                No Telp
              </label>
              <div className="min-h-[82px] w-full rounded-xl bg-[#E5E7EB] p-4 text-[14px] font-medium text-gray-800 break-words">
                {selectedDonation.noTelp}
              </div>
            </div>

            <div>
              <label className="block text-[16px] font-bold text-black mb-2">
                Jumlah
              </label>
              <div className="h-[82px] w-[82px] rounded-xl bg-[#E5E7EB] flex items-center justify-center text-[18px] font-bold text-gray-800">
                {selectedDonation.jumlah}
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-4">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDonationDecision('approve')}
              className="w-[124px] h-[44px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-[14px] font-bold shadow-sm transition disabled:opacity-60 cursor-pointer"
            >
              Setuju
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDonationDecision('reject')}
              className="w-[124px] h-[44px] rounded-xl bg-white hover:bg-blue-50 text-[#2563EB] text-[14px] font-bold border border-[#60A5FA] transition disabled:opacity-60 cursor-pointer"
            >
              Tidak
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredDonations = donations.filter(
    (item) =>
      item.obat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.nim).toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
      <h1 className="text-[32px] sm:text-[36px] font-bold text-black mb-6">
        Daftar Donasi
      </h1>

      <div className="relative w-full mb-8">
        <span className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[#2563EB]">
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
            />
          </svg>
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari Obat"
          className="w-full h-[50px] rounded-xl bg-white pl-14 pr-5 text-[15px] font-medium text-gray-800 placeholder-[#3B82F6] border border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 transition"
        />
      </div>

      {filteredDonations.length === 0 ? (
        <div className="py-16 text-center text-gray-500 font-medium">
          Donasi "{searchQuery}" tidak ditemukan.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10 w-full">
          {filteredDonations.map((item) => {
            const cardFoto = item.foto || getLocalMedicineImage(item.obat);

            return (
              <div key={item.id} className="flex flex-col">
                <div className="w-full aspect-[4/3] rounded-xl bg-white border border-gray-200 flex items-center justify-center mb-3.5 overflow-hidden">
                  {cardFoto ? (
                    <img
                      src={cardFoto}
                      alt={item.obat}
                      className="h-full w-full object-contain p-3 mix-blend-multiply"
                    />
                  ) : (
                    <span className="text-[14px] font-bold text-gray-400 tracking-wide">
                      FOTO
                    </span>
                  )}
                </div>

                <h2 className="text-[17px] font-bold text-black leading-snug">
                  {item.nama}
                </h2>

                <div className="mt-0.5 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-gray-800 leading-tight">
                      {item.nim}
                    </p>
                    <p className="text-[11px] font-semibold text-gray-800 mt-0.5">
                      {item.obat}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedDonation(item)}
                    className="h-[28px] min-w-[74px] rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] px-3 text-[11px] font-bold text-white transition cursor-pointer shrink-0"
                  >
                    Detail
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}