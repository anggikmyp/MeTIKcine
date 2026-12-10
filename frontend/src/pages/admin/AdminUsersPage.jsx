
import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const pageSize = 5;

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');

      const res = await api.get('/admin/users');
      const data = res.data?.data;

      if (!Array.isArray(data)) {
        throw new Error('Format data mahasiswa tidak valid.');
      }

      setUsers(data);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        err.message ||
        'Gagal mengambil data mahasiswa.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = users.filter((user) => {
    const keyword = search.toLowerCase();

    return (
      String(user.name || '').toLowerCase().includes(keyword) ||
      String(user.nim || '').toLowerCase().includes(keyword) ||
      String(user.email || '').toLowerCase().includes(keyword)
    );
  });

  const totalPages = Math.ceil(filteredUsers.length / pageSize);

  const visibleUsers = filteredUsers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleSearch = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  return (
    <div
      className="w-full"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <div className="mb-7">
        <h1 className="text-[32px] sm:text-[36px] font-bold text-black">
          Data Mahasiswa
        </h1>

        <p className="text-sm text-gray-500 mt-2">
          Daftar mahasiswa yang terdaftar di MatikCine.
        </p>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-3 justify-between">
        <input
          type="text"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Cari nama, NIM, atau email mahasiswa..."
          className="w-full sm:max-w-md h-11 px-4 rounded-xl border border-gray-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <button
          type="button"
          onClick={fetchUsers}
          disabled={loading}
          className="h-11 px-5 rounded-xl bg-[#2563EB] text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Memuat...' : 'Refresh Data'}
        </button>
      </div>

      {error && (
        <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
          {error}
        </div>
      )}

      <div className="w-full overflow-x-auto rounded-xl">
        <table className="w-full min-w-[650px] border-collapse text-center">
          <thead>
            <tr className="bg-[#2563EB] text-white text-[14px] font-bold">
              <th className="py-4 px-5 rounded-l-xl text-left">
                Mahasiswa
              </th>
              <th className="py-4 px-5">
                Prodi / Kelas
              </th>
              <th className="py-4 px-5">
                No Telp
              </th>
              <th className="py-4 px-5 rounded-r-xl">
                Email
              </th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="4" className="py-12 text-gray-500">
                  Memuat data mahasiswa...
                </td>
              </tr>
            ) : visibleUsers.length === 0 ? (
              <tr>
                <td colSpan="4" className="py-12 text-gray-500">
                  {search
                    ? 'Mahasiswa tidak ditemukan.'
                    : 'Belum ada data mahasiswa.'}
                </td>
              </tr>
            ) : (
              visibleUsers.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-gray-100 text-[14px] text-gray-900 hover:bg-blue-50/40"
                >
                  <td className="py-4 px-5 text-left">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg shrink-0">
                        {String(user.name || 'M')
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div>
                        <div className="font-bold text-black">
                          {user.name || '-'}
                        </div>

                        <div className="text-xs text-gray-500 mt-1">
                          NIM: {user.nim || '-'}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-5 font-semibold">
                    {user.class_name || '-'}
                  </td>

                  <td className="py-4 px-5">
                    {user.phone || '-'}
                  </td>

                  <td className="py-4 px-5">
                    {user.email || '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && totalPages > 1 && (
        <div className="mt-7 flex justify-center items-center gap-3">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => p - 1)}
            className="px-4 py-2 rounded-lg border disabled:opacity-40"
          >
            Sebelumnya
          </button>

          <span className="text-sm font-semibold text-gray-600">
            Halaman {currentPage} dari {totalPages}
          </span>

          <button
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => p + 1)}
            className="px-4 py-2 rounded-lg border disabled:opacity-40"
          >
            Selanjutnya
          </button>
        </div>
      )}

      <div className="mt-5 text-sm text-gray-500">
        Total mahasiswa: <b>{filteredUsers.length}</b>
      </div>
    </div>
  );
}
