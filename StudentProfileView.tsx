import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Edit3,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Home,
  Mail,
  MapPin,
  Moon,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Star,
  Sun,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { AcademicProgress, ActivityItem, CourseProgressItem, StudentRecord } from '../types/student';
import {
  formatBirthOrder,
  getInitials,
  hasValidImage,
  recalculateProgress,
  score10To4,
  score10ToLetter,
} from '../utils/studentHelpers';
import {
  downloadSingleStudentHtml,
  exportSingleStudentExcel,
  exportSingleStudentJson,
  exportSingleStudentPdf,
} from '../utils/studentDossierExport';

interface StudentProfileViewProps {
  student: StudentRecord;
  isAuthed: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onBack: () => void;
  onEdit: (student: StudentRecord) => void;
  onUpdateProgress: (mssv: string, nextProgress: AcademicProgress) => void;
  onAddActivity: (mssv: string, activity: ActivityItem) => void;
  onDeleteActivity: (mssv: string, activityId: string) => void;
  onGoToSync: () => void;
  onUploadStudentFile?: (file: File) => void;
  onNotify?: (msg: string) => void;
}

function StarRating({ filled }: { filled: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((idx) => (
        <Star
          key={idx}
          className={`w-3.5 h-3.5 ${
            idx <= filled
              ? 'fill-[#fbbf24] text-[#fbbf24]'
              : 'fill-white/25 text-white/35'
          }`}
        />
      ))}
    </span>
  );
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  student,
  isDark,
  onToggleTheme,
  onBack,
  onEdit,
  onUpdateProgress,
  onAddActivity,
  onDeleteActivity,
  onGoToSync,
  onUploadStudentFile,
  onNotify,
}) => {
  const sheetRef = useRef<HTMLElement>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const hasPortrait = hasValidImage(student.avatarUrl) && !imgFailed;

  const progress = student.academicProgress;
  const semesters = progress?.semesters || [];
  const [selectedSem, setSelectedSem] = useState<string>(
    progress?.currentSemesterCode || semesters[0]?.semesterCode || 'all'
  );
  const [courseFilter, setCourseFilter] = useState<
    'all' | 'eng_only' | 'registered' | 'graded' | 'pending' | 'unregistered'
  >('all');
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newCredits, setNewCredits] = useState('3');
  const [newSemName, setNewSemName] = useState(progress?.currentSemesterName || 'HK1 (2026-2027)');
  const [newSemCode] = useState(progress?.currentSemesterCode || '20261');
  const [newIsReg, setNewIsReg] = useState(true);
  const [newScore10, setNewScore10] = useState('');

  const [showActForm, setShowActForm] = useState(false);
  const [actType, setActType] = useState('Hoạt động Khoa / CLB');
  const [actTitle, setActTitle] = useState('');
  const [actRole, setActRole] = useState('Thành viên tham gia');
  const [actPeriod, setActPeriod] = useState('2026 - Nay');

  const activeSemCode = selectedSem === 'all' ? semesters[0]?.semesterCode : selectedSem;
  const curSummary = useMemo(() => {
    if (!progress) return null;
    if (selectedSem === 'all') {
      const opened = progress.courses.filter((c) => c.isOpenedInSemester).length;
      const reg = progress.courses.filter((c) => c.isRegistered);
      const graded = reg.filter((c) => c.gradeStatus === 'graded');
      const pending = reg.filter((c) => c.gradeStatus !== 'graded');
      return {
        totalOpenedCourses: opened,
        registeredCoursesCount: reg.length,
        registeredCredits: reg.reduce((s, c) => s + (c.credits || 0), 0),
        completedWithGradeCount: graded.length,
        pendingGradeCount: pending.length,
      };
    }
    return semesters.find((s) => s.semesterCode === activeSemCode) || semesters[0] || null;
  }, [progress, semesters, selectedSem, activeSemCode]);

  const filteredCourses = useMemo(() => {
    if (!progress) return [];
    return progress.courses.filter((c) => {
      const matchSem = selectedSem === 'all' || c.semesterCode === activeSemCode;
      if (!matchSem) return false;
      if (courseFilter === 'eng_only') return c.courseCode.toUpperCase().startsWith('ENG');
      if (courseFilter === 'registered') return c.isRegistered;
      if (courseFilter === 'graded') return c.isRegistered && c.gradeStatus === 'graded';
      if (courseFilter === 'pending') return c.isRegistered && c.gradeStatus !== 'graded';
      if (courseFilter === 'unregistered') return c.isOpenedInSemester && !c.isRegistered;
      return true;
    });
  }, [progress, selectedSem, activeSemCode, courseFilter]);

  const gpaNum = progress?.gpa4 ?? student.gpa ?? null;
  const gpaDisplay = gpaNum !== null ? `${Number(gpaNum).toFixed(2)} / 4.00` : 'Chưa đồng bộ';
  const creditsDisplay = progress
    ? `${progress.accumulatedCredits || 0} / ${progress.curriculumTotalCredits || 128} TC`
    : 'Chưa đồng bộ';
  const accPct = progress
    ? Math.min(
        100,
        Math.round(((progress.accumulatedCredits || 0) * 100) / (progress.curriculumTotalCredits || 128))
      )
    : 0;

  const today = new Date();
  const dateLine = `Bình Dương, ngày ${String(today.getDate()).padStart(2, '0')} tháng ${String(
    today.getMonth() + 1
  ).padStart(2, '0')} năm ${today.getFullYear()}`;

  const introSummary =
    student.bio ||
    student.careerGoal ||
    `Sinh viên ${student.fullName} (MSSV ${student.mssv}) hiện đang theo học ngành ${student.major} tại Khoa Ngoại ngữ (FFL) - Trường Đại học Bình Dương. Chủ động hoàn thiện các học phần chuyên ngành mã ENG, rèn luyện ${
      student.secondLanguage || 'ngoại ngữ 2'
    } và tham gia tích cực phong trào ${student.desiredClubCommittee || 'của Khoa Ngoại ngữ'}.`;

  const engStars = gpaNum !== null && gpaNum >= 3.2 ? 5 : 4;
  const actCount = student.activities?.length || 0;
  const actStars = actCount >= 2 ? 5 : actCount === 1 ? 4 : 3;

  function handleAddCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim()) return;
    const s10 = newScore10.trim() !== '' ? parseFloat(newScore10.replace(',', '.')) : NaN;
    const hasScore = !isNaN(s10);
    const course: CourseProgressItem = {
      id: `${newSemCode.trim() || '20261'}::${newCode.trim().toUpperCase()}`,
      courseCode: newCode.trim().toUpperCase(),
      courseName: newName.trim(),
      credits: Math.max(1, parseInt(newCredits, 10) || 3),
      semesterCode: newSemCode.trim() || '20261',
      semesterName: newSemName.trim() || 'HK1 (2026-2027)',
      isOpenedInSemester: true,
      isRegistered: newIsReg,
      registrationStatus: newIsReg ? 'registered' : 'open_not_registered',
      gradeStatus: !newIsReg ? 'not_taken' : hasScore ? 'graded' : 'pending_grade',
      totalScore10: hasScore ? s10 : null,
      totalScore4: hasScore ? score10To4(s10) : null,
      letterGrade: hasScore ? score10ToLetter(s10) : '',
      passed: hasScore ? s10 >= 4.0 : null,
      updatedAt: new Date().toISOString(),
    };
    const existingCourses = progress?.courses || [];
    const nextCourses = [...existingCourses.filter((c) => c.id !== course.id), course];
    const base: AcademicProgress = {
      source: progress?.source || 'manual',
      lastSyncedAt: new Date().toISOString(),
      currentSemesterCode: progress?.currentSemesterCode || course.semesterCode,
      currentSemesterName: progress?.currentSemesterName || course.semesterName,
      curriculumTotalCredits: progress?.curriculumTotalCredits || 128,
      accumulatedCredits: progress?.accumulatedCredits || 0,
      semesters: progress?.semesters || [],
      courses: nextCourses,
    };
    onUpdateProgress(student.mssv, recalculateProgress(base));
    setNewCode('');
    setNewName('');
    setNewScore10('');
    setShowAddCourse(false);
  }

  function handleQuickGradeUpdate(courseId: string, valStr: string) {
    if (!progress) return;
    const s10 = valStr.trim() === '' ? NaN : parseFloat(valStr.replace(',', '.'));
    const hasScore = !isNaN(s10) && s10 >= 0 && s10 <= 10;
    const nextCourses = progress.courses.map((c) => {
      if (c.id !== courseId) return c;
      return {
        ...c,
        isRegistered: true,
        registrationStatus: 'registered' as const,
        gradeStatus: hasScore ? ('graded' as const) : ('pending_grade' as const),
        totalScore10: hasScore ? s10 : null,
        totalScore4: hasScore ? score10To4(s10) : null,
        letterGrade: hasScore ? score10ToLetter(s10) : '',
        passed: hasScore ? s10 >= 4.0 : null,
        updatedAt: new Date().toISOString(),
      };
    });
    onUpdateProgress(student.mssv, recalculateProgress({ ...progress, courses: nextCourses }));
  }

  function handleDeleteCourse(courseId: string) {
    if (!progress) return;
    onUpdateProgress(
      student.mssv,
      recalculateProgress({
        ...progress,
        courses: progress.courses.filter((c) => c.id !== courseId),
      })
    );
  }

  function handleAddActSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!actTitle.trim()) return;
    onAddActivity(student.mssv, {
      id: `act-${Date.now()}`,
      type: actType,
      title: actTitle.trim(),
      role: actRole.trim(),
      period: actPeriod.trim(),
    });
    setActTitle('');
    setShowActForm(false);
  }

  async function handleExportPdf() {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await exportSingleStudentPdf(student, sheetRef.current);
      onNotify?.(`Đã xuất file PDF 1 trang: Ho-So-SV-${student.mssv}.pdf`);
    } catch {
      downloadSingleStudentHtml(student);
      onNotify?.(`Đã tải bản HTML 1 trang (Ho-So-SV-${student.mssv}.html) — hãy mở file để In/Lưu PDF.`);
    } finally {
      setIsExportingPdf(false);
    }
  }

  function handlePrintAction() {
    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();
    if (inIframe) {
      onNotify?.('Đang xuất file PDF 1 trang để bạn mở in trực tiếp...');
      void handleExportPdf();
      return;
    }
    window.print();
  }

  return (
    <div className="min-h-screen bg-[#fbf8f1] dark:bg-[#0c1711] text-[15px] text-[#172b1f] dark:text-[#f4efe1] pb-12">
      {/* Top Toolbar */}
      <header className="sticky top-0 z-20 bg-[#fffdf7] dark:bg-[#13231a] border-b border-[#ddd5c3] dark:border-[#284233] no-print">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 font-bold text-[#172b1f] dark:text-[#f4efe1] hover:text-[#156b45] dark:hover:text-[#34d399] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Quay về Dashboard
            </button>
            <span className="text-[#c8bfaa] dark:text-[#2e4b3a] hidden sm:inline">/</span>
            <span className="font-bold truncate hidden sm:inline">{student.fullName}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              title={isDark ? 'Bật đèn (Chế độ Sáng)' : 'Tắt đèn (Chế độ Tối)'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg cursor-pointer whitespace-nowrap"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4 text-[#fbbf24]" />
                  <span className="hidden sm:inline">Bật đèn</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#156b45]" />
                  <span className="hidden sm:inline">Tắt đèn</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onEdit(student)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4 text-[#b45309] dark:text-[#fbbf24]" />
              Chỉnh sửa thông tin
            </button>
            <button
              type="button"
              onClick={handlePrintAction}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4 text-[#0369a1] dark:text-[#38bdf8]" />
              In
            </button>
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={() => void handleExportPdf()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              {isExportingPdf ? 'Đang xuất PDF...' : 'Xuất PDF (1 Trang)'}
            </button>
          </div>
        </div>
      </header>

      {/* Self-Export Action Bar for Students */}
      <div className="max-w-5xl mx-auto px-5 pt-5 no-print">
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="font-bold text-[#156b45] dark:text-[#34d399]">
              Xuất Hồ sơ 1 Trang Sinh viên (Mẫu CV - Nộp Khoa)
            </div>
            <p className="text-[#506356] dark:text-[#b0c2b5]">
              Sinh viên cập nhật thông tin hoặc tải tệp bảng điểm, sau đó xuất trực tiếp sang PDF, HTML 1 trang hoặc Excel để nộp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onUploadStudentFile && (
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] cursor-pointer whitespace-nowrap">
                <Upload className="w-4 h-4 text-[#0369a1] dark:text-[#38bdf8]" />
                Tải file cập nhật
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadStudentFile(f);
                    e.target.value = '';
                  }}
                />
              </label>
            )}

            <button
              type="button"
              disabled={isExportingPdf}
              onClick={() => void handleExportPdf()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-lg border border-[#156b45] bg-[#156b45] text-white hover:bg-[#0f5336] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              {isExportingPdf ? 'Đang xuất PDF...' : 'Xuất PDF (.pdf)'}
            </button>

            <button
              type="button"
              onClick={() => {
                downloadSingleStudentHtml(student);
                onNotify?.(`Đã tải xuống file HTML 1 trang: Ho-So-SV-${student.mssv}.html`);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-lg border border-[#b9dfc7] dark:border-[#2c5e44] bg-[#e4f3ea] dark:bg-[#193827] text-[#156b45] dark:text-[#34d399] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <FileCode2 className="w-4 h-4" />
              Xuất HTML 1 Trang (.html)
            </button>

            <button
              type="button"
              onClick={() => {
                exportSingleStudentExcel(student);
                onNotify?.(`Đã xuất file Excel cá nhân: Ho-So-SV-${student.mssv}.xlsx`);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#0f766e] dark:text-[#2dd4bf]" />
              Xuất Excel (.xlsx)
            </button>

            <button
              type="button"
              onClick={() => {
                exportSingleStudentJson(student);
                onNotify?.(`Đã tải xuống dữ liệu JSON: Ho-So-SV-${student.mssv}.json`);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-[#7e22ce] dark:text-[#c084fc]" />
              Tải JSON
            </button>
          </div>
        </div>
      </div>

      {/* Main Two-Column CV / Dossier Sheet (Matches Reference Layout) */}
      <main className="max-w-5xl mx-auto px-5 pt-4">
        <article ref={sheetRef} className="dossier-sheet dossier-grid bg-[#fffdf7] dark:bg-[#13231a] border border-[#cfc5b0] dark:border-[#2c4b39] rounded-xl overflow-hidden shadow-md">
          {/* LEFT COLORED COLUMN (~37%) */}
          <aside className="bg-[#156b45] dark:bg-[#0e442c] text-[#fffdf7] pb-6 flex flex-col">
            {/* Arch Portrait Block with Soft Radial Glow Backdrop */}
            <div
              className="pt-6 pb-3 px-5 flex flex-col items-center gap-2"
              style={{
                background:
                  'radial-gradient(circle at 50% 56%, rgba(251,248,241,0.28) 0%, rgba(251,248,241,0.08) 54%, transparent 56%)',
              }}
            >
              <div className="w-44 h-52 rounded-t-full rounded-b-xl border-[3px] border-[#fbf8f1]/85 overflow-hidden bg-[#e4f3ea] flex items-center justify-center shadow-sm">
                {hasPortrait ? (
                  <img
                    src={student.avatarUrl}
                    alt={student.fullName}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[42px] font-bold text-[#156b45]">
                    {getInitials(student.fullName)}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onEdit(student)}
                className="no-print inline-flex items-center gap-1 px-2.5 py-0.5 text-[13px] font-semibold rounded-md bg-white/15 hover:bg-white/25 text-white border border-white/25 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Đổi ảnh / Sửa hồ sơ
              </button>
            </div>

            {/* Cream Band 1: Trình độ học vấn */}
            <div className="bg-[#fbf8f1] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] px-5 py-2 font-bold uppercase tracking-wide mt-2 flex items-center justify-between gap-2">
              <span>Trình độ học vấn</span>
              <button
                type="button"
                onClick={() => onEdit(student)}
                className="no-print inline-flex items-center gap-1 text-[13px] normal-case font-semibold text-[#156b45] dark:text-[#34d399] hover:underline cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Sửa
              </button>
            </div>
            <div className="px-5 py-3 space-y-2">
              <div>
                <div className="font-bold">Đại học Bình Dương · Khoa Ngoại ngữ</div>
                <div className="italic text-[#e4f3ea]">
                  Khóa {student.cohort || 'K29'}
                  {student.className ? ` · Lớp ${student.className}` : ''} · MSSV {student.mssv}
                </div>
                <div>{student.major}</div>
              </div>
              <div className="pt-1 border-t border-white/15 space-y-1">
                <div>
                  <span className="text-[#e4f3ea]">Ngày sinh:</span>{' '}
                  <strong>{student.dateOfBirth || 'Chưa cập nhật'}</strong>
                </div>
                <div>
                  <span className="text-[#e4f3ea]">Ngoại ngữ 2:</span>{' '}
                  <strong>{student.secondLanguage || 'Chưa cập nhật'}</strong>
                </div>
                <div>
                  <span className="text-[#e4f3ea]">Kế hoạch Tin học:</span>{' '}
                  <strong>{student.itCertPlan || 'Chưa cập nhật'}</strong>
                </div>
              </div>
            </div>

            {/* Cream Band 2: Thông tin liên hệ & Gia đình */}
            <div className="bg-[#fbf8f1] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] px-5 py-2 font-bold uppercase tracking-wide mt-1 flex items-center justify-between gap-2">
              <span>Thông tin liên hệ &amp; Gia đình</span>
              <button
                type="button"
                onClick={() => onEdit(student)}
                className="no-print inline-flex items-center gap-1 text-[13px] normal-case font-semibold text-[#156b45] dark:text-[#34d399] hover:underline cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Sửa
              </button>
            </div>
            <div className="px-5 py-3 space-y-2">
              <div className="flex items-start gap-2.5 tabular-nums">
                <Phone className="w-4 h-4 mt-1 shrink-0 text-[#fbbf24]" />
                <span>{student.phone || 'Chưa cập nhật SĐT'}</span>
              </div>
              <div className="flex items-start gap-2.5 break-all">
                <Mail className="w-4 h-4 mt-1 shrink-0 text-[#fbbf24]" />
                <span>{student.email || 'Chưa cập nhật email'}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-1 shrink-0 text-[#fbbf24]" />
                <span>{student.address || 'Chưa cập nhật địa chỉ'}</span>
              </div>
              {student.hometown && (
                <div className="flex items-start gap-2.5">
                  <Home className="w-4 h-4 mt-1 shrink-0 text-[#fbbf24]" />
                  <span>Quê quán: {student.hometown}</span>
                </div>
              )}
              <div className="pt-1.5 border-t border-white/15 space-y-1">
                <div className="flex items-start gap-2">
                  <Users className="w-4 h-4 mt-1 shrink-0 text-[#fbbf24]" />
                  <div>
                    <div>
                      Giám hộ: <strong>{student.guardianName || '—'}</strong>
                      {student.guardianPhone ? ` (${student.guardianPhone})` : ''}
                    </div>
                    <div>
                      Nghề nghiệp GĐ: <strong>{student.familyOccupation || '—'}</strong>
                    </div>
                    <div>
                      Vị trí con / Di chuyển:{' '}
                      <strong>
                        {[formatBirthOrder(student.birthOrder), student.commuteDistance]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </strong>
                    </div>
                    <div>
                      Việc làm thêm: <strong>{student.partTimeJob || '—'}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Cream Band 3: Kỹ năng & Năng khiếu */}
            <div className="bg-[#fbf8f1] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] px-5 py-2 font-bold uppercase tracking-wide mt-1 flex items-center justify-between gap-2">
              <span>Kỹ năng &amp; Năng khiếu</span>
              <button
                type="button"
                onClick={() => onEdit(student)}
                className="no-print inline-flex items-center gap-1 text-[13px] normal-case font-semibold text-[#156b45] dark:text-[#34d399] hover:underline cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Sửa
              </button>
            </div>
            <div className="px-5 py-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span>Ngôn ngữ Anh (ENG)</span>
                <StarRating filled={engStars} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Hoạt động &amp; Làm việc nhóm</span>
                <StarRating filled={actStars} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Tin học &amp; Thuyết trình</span>
                <StarRating filled={4} />
              </div>
              <div className="pt-1.5 border-t border-white/15 text-[#e4f3ea]">
                <div>
                  Ban Khoa:{' '}
                  <strong className="text-white">
                    {student.desiredClubCommittee || 'Chưa đăng ký'}
                  </strong>
                </div>
                <div>
                  Thể thao &amp; Năng khiếu:{' '}
                  <strong className="text-white">
                    {[student.preferredSport, student.talent].filter(Boolean).join(' · ') || '—'}
                  </strong>
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT CREAM PAPER COLUMN (~63%) */}
          <section className="py-5 flex flex-col">
            {/* Dark Charcoal-Green Name Banner (Full-Width Strip inside Right Column) */}
            <div className="bg-[#36413b] dark:bg-[#1d2c24] text-white px-7 py-4 mb-4 flex items-start justify-between gap-3">
              <div>
                <h1 className="text-[24px] font-bold uppercase tracking-wide leading-tight">
                  {student.fullName}
                </h1>
                <p className="text-[#e2ebe5] mt-1">
                  {student.major} · MSSV: <strong className="text-[#6ee7b7]">{student.mssv}</strong> ·{' '}
                  {student.cohort || 'K29'}
                  {student.className ? ` · Lớp ${student.className}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onEdit(student)}
                className="no-print shrink-0 inline-flex items-center gap-1.5 px-3 py-1 text-[13px] font-semibold rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/25 cursor-pointer whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Chỉnh sửa thông tin
              </button>
            </div>

            <div className="px-6 md:px-7 flex-1 flex flex-col space-y-4">
              {/* Section 1: Giới thiệu & Chỉ số */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="inline-block bg-[#156b45] text-white font-bold uppercase px-5 py-1 rounded-full">
                    Giới thiệu &amp; Chỉ số học tập
                  </div>
                  <button
                    type="button"
                    onClick={() => onEdit(student)}
                    className="no-print inline-flex items-center gap-1 px-2.5 py-1 text-[13px] font-semibold rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23] hover:bg-[#eae2d0] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#156b45] dark:text-[#34d399]" />
                    Chỉnh sửa
                  </button>
                </div>
                <p className="text-[#23392b] dark:text-[#e1eadf] leading-relaxed">
                  {introSummary}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3">
                  <div className="p-2.5 rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233]">
                    <div className="text-[#506356] dark:text-[#b0c2b5]">GPA Tích lũy</div>
                    <div className="font-bold text-[#156b45] dark:text-[#34d399] tabular-nums">
                      {gpaDisplay}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233]">
                    <div className="text-[#506356] dark:text-[#b0c2b5]">Tín chỉ</div>
                    <div className="font-bold text-[#0f766e] dark:text-[#2dd4bf] tabular-nums">
                      {creditsDisplay} ({accPct}%)
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233]">
                    <div className="text-[#506356] dark:text-[#b0c2b5]">Môn mở / Đã ĐK</div>
                    <div className="font-bold text-[#0369a1] dark:text-[#38bdf8] tabular-nums">
                      {curSummary?.totalOpenedCourses ?? 0} /{' '}
                      {curSummary?.registeredCoursesCount ?? 0} môn
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233]">
                    <div className="text-[#506356] dark:text-[#b0c2b5]">Có điểm / Chờ</div>
                    <div className="font-bold text-[#b45309] dark:text-[#fbbf24] tabular-nums">
                      {curSummary?.completedWithGradeCount ?? 0} /{' '}
                      {curSummary?.pendingGradeCount ?? 0} môn
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Tiến độ học tập & Học phần */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-block bg-[#0f766e] text-white font-bold uppercase px-5 py-1 rounded-full">
                    Tiến độ học tập · Học phần ENG
                  </div>
                  <div className="flex items-center gap-1.5 no-print">
                    <button
                      type="button"
                      onClick={() => setShowAddCourse((v) => !v)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23] hover:bg-[#eae2d0] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Thêm môn
                    </button>
                    <button
                      type="button"
                      onClick={onGoToSync}
                      className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold rounded-lg bg-[#156b45] text-white hover:bg-[#0f5336] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      sv.bdu.edu.vn
                    </button>
                  </div>
                </div>

                {showAddCourse && (
                  <form
                    onSubmit={handleAddCourse}
                    className="p-3 rounded-xl bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] grid grid-cols-1 sm:grid-cols-3 gap-2 no-print"
                  >
                    <input
                      required
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value)}
                      placeholder="Mã MH (VD: ENG101)"
                      className="px-2.5 py-1 rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a]"
                    />
                    <input
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Tên học phần"
                      className="px-2.5 py-1 rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a]"
                    />
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={newCredits}
                      onChange={(e) => setNewCredits(e.target.value)}
                      placeholder="Số TC"
                      className="px-2.5 py-1 rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a]"
                    />
                    <input
                      value={newSemName}
                      onChange={(e) => setNewSemName(e.target.value)}
                      placeholder="Học kỳ"
                      className="px-2.5 py-1 rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a]"
                    />
                    <input
                      value={newScore10}
                      onChange={(e) => setNewScore10(e.target.value)}
                      placeholder="Điểm TK (10)"
                      className="px-2.5 py-1 rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a]"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newIsReg}
                          onChange={(e) => setNewIsReg(e.target.checked)}
                        />
                        Đã ĐK
                      </label>
                      <button
                        type="submit"
                        className="px-3 py-1 rounded-lg bg-[#156b45] text-white font-semibold cursor-pointer"
                      >
                        Lưu
                      </button>
                    </div>
                  </form>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 no-print">
                  <select
                    value={selectedSem}
                    onChange={(e) => setSelectedSem(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a]"
                  >
                    <option value="all">Tất cả học kỳ ({semesters.length})</option>
                    {semesters.map((s) => (
                      <option key={s.semesterCode} value={s.semesterCode}>
                        {s.semesterName}
                      </option>
                    ))}
                  </select>

                  <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23]">
                    {(
                      [
                        ['all', 'Tất cả'],
                        ['eng_only', 'Mã ENG'],
                        ['registered', 'Đã ĐK'],
                        ['graded', 'Có điểm'],
                        ['pending', 'Chờ điểm'],
                        ['unregistered', 'Mở chưa ĐK'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCourseFilter(key)}
                        className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                          courseFilter === key
                            ? 'bg-[#fffdf7] dark:bg-[#13231a] text-[#156b45] dark:text-[#34d399] shadow-xs'
                            : 'text-[#506356] dark:text-[#b0c2b5]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto border border-[#ddd5c3] dark:border-[#284233] rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f3ede0] dark:bg-[#1a2f23] border-b border-[#ddd5c3] dark:border-[#284233]">
                        <th className="py-1.5 px-2.5">Mã MH</th>
                        <th className="py-1.5 px-2.5">Tên học phần</th>
                        <th className="py-1.5 px-2.5 text-right">TC</th>
                        <th className="py-1.5 px-2.5">Trạng thái</th>
                        <th className="py-1.5 px-2.5 text-right">Điểm</th>
                        <th className="py-1.5 px-2 w-8 no-print" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ebe4d4] dark:divide-[#20382b]">
                      {filteredCourses.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-4 text-center text-[#506356] dark:text-[#b0c2b5]"
                          >
                            Chưa có học phần nào. Dùng nút "Tải file cập nhật", "sv.bdu.edu.vn" hoặc "+ Thêm môn".
                          </td>
                        </tr>
                      ) : (
                        filteredCourses.map((c) => {
                          const isG =
                            c.gradeStatus === 'graded' && typeof c.totalScore10 === 'number';
                          return (
                            <tr key={c.id}>
                              <td className="py-1.5 px-2.5 font-bold text-[#156b45] dark:text-[#34d399]">
                                {c.courseCode}
                              </td>
                              <td className="py-1.5 px-2.5">
                                <span className="font-semibold">{c.courseName}</span>
                              </td>
                              <td className="py-1.5 px-2.5 text-right tabular-nums">
                                {c.credits}
                              </td>
                              <td className="py-1.5 px-2.5">
                                {!c.isRegistered ? (
                                  <span className="text-[#6d8072]">Mở chưa ĐK</span>
                                ) : isG ? (
                                  <span className="font-semibold text-[#16a34a] dark:text-[#4ade80]">
                                    Có điểm
                                  </span>
                                ) : (
                                  <span className="font-semibold text-[#b45309] dark:text-[#fbbf24]">
                                    Chờ điểm
                                  </span>
                                )}
                              </td>
                              <td className="py-1.5 px-2.5 text-right font-bold tabular-nums">
                                {c.isRegistered ? (
                                  <span className="inline-flex items-center gap-1">
                                    <input
                                      type="text"
                                      defaultValue={c.totalScore10 ?? ''}
                                      placeholder="—"
                                      onBlur={(e) => handleQuickGradeUpdate(c.id, e.target.value)}
                                      className="w-12 text-right px-1 py-0.5 border border-[#ddd5c3] dark:border-[#284233] rounded bg-[#fffdf7] dark:bg-[#13231a] print:border-0 print:bg-transparent print:p-0"
                                    />
                                    {c.letterGrade && <span>({c.letterGrade})</span>}
                                  </span>
                                ) : (
                                  '—'
                                )}
                              </td>
                              <td className="py-1.5 px-2 text-right no-print">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCourse(c.id)}
                                  title="Xóa học phần"
                                  className="p-0.5 text-[#6d8072] hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 3: Hoạt động & Kinh nghiệm tham gia */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-block bg-[#b45309] text-white font-bold uppercase px-5 py-1 rounded-full">
                    Hoạt động &amp; Kinh nghiệm tham gia
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowActForm((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23] hover:bg-[#eae2d0] cursor-pointer no-print"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm hoạt động
                  </button>
                </div>

                {showActForm && (
                  <form
                    onSubmit={handleAddActSubmit}
                    className="p-3 rounded-xl bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] grid grid-cols-1 sm:grid-cols-2 gap-2 no-print"
                  >
                    <input
                      required
                      value={actTitle}
                      onChange={(e) => setActTitle(e.target.value)}
                      placeholder="Tên hoạt động *"
                      className="px-2.5 py-1 rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a]"
                    />
                    <input
                      value={actRole}
                      onChange={(e) => setActRole(e.target.value)}
                      placeholder="Vai trò"
                      className="px-2.5 py-1 rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a]"
                    />
                    <select
                      value={actType}
                      onChange={(e) => setActType(e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a]"
                    >
                      <option value="Hoạt động Khoa / CLB">Hoạt động Khoa / CLB</option>
                      <option value="Tình nguyện / CTXH">Tình nguyện / CTXH</option>
                      <option value="Học thuật / NCKH">Học thuật / NCKH</option>
                      <option value="Văn nghệ / Thể thao">Văn nghệ / Thể thao</option>
                    </select>
                    <div className="flex gap-2">
                      <input
                        value={actPeriod}
                        onChange={(e) => setActPeriod(e.target.value)}
                        placeholder="Thời gian"
                        className="flex-1 px-2.5 py-1 rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a]"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1 rounded-lg bg-[#156b45] text-white font-semibold cursor-pointer"
                      >
                        Lưu
                      </button>
                    </div>
                  </form>
                )}

                {!student.activities || student.activities.length === 0 ? (
                  <ul className="pl-5 list-disc space-y-1 text-[#23392b] dark:text-[#e1eadf]">
                    <li>
                      Ban hoạt động Khoa:{' '}
                      <strong>{student.desiredClubCommittee || 'Chưa đăng ký'}</strong>
                    </li>
                    <li>
                      Định hướng / Thực tập:{' '}
                      <strong>
                        {student.internshipPlace ||
                          student.researchTopic ||
                          'Đang học chuyên ngành Ngôn ngữ Anh (ENG)'}
                      </strong>
                    </li>
                    <li className="text-[#506356] dark:text-[#b0c2b5]">
                      Chưa ghi nhận hoạt động phong trào bổ sung.
                    </li>
                  </ul>
                ) : (
                  <ul className="pl-5 list-disc space-y-1">
                    {student.activities.map((a) => (
                      <li key={a.id}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-bold">{a.title}</span>
                            {[a.type, a.role, a.period].filter(Boolean).length > 0 && (
                              <span className="text-[#506356] dark:text-[#b0c2b5]">
                                {' '}
                                ({[a.type, a.role, a.period].filter(Boolean).join(' · ')})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteActivity(student.mssv, a.id)}
                            title="Xóa hoạt động"
                            className="p-0.5 text-[#6d8072] hover:text-red-600 cursor-pointer no-print shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Compact Bottom Signature Verification */}
              <div className="mt-auto pt-4 border-t border-dashed border-[#d7ceba] dark:border-[#2c4b39] grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="font-bold">XÁC NHẬN CỦA KHOA / CVHT</div>
                  <div className="italic text-[#506356] dark:text-[#b0c2b5]">
                    (Ký và ghi rõ họ tên)
                  </div>
                  <div className="h-10" />
                </div>
                <div>
                  <div className="italic text-[#506356] dark:text-[#b0c2b5]">{dateLine}</div>
                  <div className="font-bold">SINH VIÊN LẬP HỒ SƠ</div>
                  <div className="h-7" />
                  <div className="font-bold">{student.fullName}</div>
                </div>
              </div>
            </div>
          </section>
        </article>
      </main>
    </div>
  );
};
