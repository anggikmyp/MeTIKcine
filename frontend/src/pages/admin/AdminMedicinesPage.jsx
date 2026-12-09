import { useEffect, useRef, useState } from 'react';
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

const FALLBACK_MEDICINES = [
  {
    id: 1,
    name: 'Minyak Kayu Putih',
    stock: 3,
    unit: '5 dus',
    condition: 'Baik',
    description: 'Minyak kayu putih untuk meredakan masuk angin dan pusing.',
    image: minyakKayuPutihImg,
  },
  {
    id: 2,
    name: 'Bodrek',
    stock: 0,
    unit: 'strip',
    condition: 'Baik',
    description: 'Obat pereda sakit kepala dan demam.',
    image: null,
  },
  {
    id: 3,
    name: 'Oskadon',
    stock: 7,
    unit: 'strip',
    condition: 'Baik',
    description: 'Obat sakit kepala dan nyeri otot.',
    image: null,
  },
  {
    id: 4,
    name: 'Promag',
    stock: 7,
    unit: 'strip',
    condition: 'Baik',
    description: 'Obat pereda gejala sakit maag dan asam lambung.',
    image: promagImg,
  },
  {
    id: 5,
    name: 'Betadine',
    stock: 5,
    unit: 'botol',
    condition: 'Baik',
    description: 'Antiseptik luka luar.',
    image: betadineImg,
  },
  {
    id: 6,
    name: 'Panadol',
    stock: 20,
    unit: 'strip',
    condition: 'Baik',
    description: 'Pereda demam dan sakit kepala.',
    image: panadolImg,
  },
  {
    id: 7,
    name: 'Pembalut',
    stock: 25,
    unit: 'pack',
    condition: 'Baik',
    description: 'Kebutuhan kesehatan darurat.',
    image: pembalutImg,
  },
  {
    id: 8,
    name: 'Plaster Luka',
    stock: 30,
    unit: 'box',
    condition: 'Baik',
    description: 'Plester penutup luka ringan.',
    image: plasterImg,
  },
  {
    id: 9,
    name: 'Termometer',
    stock: 2,
    unit: 'unit',
    condition: 'Baik',
    description: 'Alat ukur suhu tubuh.',
    image: termometerImg,
  },
];

export default function AdminMedicinesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const fileInputRef = useRef(null);

  const isAddMode = searchParams.get('action') === 'add';

  const [medicines, setMedicines] = useState(FALLBACK_MEDICINES);
  const [searchQuery, setSearchQuery] = useState('');

  const [editingMedicine, setEditingMedicine] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    stock: '',
    description: '',
  });

  const [addForm, setAddForm] = useState({
    name: '',
    stock: '',
    unit: '',
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const fetchMedicines = async () => {
    try {
      const res = await api.get('/medicines');
      const list = res.data?.data || res.data;
      if (Array.isArray(list) && list.length > 0) {
        setMedicines(
          list.map((item) => ({
            id: item.id,
            name: item.name,
            stock: item.stock ?? 0,
            unit: item.unit || 'pcs',
            condition: item.condition || 'Baik',
            description: item.description || '',
            image:
              item.image_url ||
              item.image ||
              getLocalMedicineImage(item.name) ||
              null,
          }))
        );
      }
    } catch {
      //
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, []);

  useEffect(() => {
    if (isAddMode) {
      setEditingMedicine(null);
      setFeedback({ type: '', text: '' });
    }
  }, [isAddMode]);

  const openAddView = () => {
    setEditingMedicine(null);
    setFeedback({ type: '', text: '' });
    setSearchParams({ action: 'add' });
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const resetAddForm = () => {
    setAddForm({ name: '', stock: '', unit: '' });
    setPhotoFile(null);
    setPhotoPreview(null);
    setFeedback({ type: '', text: '' });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback({ type: '', text: '' });

    try {
      const payload = new FormData();
      payload.append('name', addForm.name);
      payload.append('stock', addForm.stock);
      payload.append('unit', addForm.unit);
      if (photoFile) payload.append('image', photoFile);

      await api.post('/medicines', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await fetchMedicines();
    } catch {
      setMedicines((prev) => [
        {
          id: Date.now(),
          name: addForm.name || 'Minyak Kayu Putih',
          stock: Number(addForm.stock) || 5,
          unit: addForm.unit || 'dus',
          condition: 'Baik',
          description: '',
          image: photoPreview || getLocalMedicineImage(addForm.name),
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
      resetAddForm();
      setSearchParams({});
    }
  };

  const openEditView = (medicine) => {
    setEditingMedicine(medicine);
    setEditForm({
      name: medicine.name || '',
      stock: medicine.stock ?? '',
      description: medicine.description || '',
    });
    setFeedback({ type: '', text: '' });
  };

  const closeEditView = () => {
    setEditingMedicine(null);
    setFeedback({ type: '', text: '' });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingMedicine) return;
    setLoading(true);
    setFeedback({ type: '', text: '' });

    const parsedStock =
      typeof editForm.stock === 'number'
        ? editForm.stock
        : parseInt(String(editForm.stock), 10) || 0;

    try {
      await api.put(`/medicines/${editingMedicine.id}`, {
        name: editForm.name,
        stock: parsedStock,
        description: editForm.description,
      });
      await fetchMedicines();
    } catch {
      setMedicines((prev) =>
        prev.map((item) =>
          item.id === editingMedicine.id
            ? {
                ...item,
                name: editForm.name,
                stock: parsedStock,
                description: editForm.description,
              }
            : item
        )
      );
    } finally {
      setLoading(false);
      closeEditView();
    }
  };

  if (isAddMode) {
    return (
      <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
        <h1 className="text-[32px] sm:text-[36px] font-bold text-black mb-8">
          Tambah Obat
        </h1>

        <div className="w-full rounded-2xl bg-white p-8 sm:p-11 border border-blue-100/80 shadow-[0_6px_28px_rgba(37,99,235,0.14)]">
          <form onSubmit={handleAddSubmit} className="space-y-7">
            <div>
              <label
                htmlFor="add-name"
                className="block text-[16px] font-bold text-black mb-2.5"
              >
                Nama Obat
              </label>
              <input
                id="add-name"
                type="text"
                required
                value={addForm.name}
                onChange={(e) =>
                  setAddForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Minyak Kayu Putih"
                className="w-full h-[46px] rounded-xl bg-[#E5E7EB] px-4 text-[14px] font-medium text-gray-800 placeholder-gray-500 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition"
              />
            </div>

            <div className="flex flex-wrap items-start gap-8 sm:gap-12">
              <div className="w-[140px]">
                <label
                  htmlFor="add-stock"
                  className="block text-[16px] font-bold text-black mb-2.5"
                >
                  Stok
                </label>
                <input
                  id="add-stock"
                  type="number"
                  min="0"
                  required
                  value={addForm.stock}
                  onChange={(e) =>
                    setAddForm((prev) => ({ ...prev, stock: e.target.value }))
                  }
                  placeholder="5"
                  className="w-full h-[46px] rounded-xl bg-[#E5E7EB] px-4 text-[14px] font-medium text-gray-800 placeholder-gray-500 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition"
                />
              </div>

              <div className="w-[240px] sm:w-[270px]">
                <label
                  htmlFor="add-unit"
                  className="block text-[16px] font-bold text-black mb-2.5"
                >
                  Satuan
                </label>
                <input
                  id="add-unit"
                  type="text"
                  required
                  value={addForm.unit}
                  onChange={(e) =>
                    setAddForm((prev) => ({ ...prev, unit: e.target.value }))
                  }
                  placeholder="1 ( satu )"
                  className="w-full h-[46px] rounded-xl bg-[#E5E7EB] px-4 text-[14px] font-medium text-gray-800 placeholder-gray-500 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition"
                />
              </div>
            </div>

            <div className="pt-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />

              <div className="inline-flex items-center gap-7">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="group relative h-[185px] w-[195px] rounded-2xl border-2 border-[#60A5FA] bg-white hover:bg-blue-50/40 flex items-center justify-center overflow-hidden transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
                >
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Preview Obat"
                      className="h-full w-full object-contain p-3 mix-blend-multiply"
                    />
                  ) : (
                    <svg
                      viewBox="0 0 64 64"
                      className="h-20 w-20 text-[#3B82F6] group-hover:scale-105 transition-transform"
                      fill="none"
                    >
                      <path
                        d="M32 40V14M32 14L21 25M32 14L43 25"
                        stroke="currentColor"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M12 38V48C12 50.2091 13.7909 52 16 52H48C50.2091 52 52 50.2091 52 48V38"
                        stroke="currentColor"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-left focus:outline-none cursor-pointer group"
                >
                  <span className="block text-[22px] font-bold text-black leading-snug group-hover:text-[#2563EB] transition">
                    Upload
                    <br />
                    Foto
                  </span>
                  {photoFile && (
                    <span className="mt-1.5 block text-[12px] font-medium text-gray-500 max-w-[180px] truncate">
                      {photoFile.name}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-4 flex items-center justify-end gap-4">
              <button
                type="submit"
                disabled={loading}
                className="w-[124px] h-[44px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-[14px] font-bold shadow-sm transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Menyimpan...' : 'Simpan'}
              </button>

              <button
                type="button"
                onClick={() => {
                  resetAddForm();
                  setSearchParams({});
                }}
                className="w-[124px] h-[44px] rounded-xl bg-white hover:bg-blue-50 text-[#2563EB] text-[14px] font-bold border border-[#60A5FA] transition cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (editingMedicine) {
    return (
      <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
        <div className="flex items-center gap-3 mb-8">
          <button
            type="button"
            onClick={closeEditView}
            aria-label="Kembali ke Daftar Obat"
            className="inline-flex items-center gap-1.5 text-black hover:text-[#2563EB] transition cursor-pointer focus:outline-none"
          >
            <span className="h-5 w-[3px] bg-current rounded-full" />
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M16 5l-9 7 9 7V5z" />
            </svg>
          </button>
          <h1 className="text-[32px] sm:text-[36px] font-bold text-black">
            Edit Obat
          </h1>
        </div>

        <div className="w-full rounded-2xl bg-white p-8 sm:p-11 border border-blue-100/80 shadow-[0_6px_28px_rgba(37,99,235,0.14)]">
          {feedback.text && (
            <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleEditSubmit} className="space-y-8">
            <div>
              <label
                htmlFor="edit-name"
                className="block text-[16px] font-bold text-black mb-2.5"
              >
                Nama Obat
              </label>
              <input
                id="edit-name"
                type="text"
                required
                value={editForm.name}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Minyak Kayu Putih"
                className="w-full h-[46px] rounded-xl bg-[#E5E7EB] px-4 text-[14px] font-medium text-gray-800 placeholder-gray-500 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition"
              />
            </div>

            <div className="flex flex-col md:flex-row items-start gap-8 md:gap-12">
              <div className="w-full md:w-[130px] shrink-0">
                <label
                  htmlFor="edit-stock"
                  className="block text-[16px] font-bold text-black mb-2.5"
                >
                  Stok
                </label>
                <input
                  id="edit-stock"
                  type="number"
                  min="0"
                  required
                  value={editForm.stock}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, stock: e.target.value }))
                  }
                  placeholder="5"
                  className="w-full h-[46px] rounded-xl bg-[#E5E7EB] px-4 text-[14px] font-medium text-gray-800 placeholder-gray-500 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition"
                />
              </div>

              <div className="w-full md:max-w-[520px]">
                <label
                  htmlFor="edit-description"
                  className="block text-[16px] font-bold text-black mb-2.5"
                >
                  Deskripsi
                </label>
                <textarea
                  id="edit-description"
                  rows={6}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Masukkan deskripsi dan kegunaan obat..."
                  className="w-full rounded-xl bg-[#E5E7EB] p-4 text-[14px] font-medium text-gray-800 placeholder-gray-500 border border-transparent focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition resize-none"
                />
              </div>
            </div>

            <div className="pt-4 flex items-center justify-end gap-4">
              <button
                type="submit"
                disabled={loading}
                className="w-[124px] h-[44px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-[14px] font-bold shadow-sm transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Menyimpan...' : 'Simpan'}
              </button>

              <button
                type="button"
                onClick={closeEditView}
                className="w-[124px] h-[44px] rounded-xl bg-white hover:bg-blue-50 text-[#2563EB] text-[14px] font-bold border border-[#60A5FA] transition cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const filteredMedicines = medicines.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-[32px] sm:text-[36px] font-bold text-black">
          Daftar Obat
        </h1>

        <button
          type="button"
          onClick={openAddView}
          className="h-[42px] px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-[14px] font-bold shadow-sm transition cursor-pointer"
        >
          + Tambah Obat
        </button>
      </div>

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

      {filteredMedicines.length === 0 ? (
        <div className="py-16 text-center text-gray-500 font-medium">
          Obat dengan nama "{searchQuery}" tidak ditemukan.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10 w-full">
          {filteredMedicines.map((item) => {
            const isAvailable = Number(item.stock) > 0;
            const resolvedImage = item.image || getLocalMedicineImage(item.name);

            return (
              <div key={item.id} className="flex flex-col">
                <div className="relative w-full aspect-square rounded-xl bg-white border border-gray-200 flex items-center justify-center mb-4">
                  {resolvedImage ? (
                    <img
                      src={resolvedImage}
                      alt={item.name}
                      className="h-full w-full object-contain p-3 mix-blend-multiply rounded-xl"
                    />
                  ) : (
                    <span className="text-[14px] font-bold text-gray-400 tracking-wide">
                      FOTO
                    </span>
                  )}

                  <span
                    className={`absolute -bottom-2.5 left-3 inline-flex items-center justify-center min-w-[78px] h-[22px] rounded-full px-3 text-[11px] font-bold text-white shadow-xs ${
                      isAvailable ? 'bg-[#58D68D]' : 'bg-[#EC7063]'
                    }`}
                  >
                    {isAvailable ? 'Tersedia' : 'Habis'}
                  </span>
                </div>

                <h2 className="text-[16px] font-bold text-black leading-snug">
                  {item.name}
                </h2>
                <p className="text-[11px] font-medium text-gray-700 mt-0.5">
                  Kondisi: {item.condition || 'Baik'}
                </p>

                <div className="mt-2.5 flex items-center justify-between">
                  <span className="text-[12px] font-bold text-black">
                    Jumlah : {item.stock}
                  </span>

                  <button
                    type="button"
                    onClick={() => openEditView(item)}
                    className="h-[26px] min-w-[66px] rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] px-3 text-[11px] font-bold text-white transition cursor-pointer"
                  >
                    Edit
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