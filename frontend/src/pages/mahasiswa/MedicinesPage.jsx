import { useState, useEffect } from 'react';
import obatService from '../../services/obatService';
import transaksiService from '../../services/transaksiService';

export default function MedicinesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');

  // State modal pengajuan
  const [selectedItem, setSelectedItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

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

  const filteredItems = items.filter((item) => {
    const matchName = item.name?.toLowerCase().includes(search.toLowerCase());
    const itemType = (item.type || 'sekali_pakai').toLowerCase();
    const matchType = filterType === 'all' || itemType === filterType;
    return matchName && matchType;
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Katalog P3K & Alat Medis</h1>
          <p className="text-sm text-slate-500">Pilih obat P3K atau alat kesehatan yang tersedia untuk diambil/dipinjam.</p>
        </div>

        {/* Filter & Pencarian */}
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari obat / alat..."
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="all">Semua Kategori</option>
            <option value="sekali_pakai">Obat P3K (Sekali Pakai)</option>
            <option value="pinjam">Alat Medis (Pinjam)</option>
          </select>
        </div>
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
        <div className="py-12 text-center text-slate-500">Memuat katalog...</div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          Item medis tidak ditemukan.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => {
            const stock = item.stock ?? item.quantity ?? 0;
            const kind = (item.type || 'sekali_pakai').toLowerCase();
            const imageSrc = item.image_url || item.imageUrl || item.image;

            return (
              <div
                key={item.id || item._id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col"
              >
                {imageSrc ? (
                  <img
                    src={imageSrc}
                    alt={item.name}
                    className="w-full h-40 object-cover bg-slate-100"
                  />
                ) : (
                  <div className="w-full h-40 bg-teal-50 flex items-center justify-center text-teal-600 font-semibold text-sm">
                    {kind === 'pinjam' ? 'Alat Medis' : 'Obat P3K'}
                  </div>
                )}

                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`px-2 py-0.5 text-xs font-semibold rounded-full uppercase ${
                          kind === 'pinjam'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-teal-100 text-teal-700'
                        }`}
                      >
                        {kind === 'pinjam' ? 'Pinjam Alat' : 'Sekali Pakai'}
                      </span>
                      <span className="text-xs font-medium text-slate-500">Stok: {stock}</span>
                    </div>
                    <h2 className="font-bold text-slate-800">{item.name}</h2>
                    {item.category && (
                      <span className="text-[11px] text-slate-400">Kategori: {item.category}</span>
                    )}
                    {item.description && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.description}</p>
                    )}
                  </div>

                  <button
                    disabled={stock <= 0}
                    onClick={() => handleOpenModal(item)}
                    className="w-full py-2 text-sm font-semibold rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition disabled:bg-slate-200 disabled:text-slate-400"
                  >
                    {stock > 0 ? (kind === 'pinjam' ? 'Pinjam Alat' : 'Ambil P3K') : 'Stok Habis'}
                  </button>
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
            <h3 className="text-lg font-bold text-slate-800">
              Ajukan {selectedItem.name}
            </h3>

            <form onSubmit={handleSubmitRequest} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Jumlah (Tersedia: {selectedItem.stock ?? selectedItem.quantity ?? 1})
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedItem.stock ?? selectedItem.quantity ?? 1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Keperluan / Keluhan
                </label>
                <textarea
                  rows={3}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Pusing saat praktikum di Lab / Pinjam tandu kegiatan HIMATIK"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg disabled:opacity-50"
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