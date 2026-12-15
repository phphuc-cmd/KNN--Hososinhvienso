import React, { useMemo } from 'react';
import { StudentRecord } from '../types/student';
import { COMMERCE_MAJOR, normText, TEACHING_MAJOR } from '../utils/studentHelpers';

interface OverviewChartsProps {
  students: StudentRecord[];
}

function normalizeCommittee(raw?: string): string {
  const s = String(raw || '').trim();
  if (!s) return 'Chưa đăng ký';
  const k = normText(s);
  if (k.includes('tuyen sinh')) return 'Ban Tuyển sinh';
  if (k.includes('nghien cuu') || k.includes('nckh')) return 'Ban Nghiên cứu Khoa học';
  if (k.includes('van nghe')) return 'Ban Văn nghệ';
  if (k.includes('truyen thong')) return 'Ban Truyền thông';
  if (k.includes('ban ')) return s;
  return 'Khác / Chưa rõ';
}

interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

const SvgDonutChart: React.FC<{
  title: string;
  centerLabel: string;
  centerValue: number;
  slices: DonutSlice[];
}> = ({ title, centerLabel, centerValue, slices }) => {
  const total = Math.max(
    1,
    slices.reduce((sum, item) => sum + item.value, 0)
  );
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-6 flex flex-col justify-between gap-5">
      <h3 className="text-[16px] font-bold text-[#172b1f] dark:text-[#f4efe1]">{title}</h3>
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-36 h-36 shrink-0">
          <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              className="stroke-[#ede6d5] dark:stroke-[#213a2c]"
              strokeWidth="18"
            />
            {slices.map((slice) => {
              const frac = slice.value / total;
              const dash = frac * circumference;
              const gap = circumference - dash;
              const dashOffset = -offsetAcc;
              offsetAcc += dash;
              if (slice.value <= 0) return null;
              return (
                <circle
                  key={slice.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth="18"
                  strokeDasharray={`${dash} ${gap}`}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[22px] font-bold text-[#172b1f] dark:text-[#f4efe1] tabular-nums leading-none">
              {centerValue}
            </span>
            <span className="text-[15px] text-[#506356] dark:text-[#b0c2b5] leading-tight mt-0.5">
              {centerLabel}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2.5 text-[15px]">
          {slices.map((s) => {
            const pct = Math.round((s.value * 100) / total);
            return (
              <div key={s.label} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-xs shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="text-[#2b4234] dark:text-[#dce6de] truncate">{s.label}</span>
                </div>
                <span className="font-bold text-[#172b1f] dark:text-[#f4efe1] tabular-nums shrink-0">
                  {s.value} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const OverviewCharts: React.FC<OverviewChartsProps> = ({ students }) => {
  const stats = useMemo(() => {
    const total = students.length;
    const teaching = students.filter((s) => s.major === TEACHING_MAJOR).length;
    const commerce = total - teaching;
    const approved = students.filter((s) => s.status === 'approved').length;
    const pending = total - approved;

    const syncedStudents = students.filter(
      (s) => s.academicProgress && s.academicProgress.courses.length > 0
    );

    const clubMap = new Map<string, number>();
    const langMap = new Map<string, number>();
    const sportMap = new Map<string, number>();

    let partTimeYes = 0;
    let commuteNear = 0;
    let totalOpenedMax = 0;
    let totalRegistered = 0;
    let totalGraded = 0;
    let totalPendingGrade = 0;

    for (const s of students) {
      const club = normalizeCommittee(s.desiredClubCommittee);
      clubMap.set(club, (clubMap.get(club) || 0) + 1);

      const lang = s.secondLanguage?.trim() || 'Chưa cập nhật';
      langMap.set(lang, (langMap.get(lang) || 0) + 1);

      const sport = s.preferredSport?.trim() || 'Chưa chọn';
      sportMap.set(sport, (sportMap.get(sport) || 0) + 1);

      if (normText(s.partTimeJob).includes('da co')) partTimeYes++;
      if (normText(s.commuteDistance).includes('gan')) commuteNear++;

      const sem = s.academicProgress?.semesters?.[0];
      if (sem) {
        if (sem.totalOpenedCourses > totalOpenedMax) totalOpenedMax = sem.totalOpenedCourses;
        totalRegistered += sem.registeredCoursesCount;
        totalGraded += sem.completedWithGradeCount;
        totalPendingGrade += sem.pendingGradeCount;
      }
    }

    const clubs = Array.from(clubMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

    const langs = Array.from(langMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

    const sports = Array.from(sportMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

    return {
      total,
      teaching,
      commerce,
      approved,
      pending,
      syncedCount: syncedStudents.length,
      unsyncedCount: total - syncedStudents.length,
      partTimeYes,
      partTimeNo: total - partTimeYes,
      commuteNear,
      commuteFar: total - commuteNear,
      clubs,
      langs,
      sports,
      totalOpenedMax,
      totalRegistered,
      totalGraded,
      totalPendingGrade,
    };
  }, [students]);

  const maxClub = Math.max(1, ...stats.clubs.map((c) => c.count));
  const clubPalette = ['#156b45', '#0f766e', '#0369a1', '#c2410c', '#7e22ce', '#64748b'];
  const langPalette = ['#156b45', '#0f766e', '#0369a1', '#b45309', '#7e22ce'];
  const sportPalette = ['#0d9488', '#0284c7', '#d97706', '#9333ea', '#e11d48', '#64748b'];

  return (
    <div className="space-y-6">
      {/* Row 1: Two Multi-Color Donut Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <SvgDonutChart
          title="Biểu đồ Tỷ lệ Chuyên ngành (Mã ENG)"
          centerValue={stats.total}
          centerLabel="Sinh viên"
          slices={[
            { label: 'Tiếng Anh giảng dạy', value: stats.teaching, color: '#156b45' },
            { label: 'Thương mại - Văn phòng', value: stats.commerce, color: '#d97706' },
          ]}
        />

        <SvgDonutChart
          title="Biểu đồ Trạng thái Hồ sơ & Đồng bộ BDU"
          centerValue={stats.approved}
          centerLabel="Đã duyệt"
          slices={[
            { label: 'Hồ sơ đã duyệt', value: stats.approved, color: '#16a34a' },
            { label: 'Chờ rà soát', value: stats.pending, color: '#ea580c' },
            { label: 'Đã đồng bộ sv.bdu.edu.vn', value: stats.syncedCount, color: '#0284c7' },
          ]}
        />
      </div>

      {/* Row 2: Horizontal Bar Chart (Ban Hoạt động) + Grouped Bars (Ngoại ngữ 2 & Thể thao) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#ebe4d4] dark:border-[#20382b]">
            <h3 className="text-[16px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
              Biểu đồ Nguyện vọng Ban Hoạt động Khoa
            </h3>
            <span className="text-[15px] text-[#506356] dark:text-[#b0c2b5] tabular-nums">
              {stats.total} SV
            </span>
          </div>
          <div className="space-y-3.5 text-[15px]">
            {stats.clubs.map((item, idx) => {
              const pct = Math.round((item.count * 100) / (stats.total || 1));
              const barW = Math.round((item.count * 100) / maxClub);
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#172b1f] dark:text-[#f4efe1] font-medium">{item.label}</span>
                    <span className="font-bold text-[#172b1f] dark:text-[#f4efe1] tabular-nums">
                      {item.count} SV ({pct}%)
                    </span>
                  </div>
                  <div className="h-3 bg-[#ede6d5] dark:bg-[#213a2c] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${barW}%`,
                        backgroundColor: clubPalette[idx % clubPalette.length],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-6 space-y-5 flex flex-col justify-between">
          <div>
            <h3 className="text-[16px] font-bold text-[#172b1f] dark:text-[#f4efe1] pb-2 mb-4 border-b border-[#ebe4d4] dark:border-[#20382b]">
              Thống kê Ngoại ngữ 2 &amp; Thể thao Yêu thích
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-[15px]">
              <div className="space-y-3">
                <div className="font-bold text-[#156b45] dark:text-[#34d399] border-b border-[#ebe4d4] dark:border-[#20382b] pb-1">
                  Ngoại ngữ 2
                </div>
                {stats.langs.map((l, idx) => (
                  <div key={l.label} className="space-y-1">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#2b4234] dark:text-[#dce6de] truncate">{l.label}</span>
                      <span className="font-bold text-[#172b1f] dark:text-[#f4efe1] tabular-nums">
                        {l.count}
                      </span>
                    </div>
                    <div className="h-2.5 bg-[#ede6d5] dark:bg-[#213a2c] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.round((l.count * 100) / (stats.total || 1))}%`,
                          backgroundColor: langPalette[idx % langPalette.length],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="font-bold text-[#0f766e] dark:text-[#2dd4bf] border-b border-[#ebe4d4] dark:border-[#20382b] pb-1">
                  Môn thể thao
                </div>
                {stats.sports.map((sp, idx) => (
                  <div key={sp.label} className="space-y-1">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#2b4234] dark:text-[#dce6de] truncate">{sp.label}</span>
                      <span className="font-bold text-[#172b1f] dark:text-[#f4efe1] tabular-nums">
                        {sp.count}
                      </span>
                    </div>
                    <div className="h-2.5 bg-[#ede6d5] dark:bg-[#213a2c] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.round((sp.count * 100) / (stats.total || 1))}%`,
                          backgroundColor: sportPalette[idx % sportPalette.length],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#ebe4d4] dark:border-[#20382b] grid grid-cols-2 gap-4 text-[15px]">
            <div className="p-3.5 bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] rounded-lg">
              <div className="text-[#506356] dark:text-[#b0c2b5]">Việc làm thêm</div>
              <div className="font-bold text-[#172b1f] dark:text-[#f4efe1] mt-1 tabular-nums">
                Đã có: <span className="text-[#156b45] dark:text-[#34d399]">{stats.partTimeYes}</span> · Chưa:{' '}
                {stats.partTimeNo}
              </div>
            </div>
            <div className="p-3.5 bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] rounded-lg">
              <div className="text-[#506356] dark:text-[#b0c2b5]">Di chuyển đi học</div>
              <div className="font-bold text-[#172b1f] dark:text-[#f4efe1] mt-1 tabular-nums">
                Gần: <span className="text-[#0369a1] dark:text-[#38bdf8]">{stats.commuteNear}</span> · Xa:{' '}
                <span className="text-[#b45309] dark:text-[#fbbf24]">{stats.commuteFar}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Academic Progress Bar Overview */}
      <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-2 border-b border-[#ebe4d4] dark:border-[#20382b]">
          <h3 className="text-[16px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
            Biểu đồ Tổng hợp Tiến độ Học tập Ngành ENG (sv.bdu.edu.vn)
          </h3>
          <span className="text-[15px] text-[#506356] dark:text-[#b0c2b5] tabular-nums">
            Đã đồng bộ {stats.syncedCount} / {stats.total} sinh viên
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[15px]">
          {[
            { label: 'Môn mở trong kỳ (tối đa)', val: stats.totalOpenedMax, color: '#0369a1' },
            { label: 'Tổng lượt đã đăng ký', val: stats.totalRegistered, color: '#156b45' },
            { label: 'Học phần đã có điểm', val: stats.totalGraded, color: '#16a34a' },
            { label: 'Học phần chờ công bố', val: stats.totalPendingGrade, color: '#d97706' },
          ].map((col) => {
            const maxRef = Math.max(
              1,
              stats.totalOpenedMax,
              stats.totalRegistered,
              stats.totalGraded,
              stats.totalPendingGrade
            );
            const barH = col.val > 0 ? Math.max(14, Math.round((col.val * 100) / maxRef)) : 8;
            return (
              <div
                key={col.label}
                className="p-4 rounded-xl bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] flex flex-col justify-between gap-3"
              >
                <div className="text-[#506356] dark:text-[#b0c2b5] font-medium">{col.label}</div>
                <div className="flex items-end justify-between gap-3 h-16">
                  <span className="text-[24px] font-bold text-[#172b1f] dark:text-[#f4efe1] tabular-nums leading-none">
                    {col.val}
                  </span>
                  <div className="w-9 h-full bg-[#e3dac6] dark:bg-[#243d2f] rounded-md flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-t-md"
                      style={{ height: `${barH}%`, backgroundColor: col.color }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
