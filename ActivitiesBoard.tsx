import React, { useMemo, useState } from 'react';
import { ExternalLink, Plus, Search, Trash2, X } from 'lucide-react';
import { ActivityItem, StudentRecord } from '../types/student';
import { normText } from '../utils/studentHelpers';
import { StudentAvatar } from './StudentAvatar';

interface ActivitiesBoardProps {
  students: StudentRecord[];
  isAuthed: boolean;
  onViewProfile: (mssv: string) => void;
  onAddActivity: (mssv: string, activity: ActivityItem) => void;
  onDeleteActivity: (mssv: string, activityId: string) => void;
}

function cleanCommitteeLabel(raw?: string): string {
  const s = String(raw || '').trim();
  const k = normText(s);
  if (!s) return '';
  if (k.includes('tuyen sinh')) return 'Ban Tuyển sinh';
  if (k.includes('nghien cuu') || k.includes('nckh')) return 'Ban Nghiên cứu Khoa học';
  if (k.includes('van nghe')) return 'Ban Văn nghệ';
  if (k.includes('truyen thong')) return 'Ban Truyền thông';
  if (k.startsWith('ban ')) return s;
  return '';
}

export const ActivitiesBoard: React.FC<ActivitiesBoardProps> = ({
  students,
  isAuthed,
  onViewProfile,
  onAddActivity,
  onDeleteActivity,
}) => {
  const [query, setQuery] = useState('');
  const [clubFilter, setClubFilter] = useState('all');
  const [activityFilter, setActivityFilter] = useState<'all' | 'has' | 'none'>('all');
  const [activeTarget, setActiveTarget] = useState<StudentRecord | null>(null);

  const [actType, setActType] = useState('Hoạt động Khoa / CLB');
  const [actTitle, setActTitle] = useState('');
  const [actRole, setActRole] = useState('Thành viên tham gia');
  const [actPeriod, setActPeriod] = useState('2026 - Nay');
  const [actDesc, setActDesc] = useState('');

  const stats = useMemo(() => {
    const withClub = students.filter((s) => Boolean(cleanCommitteeLabel(s.desiredClubCommittee))).length;
    const withTalent = students.filter((s) => Boolean(s.talent?.trim())).length;
    const withActivities = students.filter((s) => (s.activities?.length || 0) > 0).length;
    const totalActivityCount = students.reduce((acc, s) => acc + (s.activities?.length || 0), 0);

    const committees = Array.from(
      new Set(students.map((s) => cleanCommitteeLabel(s.desiredClubCommittee)).filter(Boolean))
    );

    return { withClub, withTalent, withActivities, totalActivityCount, committees };
  }, [students]);

  const filtered = useMemo(() => {
    const q = normText(query);
    return students.filter((s) => {
      const club = cleanCommitteeLabel(s.desiredClubCommittee);
      if (clubFilter === 'none' && club) return false;
      if (clubFilter !== 'all' && clubFilter !== 'none' && club !== clubFilter) return false;

      const hasActs = (s.activities?.length || 0) > 0;
      if (activityFilter === 'has' && !hasActs) return false;
      if (activityFilter === 'none' && hasActs) return false;

      if (!q) return true;
      const hay = normText(
        `${s.fullName} ${s.mssv} ${club} ${s.preferredSport || ''} ${s.talent || ''} ${(s.activities || [])
          .map((a) => a.title)
          .join(' ')}`
      );
      return hay.includes(q);
    });
  }, [students, query, clubFilter, activityFilter]);

  function handleSaveActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTarget || !actTitle.trim()) return;
    onAddActivity(activeTarget.mssv, {
      id: `act-${Date.now()}`,
      type: actType,
      title: actTitle.trim(),
      role: actRole.trim(),
      period: actPeriod.trim(),
      description: actDesc.trim(),
    });
    setActTitle('');
    setActDesc('');
    setActiveTarget(null);
  }

  return (
    <div className="space-y-5 text-[15px]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Đăng ký Ban Hoạt động Khoa</div>
          <div className="text-[24px] font-bold text-[#156b45] dark:text-[#34d399] tabular-nums mt-1.5">
            {stats.withClub} / {students.length}
          </div>
        </div>
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Sinh viên có năng khiếu</div>
          <div className="text-[24px] font-bold text-[#7e22ce] dark:text-[#c084fc] tabular-nums mt-1.5">
            {stats.withTalent}
          </div>
        </div>
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">SV đã ghi nhận hoạt động</div>
          <div className="text-[24px] font-bold text-[#0369a1] dark:text-[#38bdf8] tabular-nums mt-1.5">
            {stats.withActivities}
          </div>
        </div>
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Tổng lượt tham gia phong trào</div>
          <div className="text-[24px] font-bold text-[#c2410c] dark:text-[#fb923c] tabular-nums mt-1.5">
            {stats.totalActivityCount}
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
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên, MSSV, ban hoạt động, năng khiếu..."
              className="w-full pl-9 pr-3 py-2 text-[15px] border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] placeholder:text-[#6d8072] focus:bg-[#fffdf7] dark:focus:bg-[#13231a] focus:outline-none focus:border-[#156b45] dark:focus:border-[#34d399]"
            />
          </div>

          <select
            value={clubFilter}
            onChange={(e) => setClubFilter(e.target.value)}
            className="px-3.5 py-2 text-[15px] border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:outline-none focus:border-[#156b45]"
          >
            <option value="all">Ban Khoa: Tất cả</option>
            {stats.committees.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="none">Chưa đăng ký Ban</option>
          </select>

          <select
            value={activityFilter}
            onChange={(e) => setActivityFilter(e.target.value as 'all' | 'has' | 'none')}
            className="px-3.5 py-2 text-[15px] border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:outline-none focus:border-[#156b45]"
          >
            <option value="all">Hoạt động: Tất cả</option>
            <option value="has">Đã ghi nhận hoạt động</option>
            <option value="none">Chưa ghi nhận hoạt động</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[15px]">
            <thead>
              <tr className="bg-[#f3ede0] dark:bg-[#1a2f23] text-[#506356] dark:text-[#b0c2b5] border-b border-[#ddd5c3] dark:border-[#284233]">
                <th className="py-3.5 px-4 font-bold">Sinh viên</th>
                <th className="py-3.5 px-4 font-bold">Ban Khoa đăng ký</th>
                <th className="py-3.5 px-4 font-bold">Thể thao &amp; Năng khiếu</th>
                <th className="py-3.5 px-4 font-bold">Điểm RL · Chức vụ</th>
                <th className="py-3.5 px-4 font-bold">Hoạt động đã tham gia</th>
                <th className="py-3.5 px-4 font-bold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebe4d4] dark:divide-[#20382b]">
              {filtered.slice(0, 45).map((s) => {
                const club = cleanCommitteeLabel(s.desiredClubCommittee);
                const acts = s.activities || [];
                return (
                  <tr key={s.id} className="hover:bg-[#f7f2e7] dark:hover:bg-[#192e22] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <StudentAvatar fullName={s.fullName} avatarUrl={s.avatarUrl} sizeClass="w-9 h-9" />
                        <div>
                          <div className="font-bold text-[#172b1f] dark:text-[#f4efe1]">{s.fullName}</div>
                          <div className="text-[#506356] dark:text-[#b0c2b5] tabular-nums">{s.mssv}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {club ? (
                        <span className="font-bold text-[#156b45] dark:text-[#34d399]">{club}</span>
                      ) : (
                        <span className="text-[#6d8072] dark:text-[#8ea395]">Chưa đăng ký</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-[#172b1f] dark:text-[#f4efe1]">{s.preferredSport || '—'}</div>
                      <div className="text-[#506356] dark:text-[#b0c2b5]">{s.talent || '—'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-[#172b1f] dark:text-[#f4efe1]">
                        {s.conductScore || 'Chưa cập nhật RL'}
                      </div>
                      <div className="text-[#506356] dark:text-[#b0c2b5]">
                        {[s.studentPosition, s.socialWorkDays ? `${s.socialWorkDays} ngày CTXH` : '']
                          .filter(Boolean)
                          .join(' · ') || 'Thành viên lớp'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-[270px]">
                      {acts.length > 0 ? (
                        <div className="space-y-1">
                          {acts.map((a) => (
                            <div key={a.id} className="flex items-center justify-between gap-2">
                              <span className="text-[#172b1f] dark:text-[#f4efe1] truncate">
                                • {a.title} {a.role ? `(${a.role})` : ''}
                              </span>
                              {isAuthed && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteActivity(s.mssv, a.id)}
                                  title="Xóa hoạt động"
                                  className="text-[#6d8072] hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[#6d8072] dark:text-[#8ea395]">Chưa ghi nhận</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {isAuthed && (
                          <button
                            type="button"
                            onClick={() => setActiveTarget(s)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 text-[#156b45] dark:text-[#34d399]" />
                            Ghi nhận
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onViewProfile(s.mssv)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-[#156b45] dark:text-[#6ee7b7] bg-[#e4f3ea] dark:bg-[#193827] hover:bg-[#d2ebd9] dark:hover:bg-[#224b35] rounded-lg cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Hồ sơ
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#506356] dark:text-[#b0c2b5]">
                    Không tìm thấy sinh viên phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-2xl max-w-lg w-full p-6 space-y-4 text-[15px]">
            <div className="flex items-center justify-between pb-3 border-b border-[#ebe4d4] dark:border-[#20382b]">
              <h3 className="text-[17px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
                Ghi nhận hoạt động: {activeTarget.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setActiveTarget(null)}
                className="p-1 text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveActivity} className="space-y-3.5">
              <div>
                <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1">
                  Loại hoạt động
                </label>
                <select
                  value={actType}
                  onChange={(e) => setActType(e.target.value)}
                  className="w-full px-3 py-2 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1]"
                >
                  <option value="Hoạt động Khoa / CLB">Hoạt động Khoa / CLB</option>
                  <option value="Tình nguyện / CTXH">Tình nguyện / CTXH</option>
                  <option value="Học thuật / NCKH">Học thuật / NCKH</option>
                  <option value="Văn nghệ / Thể thao">Văn nghệ / Thể thao</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1">
                  Tên hoạt động *
                </label>
                <input
                  required
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  placeholder="VD: Ngày hội Tiếng Anh FFL Day 2026"
                  className="w-full px-3 py-2 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:bg-[#fffdf7] dark:focus:bg-[#13231a] focus:outline-none focus:border-[#156b45]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1">
                    Vai trò
                  </label>
                  <input
                    value={actRole}
                    onChange={(e) => setActRole(e.target.value)}
                    className="w-full px-3 py-2 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1">
                    Thời gian
                  </label>
                  <input
                    value={actPeriod}
                    onChange={(e) => setActPeriod(e.target.value)}
                    className="w-full px-3 py-2 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1">
                  Ghi chú kết quả
                </label>
                <textarea
                  rows={2}
                  value={actDesc}
                  onChange={(e) => setActDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1]"
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-[#ebe4d4] dark:border-[#20382b]">
                <button
                  type="button"
                  onClick={() => setActiveTarget(null)}
                  className="px-4 py-2 border border-[#ddd5c3] dark:border-[#284233] rounded-lg font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] hover:bg-[#eae2d0] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] cursor-pointer"
                >
                  Lưu hoạt động
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
