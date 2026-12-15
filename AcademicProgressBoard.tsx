import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { AcademicProgress, CourseProgressItem, StudentRecord } from '../types/student';
import { recalculateProgress, score10To4, score10ToLetter } from '../utils/studentHelpers';
import { DataFileUploadCard } from './DataFileUploadCard';
import { StudentAvatar } from './StudentAvatar';

interface StudentAcademicSectionProps {
  student: StudentRecord;
  isAuthed: boolean;
  onUpdateProgress: (mssv: string, nextProgress: AcademicProgress) => void;
  onGoToSync: () => void;
}

export const StudentAcademicSection: React.FC<StudentAcademicSectionProps> = ({
  student,
  isAuthed,
  onUpdateProgress,
  onGoToSync,
}) => {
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
  const [newSemCode, setNewSemCode] = useState(progress?.currentSemesterCode || '20261');
  const [newIsReg, setNewIsReg] = useState(true);
  const [newScore10, setNewScore10] = useState('');
  const [newLecturer, setNewLecturer] = useState('');

  const activeSemCode = selectedSem === 'all' ? semesters[0]?.semesterCode : selectedSem;
  const activeSummary = useMemo(() => {
    if (!progress) return null;
    if (selectedSem === 'all') {
      const opened = progress.courses.filter((c) => c.isOpenedInSemester).length;
      const reg = progress.courses.filter((c) => c.isRegistered);
      const graded = reg.filter((c) => c.gradeStatus === 'graded');
      const pending = reg.filter((c) => c.gradeStatus !== 'graded');
      return {
        semesterName: 'Tất cả học kỳ',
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
      lecturer: newLecturer.trim(),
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
    setNewLecturer('');
    setShowAddCourse(false);
  }

  function handleDeleteCourse(courseId: string) {
    if (!progress) return;
    const nextCourses = progress.courses.filter((c) => c.id !== courseId);
    onUpdateProgress(
      student.mssv,
      recalculateProgress({
        ...progress,
        courses: nextCourses,
      })
    );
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

  return (
    <section className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-6 space-y-5 text-[15px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#ebe4d4] dark:border-[#20382b]">
        <div>
          <h2 className="text-[17px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
            Theo dõi Tiến độ Học tập · Ngành Ngôn ngữ Anh (Mã ENG)
          </h2>
          <p className="text-[15px] text-[#506356] dark:text-[#b0c2b5] mt-0.5">
            {progress
              ? `Nguồn: ${
                  progress.source === 'sv.bdu.edu.vn'
                    ? 'Cổng sv.bdu.edu.vn'
                    : progress.source === 'excel_bdu'
                    ? 'File Excel BDU'
                    : 'Cập nhật thủ công'
                } · Cập nhật ${
                  progress.lastSyncedAt ? new Date(progress.lastSyncedAt).toLocaleString('vi-VN') : 'gần đây'
                }`
              : 'Chưa có dữ liệu học phần từ sv.bdu.edu.vn'}
          </p>
        </div>
        {isAuthed && (
          <div className="flex items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => setShowAddCourse((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#156b45] dark:text-[#34d399]" />
              Thêm môn học
            </button>
            <button
              type="button"
              onClick={onGoToSync}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Đồng bộ sv.bdu.edu.vn
            </button>
          </div>
        )}
      </div>

      {showAddCourse && (
        <form
          onSubmit={handleAddCourse}
          className="p-4 bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] rounded-xl grid grid-cols-1 sm:grid-cols-6 gap-3 no-print"
        >
          <div className="sm:col-span-1">
            <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1">Mã MH *</label>
            <input
              required
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="ENG101"
              className="w-full px-3 py-1.5 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#fffdf7] dark:bg-[#13231a] text-[#172b1f] dark:text-[#f4efe1]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1">
              Tên học phần *
            </label>
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nghe nói Tiếng Anh 1"
              className="w-full px-3 py-1.5 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#fffdf7] dark:bg-[#13231a] text-[#172b1f] dark:text-[#f4efe1]"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1">Số TC</label>
            <input
              type="number"
              min={1}
              max={10}
              value={newCredits}
              onChange={(e) => setNewCredits(e.target.value)}
              className="w-full px-3 py-1.5 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#fffdf7] dark:bg-[#13231a] text-[#172b1f] dark:text-[#f4efe1]"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1">Học kỳ</label>
            <input
              value={newSemName}
              onChange={(e) => {
                setNewSemName(e.target.value);
                setNewSemCode(e.target.value.replace(/[^0-9]/g, '') || '20261');
              }}
              className="w-full px-3 py-1.5 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#fffdf7] dark:bg-[#13231a] text-[#172b1f] dark:text-[#f4efe1]"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1">
              Điểm TK (10)
            </label>
            <input
              value={newScore10}
              onChange={(e) => setNewScore10(e.target.value)}
              placeholder="Chờ điểm"
              className="w-full px-3 py-1.5 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#fffdf7] dark:bg-[#13231a] text-[#172b1f] dark:text-[#f4efe1]"
            />
          </div>
          <div className="sm:col-span-3 flex items-center gap-4">
            <label className="inline-flex items-center gap-2 text-[#172b1f] dark:text-[#f4efe1] cursor-pointer">
              <input
                type="checkbox"
                checked={newIsReg}
                onChange={(e) => setNewIsReg(e.target.checked)}
                className="accent-[#156b45]"
              />
              Sinh viên đã đăng ký học phần này
            </label>
          </div>
          <div className="sm:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddCourse(false)}
              className="px-3.5 py-1.5 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-lg cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer"
            >
              Lưu học phần
            </button>
          </div>
        </form>
      )}

      {!progress || progress.courses.length === 0 ? (
        <div className="py-10 px-4 text-center border border-dashed border-[#ddd5c3] dark:border-[#284233] rounded-xl bg-[#f3ede0]/60 dark:bg-[#1a2f23]/60">
          <BookOpen className="w-8 h-8 text-[#156b45] dark:text-[#34d399] mx-auto mb-2.5" />
          <div className="font-bold text-[#172b1f] dark:text-[#f4efe1]">
            Chưa có dữ liệu môn mở, đăng ký học phần và điểm số
          </div>
          <p className="text-[#506356] dark:text-[#b0c2b5] max-w-md mx-auto mt-1">
            Kết nối tài khoản sv.bdu.edu.vn hoặc tải file Excel bảng điểm để theo dõi số môn mở trong kỳ, môn đã đăng ký và kết quả có điểm hay chưa.
          </p>
          {isAuthed && (
            <div className="mt-4 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onGoToSync}
                className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Lấy từ sv.bdu.edu.vn
              </button>
              <button
                type="button"
                onClick={() => setShowAddCourse(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#f3ede0] rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nhập môn thủ công
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* 4-column Academic Progress KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-xl border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23]">
              <div className="text-[#506356] dark:text-[#b0c2b5]">Mở trong kỳ</div>
              <div className="text-[24px] font-bold text-[#0369a1] dark:text-[#38bdf8] tabular-nums mt-1">
                {activeSummary?.totalOpenedCourses ?? 0}
                <span className="font-normal text-[#506356] dark:text-[#b0c2b5] ml-1.5">môn</span>
              </div>
            </div>
            <div className="p-4 rounded-xl border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23]">
              <div className="text-[#506356] dark:text-[#b0c2b5]">Đã đăng ký</div>
              <div className="text-[24px] font-bold text-[#156b45] dark:text-[#34d399] tabular-nums mt-1">
                {activeSummary?.registeredCoursesCount ?? 0}
                <span className="font-normal text-[#506356] dark:text-[#b0c2b5] ml-1.5">
                  môn · {activeSummary?.registeredCredits ?? 0} TC
                </span>
              </div>
            </div>
            <div className="p-4 rounded-xl border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23]">
              <div className="text-[#506356] dark:text-[#b0c2b5]">Hoàn thành có điểm</div>
              <div className="text-[24px] font-bold text-[#16a34a] dark:text-[#4ade80] tabular-nums mt-1">
                {activeSummary?.completedWithGradeCount ?? 0}
                <span className="font-normal text-[#506356] dark:text-[#b0c2b5] ml-1.5">môn</span>
              </div>
            </div>
            <div className="p-4 rounded-xl border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23]">
              <div className="text-[#506356] dark:text-[#b0c2b5]">Chưa có điểm</div>
              <div className="text-[24px] font-bold text-[#b45309] dark:text-[#fbbf24] tabular-nums mt-1">
                {activeSummary?.pendingGradeCount ?? 0}
                <span className="font-normal text-[#506356] dark:text-[#b0c2b5] ml-1.5">môn</span>
              </div>
            </div>
          </div>

          {/* Curriculum Credit Progress Bar */}
          <div className="p-4 rounded-xl border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-[#172b1f] dark:text-[#f4efe1]">
                  Tiến độ tích lũy Chương trình Đào tạo
                </span>
                <span className="tabular-nums text-[#156b45] dark:text-[#34d399] font-bold">
                  {progress.accumulatedCredits} / {progress.curriculumTotalCredits} TC (
                  {Math.min(
                    100,
                    Math.round((progress.accumulatedCredits * 100) / (progress.curriculumTotalCredits || 128))
                  )}
                  %)
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#ede6d5] dark:bg-[#213a2c] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#156b45] dark:bg-[#34d399] rounded-full transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((progress.accumulatedCredits * 100) / (progress.curriculumTotalCredits || 128))
                    )}%`,
                  }}
                />
              </div>
            </div>
            <div className="flex items-center gap-6 shrink-0 border-t sm:border-t-0 sm:border-l border-[#ebe4d4] dark:border-[#20382b] pt-2 sm:pt-0 sm:pl-6">
              <div>
                <div className="text-[#506356] dark:text-[#b0c2b5]">GPA Tích lũy (Hệ 4)</div>
                <div className="text-[18px] font-bold tabular-nums text-[#156b45] dark:text-[#34d399]">
                  {progress.gpa4 !== null && progress.gpa4 !== undefined ? progress.gpa4.toFixed(2) : '—'}
                </div>
              </div>
              <div>
                <div className="text-[#506356] dark:text-[#b0c2b5]">GPA (Hệ 10)</div>
                <div className="text-[18px] font-bold tabular-nums text-[#172b1f] dark:text-[#f4efe1]">
                  {progress.gpa10 !== null && progress.gpa10 !== undefined ? progress.gpa10.toFixed(2) : '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 no-print">
            <select
              value={selectedSem}
              onChange={(e) => setSelectedSem(e.target.value)}
              className="px-3.5 py-2 font-semibold border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:outline-none focus:border-[#156b45]"
            >
              <option value="all">Tất cả học kỳ ({semesters.length})</option>
              {semesters.map((s) => (
                <option key={s.semesterCode} value={s.semesterCode}>
                  {s.semesterName}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center gap-1 p-1 bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] rounded-lg overflow-x-auto max-w-full">
              {(
                [
                  ['all', 'Tất cả'],
                  ['eng_only', 'Mã ngành ENG'],
                  ['registered', 'Đã ĐK'],
                  ['graded', 'Đã có điểm'],
                  ['pending', 'Chờ điểm'],
                  ['unregistered', 'Mở chưa ĐK'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCourseFilter(key)}
                  className={`px-3 py-1.5 font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                    courseFilter === key
                      ? 'bg-[#fffdf7] dark:bg-[#13231a] text-[#156b45] dark:text-[#34d399] shadow-xs'
                      : 'text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Courses Table */}
          <div className="overflow-x-auto border border-[#ddd5c3] dark:border-[#284233] rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f3ede0] dark:bg-[#1a2f23] text-[#506356] dark:text-[#b0c2b5] border-b border-[#ddd5c3] dark:border-[#284233]">
                  <th className="py-3 px-3.5 font-bold">Mã MH</th>
                  <th className="py-3 px-3.5 font-bold">Tên học phần</th>
                  <th className="py-3 px-3.5 font-bold text-right">TC</th>
                  <th className="py-3 px-3.5 font-bold">Đăng ký</th>
                  <th className="py-3 px-3.5 font-bold">Trạng thái điểm</th>
                  <th className="py-3 px-3.5 font-bold text-right">GK</th>
                  <th className="py-3 px-3.5 font-bold text-right">Thi</th>
                  <th className="py-3 px-3.5 font-bold text-right">TK (10)</th>
                  <th className="py-3 px-3.5 font-bold text-right">Chữ</th>
                  {isAuthed && <th className="py-3 px-3.5 font-bold text-right no-print">Sửa</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebe4d4] dark:divide-[#20382b]">
                {filteredCourses.map((c) => {
                  const isGraded = c.gradeStatus === 'graded' && typeof c.totalScore10 === 'number';
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-[#f7f2e7] dark:hover:bg-[#192e22] transition-colors"
                    >
                      <td className="py-3 px-3.5 font-bold text-[#156b45] dark:text-[#34d399] whitespace-nowrap tabular-nums">
                        {c.courseCode}
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-bold text-[#172b1f] dark:text-[#f4efe1]">{c.courseName}</div>
                        <div className="text-[#506356] dark:text-[#b0c2b5]">
                          {c.semesterName}
                          {c.lecturer ? ` · GV: ${c.lecturer}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-right tabular-nums text-[#172b1f] dark:text-[#f4efe1]">
                        {c.credits}
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        {c.isRegistered ? (
                          <span className="text-[#156b45] dark:text-[#34d399] font-semibold">Đã đăng ký</span>
                        ) : (
                          <span className="text-[#506356] dark:text-[#b0c2b5]">Mở · Chưa ĐK</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        {!c.isRegistered ? (
                          <span className="text-[#6d8072] dark:text-[#8ea395]">Chưa học</span>
                        ) : isGraded ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#16a34a] dark:text-[#4ade80]">
                            <CheckCircle2 className="w-4 h-4" />
                            {c.passed === false ? 'Chưa đạt' : 'Hoàn thành · Có điểm'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#b45309] dark:text-[#fbbf24]">
                            <Clock className="w-4 h-4" />
                            Chưa có điểm
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right tabular-nums text-[#506356] dark:text-[#b0c2b5]">
                        {c.midtermScore ?? '—'}
                      </td>
                      <td className="py-3 px-3.5 text-right tabular-nums text-[#506356] dark:text-[#b0c2b5]">
                        {c.finalScore ?? '—'}
                      </td>
                      <td className="py-3 px-3.5 text-right tabular-nums font-bold text-[#172b1f] dark:text-[#f4efe1]">
                        {isAuthed && c.isRegistered ? (
                          <input
                            type="text"
                            defaultValue={
                              c.totalScore10 !== null && c.totalScore10 !== undefined ? String(c.totalScore10) : ''
                            }
                            placeholder="—"
                            onBlur={(e) => {
                              const next = e.target.value.trim();
                              const prev =
                                c.totalScore10 !== null && c.totalScore10 !== undefined ? String(c.totalScore10) : '';
                              if (next !== prev) handleQuickGradeUpdate(c.id, next);
                            }}
                            className="w-16 text-right px-2 py-1 border border-transparent hover:border-[#ddd5c3] dark:hover:border-[#284233] focus:border-[#156b45] rounded bg-transparent focus:bg-[#fffdf7] dark:focus:bg-[#13231a] text-[#172b1f] dark:text-[#f4efe1]"
                            title="Nhập điểm tổng kết hệ 10 và nhấn ra ngoài để lưu"
                          />
                        ) : isGraded ? (
                          c.totalScore10?.toFixed(1)
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right font-bold text-[#172b1f] dark:text-[#f4efe1]">
                        {c.letterGrade || '—'}
                      </td>
                      {isAuthed && (
                        <td className="py-3 px-3.5 text-right no-print">
                          <button
                            type="button"
                            onClick={() => handleDeleteCourse(c.id)}
                            title="Xóa học phần này"
                            className="p-1 text-[#6d8072] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
                {filteredCourses.length === 0 && (
                  <tr>
                    <td
                      colSpan={isAuthed ? 10 : 9}
                      className="py-8 text-center text-[#506356] dark:text-[#b0c2b5]"
                    >
                      Không có học phần nào khớp bộ lọc hiện tại.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
};

interface AcademicProgressBoardProps {
  students: StudentRecord[];
  onViewProfile: (mssv: string) => void;
  onGoToSync: () => void;
  onUploadFile: (file: File, mode: 'merge' | 'replace') => void;
}

export const AcademicProgressBoard: React.FC<AcademicProgressBoardProps> = ({
  students,
  onViewProfile,
  onGoToSync,
  onUploadFile,
}) => {
  const [query, setQuery] = useState('');
  const [syncFilter, setSyncFilter] = useState<'all' | 'synced' | 'unsynced'>('all');

  const stats = useMemo(() => {
    const syncedStudents = students.filter(
      (s) => s.academicProgress && s.academicProgress.courses.length > 0
    );
    let totalRegistered = 0;
    let totalGraded = 0;
    let totalPending = 0;
    let maxOpened = 0;

    for (const s of syncedStudents) {
      const sem = s.academicProgress?.semesters?.[0];
      if (sem) {
        if (sem.totalOpenedCourses > maxOpened) maxOpened = sem.totalOpenedCourses;
        totalRegistered += sem.registeredCoursesCount;
        totalGraded += sem.completedWithGradeCount;
        totalPending += sem.pendingGradeCount;
      }
    }

    return {
      syncedCount: syncedStudents.length,
      unsyncedCount: students.length - syncedStudents.length,
      maxOpened,
      totalRegistered,
      totalGraded,
      totalPending,
    };
  }, [students]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      const hasProgress = Boolean(s.academicProgress && s.academicProgress.courses.length > 0);
      if (syncFilter === 'synced' && !hasProgress) return false;
      if (syncFilter === 'unsynced' && hasProgress) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.mssv.toLowerCase().includes(q) ||
        (s.className || '').toLowerCase().includes(q)
      );
    });
  }, [students, query, syncFilter]);

  return (
    <div className="space-y-6 text-[15px]">
      <DataFileUploadCard
        title="Tải lên Dữ liệu Tiến độ Học tập & Bảng điểm (Mã ENG)"
        description="Tải file Excel (.xlsx, .csv) bảng điểm / học phần theo từng học kỳ hoặc file JSON xuất từ sv.bdu.edu.vn để web tự động cập nhật số môn mở, môn đã đăng ký và điểm số."
        templateType="progress"
        onUploadFile={onUploadFile}
      />

      {/* Top 4-column Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Đã đồng bộ từ sv.bdu.edu.vn</div>
          <div className="text-[28px] font-bold text-[#0369a1] dark:text-[#38bdf8] tabular-nums mt-1.5">
            {stats.syncedCount}
            <span className="text-[15px] font-normal text-[#506356] dark:text-[#b0c2b5] ml-1.5">
              / {students.length} SV
            </span>
          </div>
        </div>
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Môn mở trong kỳ (tối đa)</div>
          <div className="text-[28px] font-bold text-[#0f766e] dark:text-[#2dd4bf] tabular-nums mt-1.5">
            {stats.maxOpened}
            <span className="text-[15px] font-normal text-[#506356] dark:text-[#b0c2b5] ml-1.5">học phần</span>
          </div>
        </div>
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Tổng môn đã đăng ký</div>
          <div className="text-[28px] font-bold text-[#156b45] dark:text-[#34d399] tabular-nums mt-1.5">
            {stats.totalRegistered}
            <span className="text-[15px] font-normal text-[#506356] dark:text-[#b0c2b5] ml-1.5">lượt ĐK</span>
          </div>
        </div>
        <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
          <div className="text-[#506356] dark:text-[#b0c2b5]">Có điểm / Chờ công bố</div>
          <div className="text-[28px] font-bold tabular-nums mt-1.5 flex items-baseline gap-2">
            <span className="text-[#16a34a] dark:text-[#4ade80]">{stats.totalGraded}</span>
            <span className="text-[#c8bfaa] dark:text-[#3d5c4a] text-[20px]">/</span>
            <span className="text-[#b45309] dark:text-[#fbbf24]">{stats.totalPending}</span>
          </div>
        </div>
      </div>

      {/* Main Progress Tracking Table */}
      <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#ebe4d4] dark:border-[#20382b] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#506356] dark:text-[#b0c2b5] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm sinh viên theo tên, MSSV, lớp..."
                className="w-full pl-9 pr-3 py-2 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] placeholder:text-[#6d8072] focus:bg-[#fffdf7] dark:focus:bg-[#13231a] focus:outline-none focus:border-[#156b45]"
              />
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] rounded-lg">
              {(
                [
                  ['all', `Tất cả (${students.length})`],
                  ['synced', `Đã có dữ liệu (${stats.syncedCount})`],
                  ['unsynced', `Chưa đồng bộ (${stats.unsyncedCount})`],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSyncFilter(k)}
                  className={`px-3 py-1.5 font-semibold rounded-md cursor-pointer whitespace-nowrap transition-colors ${
                    syncFilter === k
                      ? 'bg-[#fffdf7] dark:bg-[#13231a] text-[#156b45] dark:text-[#34d399] shadow-xs'
                      : 'text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToSync}
            className="inline-flex items-center gap-2 px-4 py-2 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            Đồng bộ từ sv.bdu.edu.vn
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f3ede0] dark:bg-[#1a2f23] text-[#506356] dark:text-[#b0c2b5] border-b border-[#ddd5c3] dark:border-[#284233]">
                <th className="py-3.5 px-4 font-bold">Sinh viên</th>
                <th className="py-3.5 px-4 font-bold">Nguồn sv.bdu.edu.vn</th>
                <th className="py-3.5 px-4 font-bold text-right">Mở trong kỳ</th>
                <th className="py-3.5 px-4 font-bold text-right">Đã đăng ký</th>
                <th className="py-3.5 px-4 font-bold text-right">Đã có điểm</th>
                <th className="py-3.5 px-4 font-bold text-right">Chờ điểm</th>
                <th className="py-3.5 px-4 font-bold text-right">GPA (4.0)</th>
                <th className="py-3.5 px-4 font-bold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebe4d4] dark:divide-[#20382b]">
              {filtered.slice(0, 40).map((s) => {
                const prog = s.academicProgress;
                const sem = prog?.semesters?.[0];
                const hasData = Boolean(prog && prog.courses.length > 0);
                return (
                  <tr
                    key={s.id}
                    className="hover:bg-[#f7f2e7] dark:hover:bg-[#192e22] transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <StudentAvatar fullName={s.fullName} avatarUrl={s.avatarUrl} sizeClass="w-9 h-9" />
                        <div className="min-w-0">
                          <div className="font-bold text-[#172b1f] dark:text-[#f4efe1] truncate max-w-[200px]">
                            {s.fullName}
                          </div>
                          <div className="text-[#506356] dark:text-[#b0c2b5] tabular-nums">
                            {s.mssv} · {s.cohort}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {hasData ? (
                        <span className="inline-flex items-center gap-1.5 text-[#16a34a] dark:text-[#4ade80] font-semibold">
                          <CheckCircle2 className="w-4 h-4" />
                          {prog?.currentSemesterName || 'Đã đồng bộ'}
                        </span>
                      ) : (
                        <span className="text-[#6d8072] dark:text-[#8ea395]">Chưa đồng bộ</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#172b1f] dark:text-[#f4efe1]">
                      {sem ? `${sem.totalOpenedCourses} môn` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#156b45] dark:text-[#34d399]">
                      {sem ? `${sem.registeredCoursesCount} môn (${sem.registeredCredits} TC)` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold text-[#16a34a] dark:text-[#4ade80]">
                      {sem ? sem.completedWithGradeCount : '—'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold text-[#b45309] dark:text-[#fbbf24]">
                      {sem ? sem.pendingGradeCount : '—'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold text-[#172b1f] dark:text-[#f4efe1]">
                      {prog?.gpa4 !== null && prog?.gpa4 !== undefined ? prog.gpa4.toFixed(2) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewProfile(s.mssv)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-[#156b45] dark:text-[#6ee7b7] bg-[#e4f3ea] dark:bg-[#193827] hover:bg-[#d2ebd9] dark:hover:bg-[#224b35] rounded-lg cursor-pointer"
                      >
                        {hasData ? <ExternalLink className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                        {hasData ? 'Xem tiến độ' : 'Cập nhật'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#506356] dark:text-[#b0c2b5]">
                    Không tìm thấy sinh viên phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 40 && (
          <div className="px-5 py-3 border-t border-[#ebe4d4] dark:border-[#20382b] text-[#506356] dark:text-[#b0c2b5]">
            Hiển thị 40 / {filtered.length} sinh viên đầu tiên. Sử dụng ô tìm kiếm để lọc nhanh theo MSSV hoặc họ tên.
          </div>
        )}
      </div>
    </div>
  );
};
