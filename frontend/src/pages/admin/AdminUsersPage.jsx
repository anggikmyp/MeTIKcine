import { useEffect, useState } from 'react';
import api from '../../services/api';

const FALLBACK_USERS = [
  { id: 1, nama: 'Putri', nim: '250000000', prodi: 'TI 1A', noTelp: '000000000', foto: null },
  { id: 2, nama: 'Putri', nim: '250000000', prodi: 'TMD 3C', noTelp: '000000000', foto: null },
  { id: 3, nama: 'Putri', nim: '250000000', prodi: 'TMJ 5B', noTelp: '000000000', foto: null },
  { id: 4, nama: 'Putri', nim: '250000000', prodi: 'RKS 1C', noTelp: '000000000', foto: null },
  { id: 5, nama: 'Putri', nim: '250000000', prodi: 'TMD 3B', noTelp: '000000000', foto: null },
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState(FALLBACK_USERS);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.get('/admin/users');
        const list = res.data?.data || res.data;
        if (Array.isArray(list) && list.length > 0) {
          setUsers(
            list.map((item, idx) => ({
              id: item.id || idx + 1,
              nama: item.name || item.username || 'Putri',
              nim: item.nim || '250000000',
              prodi: item.prodi || item.kelas || '-',
              noTelp: item.phone || item.no_telp || '000000000',
              foto: item.avatar || item.photo || null,
            }))
          );
        }
      } catch {
        //
      }
    };

    fetchUsers();
  }, []);

  const totalPages = Math.max(3, Math.ceil(users.length / pageSize));
  const startIdx = (currentPage - 1) * pageSize;
  const visibleUsers =
    users.slice(startIdx, startIdx + pageSize).length > 0
      ? users.slice(startIdx, startIdx + pageSize)
      : users.slice(0, pageSize);

  return (
    <div style={{ fontFamily: "'Inter', sans-serif" }} className="w-full">
      <h1 className="text-[32px] sm:text-[36px] font-bold text-black mb-7">
        Data Mahasiswa
      </h1>

      <div className="w-full overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-center">
          <thead>
            <tr className="bg-[#2563EB] text-white text-[15px] font-bold">
              <th className="w-[34%] py-4 px-6 rounded-l-xl text-center">
                Mahasiswa
              </th>
              <th className="w-[33%] py-4 px-6 text-center">
                Prodi
              </th>
              <th className="w-[33%] py-4 px-6 rounded-r-xl text-center">
                No Telp
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleUsers.map((row) => (
              <tr
                key={row.id}
                className="text-[15px] font-bold text-gray-900 hover:bg-blue-50/40 transition"
              >
                <td className="py-4 px-6 text-center">
                  <div className="inline-flex items-center justify-center gap-4 text-left">
                    <div className="h-[64px] w-[64px] rounded-xl bg-[#DCDCDC] flex items-center justify-center shrink-0 overflow-hidden">
                      {row.foto ? (
                        <img
                          src={row.foto}
                          alt={row.nama}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-[11px] font-bold text-black">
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
                <td className="py-4 px-6 text-center font-bold text-gray-900">
                  {row.prodi}
                </td>
                <td className="py-4 px-6 text-center font-bold text-gray-900">
                  {row.noTelp}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 flex items-center justify-center gap-2">
        {Array.from({ length: totalPages }).map((_, idx) => {
          const page = idx + 1;
          const active = currentPage === page;
          return (
            <button
              key={page}
              type="button"
              onClick={() => setCurrentPage(page)}
              aria-label={`Halaman ${page}`}
              className={`h-2.5 w-2.5 rounded-full transition cursor-pointer ${
                active ? 'bg-[#2563EB]' : 'bg-[#93C5FD] hover:bg-[#60A5FA]'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}