import { useState, useEffect, useRef } from 'react';
import obatService from '../../services/obatService';
import transaksiService from '../../services/transaksiService';

import betadineImg from '../../assets/betadine.jpg';
import minyakKayuPutihImg from '../../assets/minyakkayuputih.png';
import panadolImg from '../../assets/panadol.png';
import pembalutImg from '../../assets/pembalut.jpg';
import plasterImg from '../../assets/plaster.png';
import promagImg from '../../assets/promag.jpg';
import termometerImg from '../../assets/termometer.png';

const CATEGORIES = [
  'Semua',
  'Demam & Sakit kepala',
  'Pereda Nyeri',
  'Flu Batuk & Pilek',
  'Pencernaan',
  'Vitamin',
  'Alergi',
  'Kesehatan wanita',
  'THT & Mata',
  'P3K',
  'Alat Kesehatan',
  'Obat Herbal',
];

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

export default function MedicinesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all'); 
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  // State modal pengajuan pinjam / ambil
  const [selectedItem, setSelectedItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const categoryScrollRef = useRef(null);

  const fetchMedicines = async () => {
    setLoading(true);
    try {
      const res = await obatService.getAll();
      const list = res.medicines || res.data || res;
      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal memuat daftar obat & alat.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, []);

  const scrollCategories = (direction) => {
    if (!categoryScrollRef.current) return;
    const offset = direction === 'left' ? -220 : 220;
    categoryScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const filteredItems = items.filter((item) => {
    const matchName = item.name?.toLowerCase().includes(search.toLowerCase());
    const itemType = (item.type || 'sekali_pakai').toLowerCase();
    const matchType = filterType === 'all' || itemType === filterType;
    const matchCategory =
      selectedCategory === 'Semua' ||
      (item.category || '').toLowerCase() === selectedCategory.toLowerCase();
    return matchName && matchType && matchCategory;
  });

  const handleOpenModal = (item) => {
    setSelectedItem(item);
    setQuantity(1);
    setNotes('');
    setFeedback({ type: '', message: '' });
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      await transaksiService.create({
        medicine_id: selectedItem.id || selectedItem._id,
        quantity: Number(quantity),
        type: selectedItem.type || 'sekali_pakai',
        notes,
      });
      setFeedback({
        type: 'success',
        message: `Berhasil mengajukan ${selectedItem.name}. Silakan cek menu Riwayat.`,
      });
      setSelectedItem(null);
      fetchMedicines();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal mengajukan permintaan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-10 pt-8 pb-16">
      {/* Bar Filter Tipe (Kiri) & Pencarian (Kanan) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition cursor-pointer ${
              filterType === 'all'
                ? 'bg-[#1D63DC] text-white border-[#1D63DC] shadow-xs'
                : 'bg-white text-gray-800 border-gray-800 hover:bg-gray-50'
            }`}
          >
            Semua
          </button>

          <button
            type="button"
            onClick={() => setFilterType('pinjam')}
            className={`px-5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition cursor-pointer ${
              filterType === 'pinjam'
                ? 'bg-[#1D63DC] text-white border-[#1D63DC] shadow-xs'
                : 'bg-white text-gray-800 border-gray-800 hover:bg-gray-50'
            }`}
          >
            Dapat dipinjam
          </button>

          <button
            type="button"
            onClick={() => setFilterType('sekali_pakai')}
            className={`px-5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition cursor-pointer ${
              filterType === 'sekali_pakai'
                ? 'bg-[#1D63DC] text-white border-[#1D63DC] shadow-xs'
                : 'bg-white text-gray-800 border-gray-800 hover:bg-gray-50'
            }`}
          >
            Dapat diambil
          </button>
        </div>

        {/* Input Search Pil Bulat */}
        <div className="relative w-full md:w-[360px]">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="w-4 h-4 text-[#1D63DC] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          >
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-white border border-[#1D63DC]/70 rounded-full text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1D63DC]"
          />
        </div>
      </div>

      {/* Bar Kategori Horizontal dengan Panah Kiri & Kanan */}
      <div className="mt-7 pb-3 border-b border-gray-200 flex items-center gap-3">
        <button
          type="button"
          aria-label="Geser kategori ke kiri"
          onClick={() => scrollCategories('left')}
          className="text-[#1D63DC] hover:text-[#154BB0] p-1 shrink-0 cursor-pointer"
        >
          ◀
        </button>

        <div
          ref={categoryScrollRef}
          className="flex items-center gap-5 overflow-x-auto no-scrollbar whitespace-nowrap flex-1 py-1"
        >
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`text-xs sm:text-[13px] transition cursor-pointer ${
                  isActive
                    ? 'font-bold text-gray-950'
                    : 'font-normal text-gray-600 hover:text-gray-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label="Geser kategori ke kanan"
          onClick={() => scrollCategories('right')}
          className="text-[#1D63DC] hover:text-[#154BB0] p-1 shrink-0 cursor-pointer"
        >
          ▶
        </button>
      </div>

      {/* Notifikasi Feedback */}
      {feedback.message && (
        <div
          className={`mt-5 p-3.5 rounded-xl text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-red-50 text-red-600 border-red-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Grid Produk 5 Kolom */}
      {loading ? (
        <div className="py-16 text-center text-gray-500 text-sm">Memuat katalog obat...</div>
      ) : filteredItems.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-gray-200 bg-gray-50 p-12 text-center text-gray-500 text-sm">
          Produk tidak ditemukan pada kategori atau pencarian ini.
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-8">
          {filteredItems.map((item) => {
            const stock = item.stock ?? item.quantity ?? 0;
            const isAvailable = stock > 0;
            const kind = (item.type || 'sekali_pakai').toLowerCase();
            const imageSrc =
              item.image_url ||
              item.imageUrl ||
              item.image ||
              getLocalMedicineImage(item.name);

            return (
              <div key={item.id || item._id} className="flex flex-col">
                {/* Kotak Gambar + Pil Status Tersedia/Habis di Bawah Gambar */}
                <div className="relative">
                  <div className="w-full aspect-square rounded-2xl bg-white border border-gray-200 overflow-hidden flex items-center justify-center">
                    {imageSrc ? (
                      <img
                        src={imageSrc}
                        alt={item.name}
                        className="w-full h-full object-contain p-3 mix-blend-multiply"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#B3B3B3]" />
                    )}
                  </div>

                  {/* Badge Tersedia / Habis menempel di bawah kotak gambar */}
                  <span
                    className={`absolute -bottom-2.5 left-4 px-4 py-0.5 rounded-full text-[11px] font-bold text-white shadow-xs ${
                      isAvailable ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                    }`}
                  >
                    {isAvailable ? 'Tersedia' : 'Habis'}
                  </span>
                </div>

                {/* Detail Produk */}
                <div className="mt-4 px-1 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="text-sm sm:text-[15px] font-bold text-gray-950 leading-snug line-clamp-1">
                      {item.name}
                    </h2>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Kondisi: {item.condition || 'Baik'}
                    </p>
                    <p className="text-xs font-bold text-gray-900 mt-2">
                      Jumlah : {stock}
                    </p>
                  </div>

                  {/* Tombol Pinjam / Ambil di Pojok Kanan Bawah */}
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => handleOpenModal(item)}
                      className={`px-4 py-1 rounded-full text-[11px] font-semibold transition ${
                        isAvailable
                          ? 'bg-[#34D399] hover:bg-[#10B981] text-gray-950 cursor-pointer shadow-2xs'
                          : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      {kind === 'pinjam' ? 'Pinjam' : 'Ambil'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Form Pengajuan */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">
                {selectedItem.type === 'pinjam' ? 'Pinjam' : 'Ambil'} {selectedItem.name}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#1D63DC]">
                Stok: {selectedItem.stock ?? 1}
              </span>
            </div>

            {selectedItem.description && (
              <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-xl">
                {selectedItem.description}
              </p>
            )}

            <form onSubmit={handleSubmitRequest} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Jumlah yang diajukan
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedItem.stock ?? 1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D63DC]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Keperluan / Keluhan
                </label>
                <textarea
                  rows={3}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Pusing saat praktikum di Lab / Pinjam alat untuk kegiatan HIMATIK"
                  className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D63DC]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1D63DC] hover:bg-[#1752B8] rounded-xl disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Mengirim...' : 'Kirim Pengajuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}