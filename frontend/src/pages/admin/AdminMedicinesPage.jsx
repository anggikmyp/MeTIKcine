
import { useEffect, useState } from 'react';
import api, { API_ORIGIN } from '../../services/api';

// Mengambil semua gambar dari folder src/assets secara otomatis.
const localImages = import.meta.glob(
  '../../assets/*.{png,jpg,jpeg,webp}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  }
);

// Normalisasi nama agar mudah dicocokkan.
function normalizeName(value = '') {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Mengambil foto bawaan berdasarkan nama obat.
function getLocalMedicineImage(name = '') {
  const medicineName = normalizeName(name);

  const aliases = {
    minyak_kayu_putih: ['minyakkayuputih', 'kayuputih'],
    betadine: ['betadine'],
    panadol: ['panadol'],
    pembalut: ['pembalut'],
    plaster: ['plaster', 'plester'],
    promag: ['promag', 'promaag'],
    termometer: ['termometer', 'thermometer'],
  };

  let keywords = [];

  for (const [key, values] of Object.entries(aliases)) {
    if (
      values.some(
        (value) =>
          medicineName.includes(value) ||
          value.includes(medicineName)
      )
    ) {
      keywords = values;
      break;
    }
  }

  if (keywords.length === 0) {
    keywords = [medicineName];
  }

  const found = Object.entries(localImages).find(([path]) => {
    const filename = path
      .split('/')
      .pop()
      .replace(/\.(png|jpg|jpeg|webp)$/i, '');

    const normalizedFilename = normalizeName(filename);

    return keywords.some(
      (keyword) =>
        normalizedFilename === keyword ||
        normalizedFilename.includes(keyword)
    );
  });

  return found ? found[1] : null;
}

// Mengubah URL gambar menjadi URL lengkap.
function getImageUrl(url) {
  if (!url) return null;

  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('blob:')
  ) {
    return url;
  }

  const origin = API_ORIGIN.replace(/\/+$/, '');
  const path = url.startsWith('/') ? url : `/${url}`;

  return `${origin}${path}`;
}

// Mengutamakan foto upload, kemudian foto bawaan.
function getMedicineImage(item) {
  return (
    getImageUrl(item.image_url) ||
    getLocalMedicineImage(item.name)
  );
}

const initialForm = {
  name: '',
  category: 'Umum',
  type: 'sekali_pakai',
  stock: 0,
  description: '',
  usage_info: '',
};

export default function AdminMedicinesPage() {
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState('');

  const [form, setForm] = useState(initialForm);

  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);

  const [editingId, setEditingId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Mengambil data obat.
  const fetchMedicines = async () => {
    try {
      const response = await api.get('/medicines');

      setMedicines(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        'Gagal mengambil data obat dari server.'
      );
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, []);

  // Membersihkan preview sementara.
  const clearPreview = () => {
    if (preview?.startsWith('blob:')) {
      URL.revokeObjectURL(preview);
    }
  };

  // Reset form.
  const resetForm = () => {
    clearPreview();

    setForm(initialForm);
    setPhoto(null);
    setPreview(null);
    setEditingId(null);
    setShowForm(false);
    setError('');
  };

  // Membuka form tambah.
  const openAddForm = () => {
    resetForm();
    setSuccess('');
    setShowForm(true);
  };

  // Membuka form edit.
  const openEditForm = (item) => {
    clearPreview();

    setEditingId(item.id);

    setForm({
      name: item.name || '',
      category: item.category || 'Umum',
      type: item.type || 'sekali_pakai',
      stock: item.stock ?? 0,
      description: item.description || '',
      usage_info: item.usage_info || '',
    });

    setPreview(getMedicineImage(item));
    setPhoto(null);

    setError('');
    setSuccess('');
    setShowForm(true);
  };

  // Memilih foto.
  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    ) {
      setError('Foto harus JPG, PNG, atau WEBP.');
      e.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran foto maksimal 2 MB.');
      e.target.value = '';
      return;
    }

    clearPreview();

    setPhoto(file);
    setPreview(URL.createObjectURL(file));

    setError('');
    setSuccess('');
  };

  // Menyimpan obat.
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      setError('Nama obat wajib diisi.');
      return;
    }

    if (
      Number(form.stock) < 0 ||
      !Number.isInteger(Number(form.stock))
    ) {
      setError('Stok harus berupa angka minimal 0.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const payload = new FormData();

      payload.append('name', form.name.trim());
      payload.append('category', form.category);
      payload.append('type', form.type);
      payload.append('stock', String(form.stock));
      payload.append('description', form.description);
      payload.append('usage_info', form.usage_info);

      if (photo) {
        payload.append('image', photo);
      }

      if (editingId !== null) {
        await api.put(`/medicines/${editingId}`, payload);

        setSuccess('Data obat berhasil diperbarui.');
      } else {
        await api.post('/medicines', payload);

        setSuccess('Obat berhasil ditambahkan.');
      }

      clearPreview();

      setForm(initialForm);
      setPhoto(null);
      setPreview(null);
      setEditingId(null);
      setShowForm(false);

      await fetchMedicines();

    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        'Gagal menyimpan data obat.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Menghapus obat.
  const handleDelete = async (item) => {
    const yakin = window.confirm(
      `Apakah kamu yakin ingin menghapus obat ${item.name}?`
    );

    if (!yakin) return;

    setError('');
    setSuccess('');

    try {
      await api.delete(`/medicines/${item.id}`);

      setSuccess('Obat berhasil dihapus.');

      await fetchMedicines();

    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        'Gagal menghapus data obat.'
      );
    }
  };

  // Filter pencarian.
  const filteredMedicines = medicines.filter((item) =>
    (item.name || '')
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div
      className="w-full"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >

      {/* HEADER */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-7">

        <h1 className="text-[32px] sm:text-[36px] font-bold text-black">
          Daftar Obat
        </h1>

        {!showForm && (
          <button
            type="button"
            onClick={openAddForm}
            className="h-[44px] px-6 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold shadow-sm transition"
          >
            + Tambah Obat
          </button>
        )}

      </div>

      {/* PESAN ERROR */}
      {error && (
        <div className="mb-5 rounded-xl bg-red-50 border border-red-200 p-4 text-red-600">
          {error}
        </div>
      )}

      {/* PESAN SUKSES */}
      {success && (
        <div className="mb-5 rounded-xl bg-green-50 border border-green-200 p-4 text-green-700">
          {success}
        </div>
      )}

      {/* FORM TAMBAH DAN EDIT */}
      {showForm ? (

        <div className="rounded-2xl bg-white p-6 sm:p-10 shadow-sm border border-blue-100">

          <h2 className="text-2xl font-bold mb-7">
            {editingId !== null
              ? 'Edit Data Obat'
              : 'Tambah Obat Baru'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* NAMA OBAT */}
            <div>
              <label className="block font-bold mb-2">
                Nama Obat
              </label>

              <input
                required
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                  })
                }
                className="w-full rounded-xl border p-3"
                placeholder="Masukkan nama obat"
              />
            </div>

            {/* KATEGORI DAN JENIS */}
            <div className="grid sm:grid-cols-2 gap-5">

              <div>
                <label className="block font-bold mb-2">
                  Kategori
                </label>

                <input
                  value={form.category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border p-3"
                  placeholder="Contoh: P3K"
                />
              </div>

              <div>
                <label className="block font-bold mb-2">
                  Jenis Obat
                </label>

                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      type: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border p-3"
                >
                  <option value="sekali_pakai">
                    Sekali Pakai
                  </option>

                  <option value="pinjam">
                    Dapat Dipinjam
                  </option>
                </select>
              </div>

            </div>

            {/* STOK */}
            <div>
              <label className="block font-bold mb-2">
                Stok
              </label>

              <input
                type="number"
                min="0"
                required
                value={form.stock}
                onChange={(e) =>
                  setForm({
                    ...form,
                    stock: e.target.value,
                  })
                }
                className="w-full rounded-xl border p-3"
              />
            </div>

            {/* DESKRIPSI */}
            <div>
              <label className="block font-bold mb-2">
                Deskripsi
              </label>

              <textarea
                rows="3"
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description: e.target.value,
                  })
                }
                className="w-full rounded-xl border p-3"
                placeholder="Deskripsi obat"
              />
            </div>

            {/* INFORMASI PENGGUNAAN */}
            <div>
              <label className="block font-bold mb-2">
                Informasi Penggunaan
              </label>

              <textarea
                rows="3"
                value={form.usage_info}
                onChange={(e) =>
                  setForm({
                    ...form,
                    usage_info: e.target.value,
                  })
                }
                className="w-full rounded-xl border p-3"
                placeholder="Cara penggunaan"
              />
            </div>

            {/* FOTO OBAT */}
            <div>
              <label className="block font-bold mb-2">
                Foto Obat
              </label>

              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoChange}
                className="block w-full"
              />

              {preview && (
                <div className="mt-4">
                  <p className="text-sm text-gray-500 mb-2">
                    Preview foto:
                  </p>

                  <img
                    src={preview}
                    alt="Preview obat"
                    className="h-40 w-40 rounded-xl border object-contain p-2"
                  />
                </div>
              )}
            </div>

            {/* TOMBOL */}
            <div className="flex flex-wrap justify-end gap-3 pt-4">

              <button
                type="button"
                onClick={resetForm}
                disabled={loading}
                className="rounded-xl border border-blue-500 px-6 py-3 text-blue-600 font-bold hover:bg-blue-50 disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-blue-600 px-6 py-3 text-white font-bold hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Menyimpan...' : 'Simpan'}
              </button>

            </div>

          </form>
        </div>

      ) : (

        /* DAFTAR PRODUK */
        <>

          {/* PENCARIAN */}
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama obat..."
            className="mb-7 w-full rounded-xl border border-blue-400 bg-white p-4"
          />

          {medicines.length === 0 ? (

            <div className="rounded-xl bg-white p-10 text-center text-gray-500">
              Belum ada data obat di database.
            </div>

          ) : filteredMedicines.length === 0 ? (

            <div className="py-10 text-center text-gray-500">
              Obat tidak ditemukan.
            </div>

          ) : (

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">

              {filteredMedicines.map((item) => {

                const image = getMedicineImage(item);

                return (
                  <div
                    key={item.id}
                    className="rounded-xl bg-white border border-gray-200 p-4 shadow-sm"
                  >

                    {/* FOTO PRODUK */}
                    <div className="h-44 flex items-center justify-center mb-4 bg-gray-50 rounded-lg overflow-hidden">

                      {image ? (

                        <img
                          src={image}
                          alt={item.name}
                          className="h-full w-full object-contain p-3"
                          onError={(e) => {
                            const fallback = getLocalMedicineImage(
                              item.name
                            );

                            if (
                              fallback &&
                              e.currentTarget.src !==
                                new URL(fallback, window.location.href).href
                            ) {
                              e.currentTarget.src = fallback;
                            } else {
                              e.currentTarget.style.display = 'none';
                            }
                          }}
                        />

                      ) : (

                        <span className="text-gray-400">
                          Tidak ada foto
                        </span>

                      )}

                    </div>

                    {/* INFORMASI PRODUK */}
                    <h2 className="font-bold text-lg">
                      {item.name}
                    </h2>

                    <p className="text-sm text-gray-500 mt-1">
                      Kategori: {item.category}
                    </p>

                    <p className="text-sm text-gray-500">
                      Jenis: {
                        item.type === 'pinjam'
                          ? 'Pinjam'
                          : 'Sekali Pakai'
                      }
                    </p>

                    <p className="font-bold mt-3">
                      Stok: {item.stock}
                    </p>

                    {/* STATUS */}
                    <span
                      className={`inline-block mt-2 rounded-full px-3 py-1 text-xs font-bold ${
                        Number(item.stock) > 0
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {Number(item.stock) > 0
                        ? 'Tersedia'
                        : 'Habis'}
                    </span>

                    {/* TOMBOL EDIT DAN HAPUS */}
                    <div className="flex gap-2 mt-5">

                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        className="flex-1 rounded-lg bg-blue-600 py-2 text-white font-bold hover:bg-blue-700"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="flex-1 rounded-lg bg-red-500 py-2 text-white font-bold hover:bg-red-600"
                      >
                        Hapus
                      </button>

                    </div>

                  </div>
                );
              })}

            </div>

          )}

        </>

      )}

    </div>
  );
}
