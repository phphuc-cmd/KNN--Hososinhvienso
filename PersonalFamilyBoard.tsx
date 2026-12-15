import React, { useMemo, useState } from 'react';
import { Edit3, ExternalLink, Search } from 'lucide-react';
import { StudentRecord } from '../types/student';
import { formatBirthOrder, normText } from '../utils/studentHelpers';
import { DataFileUploadCard } from './DataFileUploadCard';
import { StudentAvatar } from './StudentAvatar';

interface PersonalFamilyBoardProps {
  students: StudentRecord[];
  isAuthed: boolean;
  onViewProfile: (mssv: string) => void;
  onEditStudent: (student: StudentRecord) => void;
  onUploadFile: (file: File, mode: 'merge' | 'replace') => void;
}

export const PersonalFamilyBoard: React.FC<PersonalFamilyBoardProps> = ({
  students,
  isAuthed,
  onViewProfile,
  onEditStudent,
  onUploadFile,
}) => {
  const [query, setQuery] = useState('');
  const [partTimeFilter, setPartTimeFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [commuteFilter, setCommuteFilter] = useState<'all' | 'near' | 'far'>('all');
  const [page, setPage] = useState(1);

  const stats = useMemo(() => {
    const withGuardian = students.filter((s) => s.guardianName || s.guardianPhone).length;
    const withPartTime = students.filter((s) => normText(s.partTimeJob).includes('da co')).length;
    const commuteFar = students.filter((s) => !normText(s.commuteDistance).includes('gan')).length;
    const withAddress = students.filter((s) => Boolean(s.address?.trim())).length;
    return { withGuardian, withPartTime, commuteFar, withAddress };
  }, [students]);

  const filtered = useMemo(() => {
    const q = normText(query);
    return students.filter((s) => {
      const hasJob = normText(s.partTimeJob).includes('da co');
      const isNear = normText(s.commuteDistance).includes('gan');
      if (partTimeFilter === 'yes' && !hasJob) return false;
      if (partTimeFilter === 'no' && hasJob) return false;
      if (commuteFilter === 'near' && !isNear) return false;
      if (commuteFilter === 'far' && isNear) return false;
      if (!q) return true;
      const hay = normText(
        `${s.fullName} ${s.mssv} ${s.phone || ''} ${s.address || ''} ${s.guardianName || ''} ${s.guardianPhone || ''} ${s.familyOccupation || ''}`
      );
      return hay.includes(q);
    });
  }, [students, query, partTimeFilter, commuteFilter]);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const items = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-5 text-[15px]">
      <DataFileUploadCard
        title="Tải lên Dữ liệu Cá nhân & Gia đình"
        description="Kéo thả hoặc chọn file Excel (.xlsx, .csv) hoặc JSON có cột MSSV, Địa chỉ, Giám hộ, SĐT Giám hộ, Nghề nghiệp gia đình, Thứ tự con, Di chuyển, Làm thêm để tự động cập nhật."
        templateType="personal_family"
        onUploadFile={onUploadFile}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Hồ sơ có Người giám hộ</div>
          <div className="text-[24px] font-bold text-[#156b45] dark:text-[#34d399] tabular-nums mt-1.5">
            {stats.withGuardian} / {students.length}
          </div>
        </div>
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Có thông tin địa chỉ</div>
          <div className="text-[24px] font-bold text-[#0f766e] dark:text-[#2dd4bf] tabular-nums mt-1.5">
            {stats.withAddress}
          </div>
        </div>
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Sinh viên đi học xa</div>
          <div className="text-[24px] font-bold text-[#b45309] dark:text-[#fbbf24] tabular-nums mt-1.5">
            {stats.commuteFar}
          </div>
        </div>
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Đã có việc làm thêm</div>
          <div className="text-[24px] font-bold text-[#0369a1] dark:text-[#38bdf8] tabular-nums mt-1.5">
            {stats.withPartTime}
          </div>
        </div>
      </div>

      <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#ebe4d4] dark:border-[#20382b] flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[230px] max-w-sm">
            <Search className="w-4 h-4 text-[#506356] dark:text-[#b0c2b5] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tên, MSSV, địa chỉ, SĐT giám hộ..."
              className="w-full pl-9 pr-3 py-2 text-[15px] border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] placeholder:text-[#6d8072] focus:bg-[#fffdf7] dark:focus:bg-[#13231a] focus:outline-none focus:border-[#156b45] dark:focus:border-[#34d399]"
            />
          </div>

          <select
            value={commuteFilter}
            onChange={(e) => {
              setCommuteFilter(e.target.value as 'all' | 'near' | 'far');
              setPage(1);
            }}
            className="px-3.5 py-2 text-[15px] border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:outline-none focus:border-[#156b45]"
          >
            <option value="all">Di chuyển: Tất cả</option>
            <option value="near">Đi gần</option>
            <option value="far">Đi xa / Ở trọ</option>
          </select>

          <select
            value={partTimeFilter}
            onChange={(e) => {
              setPartTimeFilter(e.target.value as 'all' | 'yes' | 'no');
              setPage(1);
            }}
            className="px-3.5 py-2 text-[15px] border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:outline-none focus:border-[#156b45]"
          >
            <option value="all">Việc làm thêm: Tất cả</option>
            <option value="yes">Đã có việc làm thêm</option>
            <option value="no">Chưa có việc làm thêm</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[15px]">
            <thead>
              <tr className="bg-[#f3ede0] dark:bg-[#1a2f23] text-[#506356] dark:text-[#b0c2b5] border-b border-[#ddd5c3] dark:border-[#284233]">
                <th className="py-3.5 px-4 font-bold">Sinh viên &amp; Ngày sinh</th>
                <th className="py-3.5 px-4 font-bold">Địa chỉ &amp; Di chuyển</th>
                <th className="py-3.5 px-4 font-bold">Người giám hộ &amp; SĐT</th>
                <th className="py-3.5 px-4 font-bold">Nghề nghiệp GĐ &amp; Thứ tự con</th>
                <th className="py-3.5 px-4 font-bold">Làm thêm</th>
                <th className="py-3.5 px-4 font-bold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebe4d4] dark:divide-[#20382b]">
              {items.map((s) => (
                <tr key={s.id} className="hover:bg-[#f7f2e7] dark:hover:bg-[#192e22] transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <StudentAvatar fullName={s.fullName} avatarUrl={s.avatarUrl} sizeClass="w-9 h-9" />
                      <div>
                        <div className="font-bold text-[#172b1f] dark:text-[#f4efe1]">{s.fullName}</div>
                        <div className="text-[#506356] dark:text-[#b0c2b5] tabular-nums">
                          {s.mssv} · NS: {s.dateOfBirth || '—'}
                        </div>
                        <div className="text-[#506356] dark:text-[#b0c2b5] tabular-nums">
                          {s.phone || s.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 max-w-[270px]">
                    <div className="text-[#172b1f] dark:text-[#f4efe1] leading-snug">
                      {s.address || 'Chưa cập nhật'}
                    </div>
                    <div className="text-[#506356] dark:text-[#b0c2b5] mt-0.5">{s.commuteDistance || '—'}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#172b1f] dark:text-[#f4efe1]">
                      {s.guardianName || '—'}
                    </div>
                    <div className="text-[#506356] dark:text-[#b0c2b5] tabular-nums">
                      {s.guardianPhone || '—'}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 max-w-[230px]">
                    <div className="text-[#172b1f] dark:text-[#f4efe1] leading-snug">
                      {s.familyOccupation || 'Chưa cập nhật'}
                    </div>
                    <div className="text-[#506356] dark:text-[#b0c2b5] mt-0.5">
                      {formatBirthOrder(s.birthOrder) || '—'}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {normText(s.partTimeJob).includes('da co') ? (
                      <span className="font-bold text-[#156b45] dark:text-[#34d399]">Đã có</span>
                    ) : (
                      <span className="text-[#506356] dark:text-[#b0c2b5]">{s.partTimeJob || 'Chưa có'}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewProfile(s.mssv)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-[#156b45] dark:text-[#6ee7b7] bg-[#e4f3ea] dark:bg-[#193827] hover:bg-[#d2ebd9] dark:hover:bg-[#224b35] rounded-lg cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Hồ sơ
                      </button>
                      {isAuthed && (
                        <button
                          type="button"
                          onClick={() => onEditStudent(s)}
                          title="Cập nhật thông tin cá nhân & gia đình"
                          className="p-1.5 text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1] hover:bg-[#f3ede0] dark:hover:bg-[#1a2f23] rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#506356] dark:text-[#b0c2b5]">
                    Không có sinh viên phù hợp với bộ lọc.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 border-t border-[#ebe4d4] dark:border-[#20382b] flex flex-wrap items-center justify-between gap-3 text-[#506356] dark:text-[#b0c2b5]">
          <span>
            Hiển thị <strong className="text-[#172b1f] dark:text-[#f4efe1]">{items.length}</strong> /{' '}
            <strong className="text-[#172b1f] dark:text-[#f4efe1]">{filtered.length}</strong> sinh viên
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-1.5 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#fffdf7] dark:bg-[#1a2f23] hover:bg-[#f3ede0] dark:hover:bg-[#223c2d] disabled:opacity-40 cursor-pointer font-semibold text-[#172b1f] dark:text-[#f4efe1]"
            >
              Trước
            </button>
            <span className="tabular-nums text-[#172b1f] dark:text-[#f4efe1]">
              Trang {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3.5 py-1.5 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#fffdf7] dark:bg-[#1a2f23] hover:bg-[#f3ede0] dark:hover:bg-[#223c2d] disabled:opacity-40 cursor-pointer font-semibold text-[#172b1f] dark:text-[#f4efe1]"
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
