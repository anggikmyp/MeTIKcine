import { useState, useEffect } from 'react';
import obatService from '../../services/obatService';

export default function AdminMedicinesPage() {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Form tambah / edit
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    type: 'p3k',
    stock: 1,
    description: '',
    image: null,
  });

  const fetchMedicines = async () => {
    setLoading(true);
    try {
      const res = await obatService.getAll();
      const list = res.medicines || res.data || res;
      setMedicines(Array.isArray(list) ? list : []);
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

  const resetForm = () => {
    setEditingId(null);
    setForm({ name: '', type: 'p3k', stock: 1, description: '', image: null });
  };

  const handleEdit = (item) => {
    setEditingId(item._id || item.id);
    setForm({
      name: item.name || '',
      type: item.type || item.kind || 'p3k',
      stock: item.stock ?? item.quantity ?? 0,
      description: item.description || '',
      image: null,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', message: '' });

    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('type', form.type);
      formData.append('stock', Number(form.stock));
      formData.append('description', form.description);
      if (form.image) {
        formData.append('image', form.image);
      }

      if (editingId) {
        await obatService.update(editingId, formData);
        setFeedback({ type: 'success', message: 'Data item medis berhasil diperbarui.' });
      } else {
        await obatService.create(formData);
        setFeedback({ type: 'success', message: 'Item medis baru berhasil ditambahkan.' });
      }

      resetForm();
      fetchMedicines();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal menyimpan data item medis.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Hapus "${name}" dari katalog?`)) return;
    try {
      await obatService.remove(id);
      setFeedback({ type: 'success', message: `"${name}" berhasil dihapus.` });
      fetchMedicines();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal menghapus item.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Kelola Obat P3K & Alat Medis</h1>
        <p className="text-sm text-slate-500">Tambah, perbarui stok, atau hapus daftar inventaris medis.</p>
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

      {/* Form Tambah / Edit */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-800">
            {editingId ? 'Edit Item Medis' : 'Tambah Item Medis Baru'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 underline"
            >
              Batal Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nama Obat / Alat</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Betadine / Tandu Lipat"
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
                <option value="p3k">Obat P3K</option>
                <option value="pinjam">Alat Medis (Pinjam)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Stok</label>
              <input
                type="number"
                min={0}
                required
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Foto Produk {editingId && '(Kosongkan jika tidak diganti)'}
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setForm({ ...form, image: e.target.files?.[0] || null })}
              className="w-full text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi / Kegunaan</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Contoh: Antiseptik luka luar"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg transition disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : '+ Tambah Item'}
            </button>
          </div>
        </form>
      </div>

      {/* Tabel Daftar Obat & Alat */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="py-10 text-center text-slate-500 text-sm">Memuat daftar inventaris...</div>
        ) : medicines.length === 0 ? (
          <div className="py-10 text-center text-slate-500 text-sm">Belum ada data obat atau alat.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Nama Item</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Stok</th>
                <th className="py-3 px-4">Deskripsi</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {medicines.map((item) => {
                const id = item._id || item.id;
                const kind = (item.type || item.kind || 'p3k').toLowerCase();
                return (
                  <tr key={id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-medium text-slate-800">{item.name}</td>
                    <td className="py-3.5 px-4 capitalize text-slate-600">{kind}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {item.stock ?? item.quantity ?? 0}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                      {item.description || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleEdit(item)}
                        className="px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(id, item.name)}
                        className="px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
                      >
                        Hapus
                      </button>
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