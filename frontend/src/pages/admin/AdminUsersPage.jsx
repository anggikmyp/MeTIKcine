import { useState, useEffect } from 'react';
import adminService from '../../services/adminService';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await adminService.getUsers();
      const list = res.users || res.data || res;
      setUsers(Array.isArray(list) ? list : []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal memuat data mahasiswa.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleResetPassword = async (id, name) => {
    const newPassword = window.prompt(`Masukkan password baru untuk ${name} (minimal 6 karakter):`);
    if (!newPassword) return;
    if (newPassword.length < 6) {
      setFeedback({ type: 'error', message: 'Password baru minimal 6 karakter.' });
      return;
    }

    setActionLoading(id);
    setFeedback({ type: '', message: '' });
    try {
      await adminService.resetPassword(id, { newPassword });
      setFeedback({
        type: 'success',
        message: `Password untuk ${name} berhasil di-reset.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Gagal mereset password mahasiswa.',
      });
    } finally {
      setActionLoading('');
    }
  };

  const filteredUsers = users.filter((u) => {
    const keyword = search.toLowerCase();
    return (
      u.name?.toLowerCase().includes(keyword) ||
      u.nim?.toLowerCase().includes(keyword) ||
      u.prodi?.toLowerCase().includes(keyword)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Data Mahasiswa TIK</h1>
          <p className="text-sm text-slate-500">
            Daftar akun mahasiswa terdaftar dan reset password jika mahasiswa lupa akses.
          </p>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, NIM, atau prodi..."
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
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

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="py-12 text-center text-slate-500 text-sm">Memuat data mahasiswa...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">Data mahasiswa tidak ditemukan.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">NIM</th>
                <th className="py-3 px-4">Prodi</th>
                <th className="py-3 px-4">Email & WA</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredUsers.map((u) => {
                const id = u._id || u.id;
                return (
                  <tr key={id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-medium text-slate-800">{u.name}</td>
                    <td className="py-3.5 px-4 text-slate-600">{u.nim || '-'}</td>
                    <td className="py-3.5 px-4 uppercase text-slate-600">{u.prodi || '-'}</td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-700">{u.email}</p>
                      <p className="text-xs text-slate-400">{u.phone || '-'}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          u.role === 'admin'
                            ? 'bg-teal-100 text-teal-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role || 'mahasiswa'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {u.role !== 'admin' ? (
                        <button
                          disabled={actionLoading === id}
                          onClick={() => handleResetPassword(id, u.name)}
                          className="px-3 py-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 disabled:opacity-50"
                        >
                          Reset Password
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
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