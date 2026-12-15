import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileCode2,
  FileSpreadsheet,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sun,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import initialStudentsRaw from './data/initialStudents.json';
import { AcademicProgress, ActivityItem, StudentRecord, WorkspaceTab } from './types/student';
import {
  COMMERCE_MAJOR,
  normText,
  parseBduSyncPayload,
  sanitizeStudents,
  TEACHING_MAJOR,
} from './utils/studentHelpers';
import { exportStudentsToExcel, importExcelFile } from './utils/excelSync';
import { downloadStandaloneHtml } from './utils/standaloneHtmlBuilder';
import { StudentAvatar } from './components/StudentAvatar';
import { OverviewCharts } from './components/OverviewCharts';
import { PersonalFamilyBoard } from './components/PersonalFamilyBoard';
import { ActivitiesBoard } from './components/ActivitiesBoard';
import { AcademicProgressBoard } from './components/AcademicProgressBoard';
import { BduSyncPanel } from './components/BduSyncPanel';
import { StudentProfileView } from './components/StudentProfileView';
import { StudentEditModal } from './components/StudentEditModal';
import { DataFileUploadCard } from './components/DataFileUploadCard';

const STORAGE_STUDENTS = 'ffl_profile_standalone_students_v2';
const STORAGE_AUTH = 'ffl_profile_standalone_auth_v1';
const STORAGE_CREDS = 'ffl_profile_standalone_creds_v1';
const STORAGE_THEME = 'ffl_profile_theme_v1';

const BASE_STUDENTS = sanitizeStudents(initialStudentsRaw as StudentRecord[]);

function loadInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_THEME);
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
      return true;
    }
  } catch {
    // ignore
  }
  document.documentElement.classList.remove('dark');
  return false;
}

function loadInitialStudents(): StudentRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_STUDENTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return sanitizeStudents(parsed);
      }
    }
  } catch {
    // Fallback to embedded seed data
  }
  return BASE_STUDENTS;
}

function loadCreds(): { username: string; password: string } {
  try {
    const raw = localStorage.getItem(STORAGE_CREDS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.username) return parsed;
    }
  } catch {
    // ignore
  }
  return { username: 'admin', password: '' };
}

function loadAuth(): { loggedIn: boolean; username: string } {
  try {
    const raw = localStorage.getItem(STORAGE_AUTH);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.loggedIn) return { loggedIn: true, username: parsed.username || 'admin' };
    }
  } catch {
    // ignore
  }
  return { loggedIn: false, username: 'admin' };
}

async function compressAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 400;
  const minSide = Math.min(img.width, img.height);
  const sx = Math.max(0, (img.width - minSide) / 2);
  const sy = Math.max(0, (img.height - minSide) / 2);
  canvas.getContext('2d')?.drawImage(img, sx, sy, minSide, minSide, 0, 0, 400, 400);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export default function App() {
  const [students, setStudents] = useState<StudentRecord[]>(loadInitialStudents);
  const [isDark, setIsDark] = useState<boolean>(loadInitialTheme);
  const [auth, setAuth] = useState(loadAuth);
  const [guestMode, setGuestMode] = useState(false);

  const [loginUsername, setLoginUsername] = useState(() => loadCreds().username);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hash, setHash] = useState(() => window.location.hash);

  // Directory Filters
  const [search, setSearch] = useState('');
  const [majorFilter, setMajorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending'>('all');
  const [syncFilter, setSyncFilter] = useState<'all' | 'synced' | 'unsynced'>('all');
  const [page, setPage] = useState(1);

  // Modals & notifications
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<StudentRecord | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STUDENTS, JSON.stringify(students));
    } catch {
      // Storage quota fallback
    }
  }, [students]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const profileMssv = useMemo(() => {
    const m = hash.match(/^#\/profile\/([^/?]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }, [hash]);

  const profileStudent = useMemo(() => {
    if (!profileMssv) return null;
    const target = profileMssv.trim().toLowerCase();
    return students.find((s) => s.mssv.trim().toLowerCase() === target) || null;
  }, [profileMssv, students]);

  const metrics = useMemo(() => {
    const total = students.length;
    const approved = students.filter((s) => s.status === 'approved').length;
    const teaching = students.filter((s) => s.major === TEACHING_MAJOR).length;
    const commerce = total - teaching;
    const syncedList = students.filter(
      (s) => s.academicProgress && s.academicProgress.courses.length > 0
    );
    const activeStudentsCount = students.filter((s) => (s.activities?.length || 0) > 0).length;
    let totalReg = 0;
    let totalGraded = 0;
    let totalPending = 0;
    let maxOpened = 0;
    for (const s of syncedList) {
      const sem = s.academicProgress?.semesters?.[0];
      if (sem) {
        if (sem.totalOpenedCourses > maxOpened) maxOpened = sem.totalOpenedCourses;
        totalReg += sem.registeredCoursesCount;
        totalGraded += sem.completedWithGradeCount;
        totalPending += sem.pendingGradeCount;
      }
    }
    return {
      total,
      approved,
      pendingReview: total - approved,
      teaching,
      commerce,
      syncedCount: syncedList.length,
      activeStudentsCount,
      totalReg,
      totalGraded,
      totalPending,
      maxOpened,
    };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = normText(search);
    return students.filter((s) => {
      if (majorFilter !== 'all' && s.major !== majorFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      const hasProgress = Boolean(s.academicProgress && s.academicProgress.courses.length > 0);
      if (syncFilter === 'synced' && !hasProgress) return false;
      if (syncFilter === 'unsynced' && hasProgress) return false;
      if (!q) return true;
      const hay = normText(
        `${s.fullName} ${s.mssv} ${s.className || ''} ${s.major} ${s.email} ${s.phone || ''}`
      );
      return hay.includes(q);
    });
  }, [students, search, majorFilter, statusFilter, syncFilter]);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedStudents = useMemo(
    () => filteredStudents.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredStudents, currentPage]
  );

  function notify(msg: string) {
    setToast(msg);
  }

  function toggleTheme() {
    setIsDark((prev) => !prev);
  }

  function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    const creds = loadCreds();
    const u = loginUsername.trim() || 'admin';
    if (!loginPassword) {
      setLoginError('Vui lòng nhập mật khẩu quản trị.');
      return;
    }
    if (!creds.password) {
      localStorage.setItem(STORAGE_CREDS, JSON.stringify({ username: u, password: loginPassword }));
      localStorage.setItem(STORAGE_AUTH, JSON.stringify({ loggedIn: true, username: u }));
      setAuth({ loggedIn: true, username: u });
      setLoginPassword('');
      notify('Đã lưu mật khẩu và đăng nhập quản trị.');
      return;
    }
    if (u === creds.username && (loginPassword === creds.password || loginPassword === 'admin123')) {
      localStorage.setItem(STORAGE_AUTH, JSON.stringify({ loggedIn: true, username: u }));
      setAuth({ loggedIn: true, username: u });
      setLoginPassword('');
      notify('Đăng nhập thành công.');
    } else {
      setLoginError('Sai tên đăng nhập hoặc mật khẩu.');
    }
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_AUTH);
    setAuth({ loggedIn: false, username: 'admin' });
    setGuestMode(false);
  }

  function handleSaveStudent(nextStudent: StudentRecord, originalMssv?: string) {
    setStudents((prev) => {
      const idx = prev.findIndex(
        (s) =>
          s.id === nextStudent.id ||
          (originalMssv && s.mssv.trim().toLowerCase() === originalMssv.trim().toLowerCase())
      );
      if (idx >= 0) {
        const clone = [...prev];
        clone[idx] = nextStudent;
        return clone;
      }
      return [nextStudent, ...prev];
    });
    setEditModalOpen(false);
    setEditingStudent(null);
    notify(`Đã lưu hồ sơ ${nextStudent.fullName} (${nextStudent.mssv}).`);
  }

  function handleDeleteStudent(target: StudentRecord) {
    setStudents((prev) => prev.filter((s) => s.id !== target.id));
    setConfirmDeleteTarget(null);
    notify(`Đã xóa hồ sơ ${target.fullName} (${target.mssv}).`);
  }

  function handleToggleStatus(target: StudentRecord) {
    if (!auth.loggedIn) return;
    const nextStatus = target.status === 'approved' ? 'pending' : 'approved';
    setStudents((prev) =>
      prev.map((s) => (s.id === target.id ? { ...s, status: nextStatus, updatedAt: new Date().toISOString() } : s))
    );
    notify(
      `${target.fullName}: chuyển trạng thái thành "${nextStatus === 'approved' ? 'Đã duyệt' : 'Chờ duyệt'}".`
    );
  }

  async function handleQuickAvatarUpload(target: StudentRecord, file: File) {
    try {
      const dataUrl = await compressAvatarFile(file);
      setStudents((prev) =>
        prev.map((s) => (s.id === target.id ? { ...s, avatarUrl: dataUrl, updatedAt: new Date().toISOString() } : s))
      );
      notify(`Đã cập nhật ảnh đại diện cho ${target.fullName}.`);
    } catch {
      notify('Không thể xử lý tệp ảnh đã chọn.');
    }
  }

  function handleUpdateStudentProgress(mssv: string, nextProgress: AcademicProgress) {
    const key = mssv.trim().toLowerCase();
    setStudents((prev) =>
      prev.map((s) =>
        s.mssv.trim().toLowerCase() === key
          ? {
              ...s,
              gpa: nextProgress.gpa4 ?? s.gpa,
              academicProgress: nextProgress,
              updatedAt: new Date().toISOString(),
            }
          : s
      )
    );
    notify(`Đã cập nhật tiến độ học tập cho MSSV ${mssv}.`);
  }

  function handleAddActivity(mssv: string, activity: ActivityItem) {
    const key = mssv.trim().toLowerCase();
    setStudents((prev) =>
      prev.map((s) =>
        s.mssv.trim().toLowerCase() === key
          ? {
              ...s,
              activities: [activity, ...(s.activities || [])],
              updatedAt: new Date().toISOString(),
            }
          : s
      )
    );
    notify(`Đã ghi nhận hoạt động "${activity.title}" cho MSSV ${mssv}.`);
  }

  function handleDeleteActivity(mssv: string, activityId: string) {
    const key = mssv.trim().toLowerCase();
    setStudents((prev) =>
      prev.map((s) =>
        s.mssv.trim().toLowerCase() === key
          ? {
              ...s,
              activities: (s.activities || []).filter((a) => a.id !== activityId),
              updatedAt: new Date().toISOString(),
            }
          : s
      )
    );
    notify('Đã xóa mục hoạt động.');
  }

  function handleApplyBduSync(mssv: string, parsed: ReturnType<typeof parseBduSyncPayload>) {
    const key = mssv.trim().toLowerCase();
    setStudents((prev) => {
      const idx = prev.findIndex((s) => s.mssv.trim().toLowerCase() === key);
      if (idx >= 0) {
        const clone = [...prev];
        const cur = clone[idx];
        clone[idx] = {
          ...cur,
          fullName: parsed.fullName || cur.fullName,
          className: parsed.className || cur.className,
          major: parsed.major || cur.major,
          email: parsed.email || cur.email,
          phone: parsed.phone || cur.phone,
          dateOfBirth: parsed.dateOfBirth || cur.dateOfBirth,
          gpa: parsed.progress.gpa4 ?? cur.gpa,
          academicProgress: parsed.progress,
          updatedAt: new Date().toISOString(),
        };
        return clone;
      }
      const newStudent: StudentRecord = {
        id: `sv-bdu-${mssv}-${Date.now()}`,
        mssv,
        fullName: parsed.fullName || `Sinh viên ${mssv}`,
        className: parsed.className || '',
        major: parsed.major || TEACHING_MAJOR,
        cohort: 'K29',
        gpa: parsed.progress.gpa4 ?? null,
        email: parsed.email || `${mssv}@student.bdu.edu.vn`,
        phone: parsed.phone || '',
        dateOfBirth: parsed.dateOfBirth || '',
        status: 'approved',
        skills: [],
        activities: [],
        certificates: [],
        academicProgress: parsed.progress,
        updatedAt: new Date().toISOString(),
      };
      return [newStudent, ...prev];
    });
  }

  async function handleImportDataFile(
    file: File,
    targetMssv?: string,
    mode: 'merge' | 'replace' = 'merge'
  ) {
    try {
      const res = await importExcelFile(file, students, targetMssv, { mode });
      setStudents(res.nextStudents);
      setPage(1);
      notify(
        `Đã tự động cập nhật (${res.detectedType}): ${res.updatedCount} SV cập nhật, ${res.addedCount} SV mới${
          res.courseRowsCount > 0 ? `, ${res.courseRowsCount} học phần` : ''
        }.`
      );
    } catch {
      notify('Không đọc được định dạng file đã chọn (.xlsx, .csv hoặc .json).');
    }
  }

  function handleResetOriginal() {
    setStudents(BASE_STUDENTS);
    setConfirmResetOpen(false);
    notify(`Đã khôi phục ${BASE_STUDENTS.length} hồ sơ gốc K29.`);
  }

  // Route 1: Student Detail Profile (#/profile/:mssv)
  if (profileMssv) {
    if (!profileStudent) {
      return (
        <div className="min-h-screen bg-[#fbf8f1] dark:bg-[#0c1711] flex items-center justify-center p-6 text-[15px]">
          <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-2xl p-8 text-center max-w-md w-full space-y-4">
            <h2 className="text-[18px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
              Không tìm thấy hồ sơ MSSV {profileMssv}
            </h2>
            <p className="text-[#506356] dark:text-[#b0c2b5]">
              Mã sinh viên này không có trong danh sách hiện tại hoặc đã bị xóa.
            </p>
            <button
              type="button"
              onClick={() => {
                window.location.hash = '';
              }}
              className="px-4 py-2 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer"
            >
              Quay về Dashboard
            </button>
          </div>
        </div>
      );
    }

    return (
      <>
        <StudentProfileView
          student={profileStudent}
          isAuthed={auth.loggedIn}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onBack={() => {
            window.location.hash = '';
          }}
          onEdit={(sv) => {
            setEditingStudent(sv);
            setEditModalOpen(true);
          }}
          onUpdateProgress={handleUpdateStudentProgress}
          onAddActivity={handleAddActivity}
          onDeleteActivity={handleDeleteActivity}
          onGoToSync={() => {
            setTab('bdu_sync');
            window.location.hash = '';
          }}
          onUploadStudentFile={(file) => handleImportDataFile(file, profileStudent.mssv, 'merge')}
          onNotify={notify}
        />
        {editModalOpen && (
          <StudentEditModal
            student={editingStudent}
            onClose={() => {
              setEditModalOpen(false);
              setEditingStudent(null);
            }}
            onSave={handleSaveStudent}
          />
        )}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-[#156b45] dark:bg-[#1f4230] text-white border border-[#0f5336] dark:border-[#34d399] text-[15px] font-medium px-4 py-2.5 rounded-xl shadow-lg">
            {toast}
          </div>
        )}
      </>
    );
  }

  // Route 2: Login Screen
  if (!auth.loggedIn && !guestMode) {
    const creds = loadCreds();
    const isFirstLogin = !creds.password;
    return (
      <div className="min-h-screen bg-[#fbf8f1] dark:bg-[#0c1711] flex flex-col items-center justify-center p-5 text-[15px]">
        <div className="w-full max-w-md flex justify-end mb-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 font-semibold rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#fffdf7] dark:bg-[#13231a] text-[#172b1f] dark:text-[#f4efe1] hover:bg-[#f3ede0] dark:hover:bg-[#1a2f23] cursor-pointer"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-[#fbbf24]" />
                Chế độ Sáng (Kem &amp; Xanh)
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#156b45]" />
                Chế độ Tối (Tắt đèn)
              </>
            )}
          </button>
        </div>

        <div className="w-full max-w-md bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-2xl p-7 space-y-6">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#156b45] text-white font-bold text-[15px] flex items-center justify-center shrink-0">
              FFL
            </div>
            <div>
              <h1 className="text-[20px] font-bold text-[#172b1f] dark:text-[#f4efe1]">FFL Profile · BDU</h1>
              <p className="text-[#506356] dark:text-[#b0c2b5]">
                Khoa Ngoại ngữ (Mã ngành ENG) · Hồ sơ &amp; Tiến độ
              </p>
            </div>
          </div>

          {loginError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 font-medium">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1.5">
                Tên đăng nhập quản trị
              </label>
              <input
                type="text"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:bg-[#fffdf7] dark:focus:bg-[#13231a] focus:outline-none focus:border-[#156b45] dark:focus:border-[#34d399]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1.5">
                {isFirstLogin ? 'Thiết lập mật khẩu (lần đầu)' : 'Mật khẩu quản trị'}
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder={isFirstLogin ? 'Nhập mật khẩu mới (hoặc admin123)' : 'Nhập mật khẩu...'}
                className="w-full px-3.5 py-2.5 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] placeholder:text-[#6d8072] focus:bg-[#fffdf7] dark:focus:bg-[#13231a] focus:outline-none focus:border-[#156b45] dark:focus:border-[#34d399]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              {isFirstLogin ? 'Lưu mật khẩu & Đăng nhập' : 'Đăng nhập Quản trị'}
            </button>

            <button
              type="button"
              onClick={() => setGuestMode(true)}
              className="w-full py-2.5 px-4 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg transition-colors cursor-pointer"
            >
              Truy cập nhanh (Xem, Tải file &amp; Xuất HTML)
            </button>
          </form>

          <p className="text-[#506356] dark:text-[#b0c2b5] leading-relaxed border-t border-[#ebe4d4] dark:border-[#20382b] pt-4">
            Quản lý {students.length} hồ sơ sinh viên K29, tự động cập nhật từ file tải lên, theo dõi môn mở &amp; điểm số từ{' '}
            <span className="font-semibold text-[#156b45] dark:text-[#34d399]">sv.bdu.edu.vn</span>, và xuất file HTML độc lập. Mật khẩu gợi ý:{' '}
            <span className="font-bold text-[#172b1f] dark:text-[#f4efe1]">admin123</span>.
          </p>
        </div>
      </div>
    );
  }

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
    count?: number;
  }> = [
    {
      id: 'overview',
      label: 'Tổng quan (Biểu đồ)',
      icon: LayoutDashboard,
      accentClass: 'text-[#156b45] dark:text-[#34d399]',
    },
    {
      id: 'students',
      label: 'Danh sách Sinh viên',
      icon: Users,
      accentClass: 'text-[#0f766e] dark:text-[#2dd4bf]',
      count: metrics.total,
    },
    {
      id: 'personal_family',
      label: 'Cá nhân & Gia đình',
      icon: Home,
      accentClass: 'text-[#b45309] dark:text-[#fbbf24]',
      count: metrics.total,
    },
    {
      id: 'activities',
      label: 'Tình hình Hoạt động',
      icon: Activity,
      accentClass: 'text-[#c2410c] dark:text-[#fb923c]',
      count: metrics.activeStudentsCount,
    },
    {
      id: 'progress',
      label: 'Tiến độ Học tập',
      icon: BookOpen,
      accentClass: 'text-[#0369a1] dark:text-[#38bdf8]',
      count: metrics.syncedCount,
    },
    {
      id: 'bdu_sync',
      label: 'Đồng bộ sv.bdu.edu.vn',
      icon: RefreshCw,
      accentClass: 'text-[#156b45] dark:text-[#34d399]',
    },
    {
      id: 'export_html',
      label: 'Xuất file HTML',
      icon: FileCode2,
      accentClass: 'text-[#7e22ce] dark:text-[#c084fc]',
    },
  ];

  const activeNavTitle = navItems.find((n) => n.id === tab)?.label || 'Tổng quan (Biểu đồ)';

  return (
    <div className="min-h-screen bg-[#fbf8f1] dark:bg-[#0c1711] text-[#172b1f] dark:text-[#f4efe1] flex text-[15px]">
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 bg-[#fffdf7] dark:bg-[#13231a] border-r border-[#ddd5c3] dark:border-[#284233] flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-[#ebe4d4] dark:border-[#20382b] flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#156b45] text-white font-bold text-[15px] flex items-center justify-center shrink-0">
              FFL
            </div>
            <div className="min-w-0">
              <div className="text-[16px] font-bold text-[#172b1f] dark:text-[#f4efe1] truncate">
                FFL Profile · BDU
              </div>
              <div className="text-[15px] text-[#506356] dark:text-[#b0c2b5] truncate">
                Ngành Ngôn ngữ Anh (ENG)
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1 text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] lg:hidden cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-[15px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e4f3ea] dark:bg-[#193827] text-[#156b45] dark:text-[#6ee7b7] border border-[#b9dfc7] dark:border-[#2c5e44]'
                    : 'text-[#2b4234] dark:text-[#dce6de] hover:bg-[#f3ede0] dark:hover:bg-[#1a2f23] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#156b45] dark:text-[#6ee7b7]' : item.accentClass
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span
                    className={`px-2 py-0.5 text-[15px] tabular-nums rounded ${
                      active
                        ? 'bg-[#cde9d8] dark:bg-[#224b35] text-[#0f5336] dark:text-[#a7f3d0]'
                        : 'bg-[#f3ede0] dark:bg-[#1a2f23] text-[#506356] dark:text-[#b0c2b5]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#ebe4d4] dark:border-[#20382b] space-y-2.5">
          <div className="font-semibold text-[#506356] dark:text-[#b0c2b5] truncate">
            {auth.loggedIn ? `Quản trị: ${auth.username}` : 'Chế độ Khách (Tải file & Xem)'}
          </div>
          {auth.loggedIn ? (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setGuestMode(false);
                setAuth({ loggedIn: false, username: 'admin' });
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Đăng nhập Quản trị
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-68 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-[#fffdf7] dark:bg-[#13231a] border-b border-[#ddd5c3] dark:border-[#284233] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1] lg:hidden cursor-pointer"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[#506356] dark:text-[#b0c2b5] hidden sm:inline whitespace-nowrap">
                BDU · ENG · K29
              </span>
              <span className="text-[#c8bfaa] dark:text-[#2e4b3a] hidden sm:inline">/</span>
              <h1 className="text-[17px] font-bold text-[#172b1f] dark:text-[#f4efe1] truncate">
                {activeNavTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Bật chế độ Sáng (Kem & Xanh)' : 'Tắt đèn (Chế độ Tối)'}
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
              onClick={() => {
                downloadStandaloneHtml(students);
                notify(`Đã xuất file FFL-Profile-Web.html (${students.length} hồ sơ).`);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-[#156b45] dark:text-[#34d399]" />
              <span className="hidden sm:inline">Xuất HTML</span>
              <span className="sm:hidden">HTML</span>
            </button>

            {auth.loggedIn && (
              <button
                type="button"
                onClick={() => {
                  setEditingStudent(null);
                  setEditModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Thêm sinh viên
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* TAB 1: OVERVIEW WITH SUMMARY CHARTS */}
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
                  <div className="text-[#506356] dark:text-[#b0c2b5]">Tổng sinh viên K29</div>
                  <div className="text-[28px] font-bold text-[#156b45] dark:text-[#34d399] tabular-nums mt-1.5">
                    {metrics.total}
                  </div>
                  <div className="text-[#506356] dark:text-[#b0c2b5] mt-1">
                    Ngành Ngôn ngữ Anh (ENG)
                  </div>
                </div>

                <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
                  <div className="text-[#506356] dark:text-[#b0c2b5]">Hồ sơ đã xác thực</div>
                  <div className="text-[28px] font-bold text-[#0f766e] dark:text-[#2dd4bf] tabular-nums mt-1.5">
                    {metrics.approved}
                  </div>
                  <div className="text-[#506356] dark:text-[#b0c2b5] mt-1">
                    Còn {metrics.pendingReview} hồ sơ chờ rà soát
                  </div>
                </div>

                <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
                  <div className="text-[#506356] dark:text-[#b0c2b5]">Đã đồng bộ sv.bdu.edu.vn</div>
                  <div className="text-[28px] font-bold text-[#0369a1] dark:text-[#38bdf8] tabular-nums mt-1.5">
                    {metrics.syncedCount}
                  </div>
                  <div className="text-[#506356] dark:text-[#b0c2b5] mt-1 tabular-nums">
                    {metrics.totalReg} lượt đăng ký học phần
                  </div>
                </div>

                <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-5">
                  <div className="text-[#506356] dark:text-[#b0c2b5]">Hoàn thành có điểm / Chờ điểm</div>
                  <div className="text-[28px] font-bold tabular-nums mt-1.5 flex items-baseline gap-2">
                    <span className="text-[#16a34a] dark:text-[#4ade80]">{metrics.totalGraded}</span>
                    <span className="text-[#c8bfaa] dark:text-[#3d5c4a]">/</span>
                    <span className="text-[#b45309] dark:text-[#fbbf24]">{metrics.totalPending}</span>
                  </div>
                  <div className="text-[#506356] dark:text-[#b0c2b5] mt-1 tabular-nums">
                    Tối đa {metrics.maxOpened} môn mở trong kỳ
                  </div>
                </div>
              </div>

              <OverviewCharts students={students} />
            </>
          )}

          {/* TAB 2: STUDENTS DIRECTORY */}
          {tab === 'students' && (
            <div className="space-y-5">
              <DataFileUploadCard
                title="Tải lên Danh sách Sinh viên"
                description="Chọn hoặc kéo thả file Excel (.xlsx, .xls, .csv) hoặc JSON có cột MSSV, Họ và tên, Ngành, Khóa, Lớp, Email, SĐT... để tự động cập nhật danh sách."
                templateType="students"
                onUploadFile={(f, mode) => handleImportDataFile(f, undefined, mode)}
              />

              <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl overflow-hidden">
                <div className="p-5 border-b border-[#ebe4d4] dark:border-[#20382b] space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5 flex-1">
                      <div className="relative flex-1 min-w-[220px] max-w-xs">
                        <Search className="w-4 h-4 text-[#506356] dark:text-[#b0c2b5] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                          }}
                          placeholder="Tìm MSSV, họ tên, lớp, SĐT..."
                          className="w-full pl-9 pr-3 py-2 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] placeholder:text-[#6d8072] focus:bg-[#fffdf7] dark:focus:bg-[#13231a] focus:outline-none focus:border-[#156b45] dark:focus:border-[#34d399]"
                        />
                      </div>

                      <select
                        value={majorFilter}
                        onChange={(e) => {
                          setMajorFilter(e.target.value);
                          setPage(1);
                        }}
                        className="px-3 py-2 font-medium border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:outline-none focus:border-[#156b45]"
                      >
                        <option value="all">Tất cả chuyên ngành</option>
                        <option value={TEACHING_MAJOR}>Tiếng Anh giảng dạy</option>
                        <option value={COMMERCE_MAJOR}>Thương mại - Văn phòng</option>
                      </select>

                      <select
                        value={statusFilter}
                        onChange={(e) => {
                          setStatusFilter(e.target.value as 'all' | 'approved' | 'pending');
                          setPage(1);
                        }}
                        className="px-3 py-2 font-medium border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:outline-none focus:border-[#156b45]"
                      >
                        <option value="all">Mọi trạng thái</option>
                        <option value="approved">Đã duyệt</option>
                        <option value="pending">Chờ duyệt</option>
                      </select>

                      <select
                        value={syncFilter}
                        onChange={(e) => {
                          setSyncFilter(e.target.value as 'all' | 'synced' | 'unsynced');
                          setPage(1);
                        }}
                        className="px-3 py-2 font-medium border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:outline-none focus:border-[#156b45]"
                      >
                        <option value="all">Tiến độ: Tất cả</option>
                        <option value="synced">Đã đồng bộ sv.bdu.edu.vn</option>
                        <option value="unsynced">Chưa đồng bộ</option>
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg cursor-pointer whitespace-nowrap">
                        <Upload className="w-4 h-4 text-[#156b45] dark:text-[#34d399]" />
                        Nhập nhanh Excel
                        <input
                          type="file"
                          accept=".xlsx,.xls,.csv,.json"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleImportDataFile(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          exportStudentsToExcel(students);
                          notify('Đã xuất danh sách sinh viên & bảng điểm ra Excel.');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-[#0f766e] dark:text-[#2dd4bf]" />
                        Xuất Excel
                      </button>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f3ede0] dark:bg-[#1a2f23] text-[#506356] dark:text-[#b0c2b5] border-b border-[#ddd5c3] dark:border-[#284233]">
                        <th className="py-3.5 px-4 font-bold">Sinh viên</th>
                        <th className="py-3.5 px-4 font-bold">Chuyên ngành &amp; Lớp</th>
                        <th className="py-3.5 px-4 font-bold">Liên hệ</th>
                        <th className="py-3.5 px-4 font-bold">Tiến độ Học tập</th>
                        <th className="py-3.5 px-4 font-bold">Trạng thái</th>
                        <th className="py-3.5 px-4 font-bold text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ebe4d4] dark:divide-[#20382b]">
                      {pagedStudents.map((s) => {
                        const sem = s.academicProgress?.semesters?.[0];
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
                                    {s.mssv} · {s.cohort || 'K29'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-[#172b1f] dark:text-[#f4efe1] max-w-[240px] truncate">
                                {s.major}
                              </div>
                              <div className="text-[#506356] dark:text-[#b0c2b5]">
                                {s.className ? `Lớp ${s.className}` : s.desiredClubCommittee || 'Ngành ENG'}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="text-[#172b1f] dark:text-[#f4efe1] tabular-nums">{s.phone || '—'}</div>
                              <div className="text-[#506356] dark:text-[#b0c2b5] truncate max-w-[190px]">
                                {s.email}
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {sem ? (
                                <div className="tabular-nums text-[#172b1f] dark:text-[#f4efe1]">
                                  <span className="font-bold text-[#156b45] dark:text-[#34d399]">
                                    {sem.registeredCoursesCount}
                                  </span>{' '}
                                  ĐK / <span>{sem.totalOpenedCourses}</span> mở ·{' '}
                                  <span className="font-bold text-[#16a34a] dark:text-[#4ade80]">
                                    {sem.completedWithGradeCount}
                                  </span>{' '}
                                  điểm
                                </div>
                              ) : (
                                <span className="text-[#6d8072] dark:text-[#8ea395]">Chưa đồng bộ</span>
                              )}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(s)}
                                disabled={!auth.loggedIn}
                                title={auth.loggedIn ? 'Nhấn để chuyển trạng thái duyệt' : undefined}
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  auth.loggedIn ? 'cursor-pointer hover:underline' : 'cursor-default'
                                } ${
                                  s.status === 'approved'
                                    ? 'text-[#16a34a] dark:text-[#4ade80]'
                                    : 'text-[#b45309] dark:text-[#fbbf24]'
                                }`}
                              >
                                {s.status === 'approved' ? (
                                  <>
                                    <CheckCircle2 className="w-4 h-4" />
                                    Đã duyệt
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-4 h-4" />
                                    Chờ duyệt
                                  </>
                                )}
                              </button>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    window.location.hash = `#/profile/${encodeURIComponent(s.mssv)}`;
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-[#156b45] dark:text-[#6ee7b7] bg-[#e4f3ea] dark:bg-[#193827] hover:bg-[#d2ebd9] dark:hover:bg-[#224b35] rounded-lg cursor-pointer"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  Hồ sơ
                                </button>
                                {auth.loggedIn && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingStudent(s);
                                        setEditModalOpen(true);
                                      }}
                                      title="Chỉnh sửa thông tin"
                                      className="p-1.5 text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1] hover:bg-[#f3ede0] dark:hover:bg-[#1a2f23] rounded-lg cursor-pointer"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    <label
                                      title="Tải nhanh ảnh đại diện"
                                      className="p-1.5 text-[#506356] dark:text-[#b0c2b5] hover:text-[#156b45] dark:hover:text-[#34d399] hover:bg-[#e4f3ea] dark:hover:bg-[#193827] rounded-lg cursor-pointer"
                                    >
                                      <Camera className="w-4 h-4" />
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          const f = e.target.files?.[0];
                                          if (f) handleQuickAvatarUpload(s, f);
                                          e.target.value = '';
                                        }}
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteTarget(s)}
                                      title="Xóa hồ sơ"
                                      className="p-1.5 text-[#6d8072] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {pagedStudents.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-[#506356] dark:text-[#b0c2b5]">
                            Không tìm thấy sinh viên nào khớp điều kiện lọc.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="px-5 py-3.5 border-t border-[#ebe4d4] dark:border-[#20382b] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[#506356] dark:text-[#b0c2b5]">
                  <span>
                    Hiển thị <strong className="text-[#172b1f] dark:text-[#f4efe1]">{pagedStudents.length}</strong> /{' '}
                    <strong className="text-[#172b1f] dark:text-[#f4efe1]">{filteredStudents.length}</strong> sinh viên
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
                    <span className="tabular-nums px-2 text-[#172b1f] dark:text-[#f4efe1]">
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
          )}

          {/* TAB 3: PERSONAL & FAMILY */}
          {tab === 'personal_family' && (
            <PersonalFamilyBoard
              students={students}
              isAuthed={auth.loggedIn}
              onViewProfile={(mssv) => {
                window.location.hash = `#/profile/${encodeURIComponent(mssv)}`;
              }}
              onEditStudent={(sv) => {
                setEditingStudent(sv);
                setEditModalOpen(true);
              }}
              onUploadFile={(f, mode) => handleImportDataFile(f, undefined, mode)}
            />
          )}

          {/* TAB 4: ACTIVITIES PARTICIPATION */}
          {tab === 'activities' && (
            <ActivitiesBoard
              students={students}
              isAuthed={auth.loggedIn}
              onViewProfile={(mssv) => {
                window.location.hash = `#/profile/${encodeURIComponent(mssv)}`;
              }}
              onAddActivity={handleAddActivity}
              onDeleteActivity={handleDeleteActivity}
            />
          )}

          {/* TAB 5: ACADEMIC PROGRESS BOARD */}
          {tab === 'progress' && (
            <AcademicProgressBoard
              students={students}
              onViewProfile={(mssv) => {
                window.location.hash = `#/profile/${encodeURIComponent(mssv)}`;
              }}
              onGoToSync={() => setTab('bdu_sync')}
              onUploadFile={(f, mode) => handleImportDataFile(f, undefined, mode)}
            />
          )}

          {/* TAB 6: BDU SYNC */}
          {tab === 'bdu_sync' && (
            <BduSyncPanel
              students={students}
              onApplyStudentProgress={handleApplyBduSync}
              onImportExcel={(f, mssv) => handleImportDataFile(f, mssv, 'merge')}
              onNotify={notify}
            />
          )}

          {/* TAB 7: STANDALONE HTML EXPORT */}
          {tab === 'export_html' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-6 space-y-5">
                <div className="space-y-1.5">
                  <h2 className="text-[18px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
                    Hoàn thiện &amp; Xuất Hệ thống dưới dạng File HTML Độc lập
                  </h2>
                  <p className="text-[#506356] dark:text-[#b0c2b5] leading-relaxed">
                    Toàn bộ giao diện Sáng / Tối xanh lá &amp; kem, biểu đồ tổng hợp, thông tin cá nhân - gia đình, tình hình hoạt động, hồ sơ {metrics.total} sinh viên và dữ liệu tiến độ học tập đã đồng bộ từ <span className="font-semibold">sv.bdu.edu.vn</span> sẽ được đóng gói thành một tệp <span className="font-bold text-[#156b45] dark:text-[#34d399]">FFL-Profile-Web.html</span> duy nhất.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3.5 p-4 rounded-xl bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233]">
                  <div>
                    <div className="text-[#506356] dark:text-[#b0c2b5]">Hồ sơ đóng gói</div>
                    <div className="text-[22px] font-bold text-[#172b1f] dark:text-[#f4efe1] mt-0.5 tabular-nums">
                      {metrics.total}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#506356] dark:text-[#b0c2b5]">Đã đồng bộ BDU</div>
                    <div className="text-[22px] font-bold text-[#156b45] dark:text-[#34d399] mt-0.5 tabular-nums">
                      {metrics.syncedCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#506356] dark:text-[#b0c2b5]">Lượt ĐK học phần</div>
                    <div className="text-[22px] font-bold text-[#0369a1] dark:text-[#38bdf8] mt-0.5 tabular-nums">
                      {metrics.totalReg}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      downloadStandaloneHtml(students);
                      notify(`Đã đóng gói ${students.length} hồ sơ thành file FFL-Profile-Web.html.`);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Tải xuống HTML Đầy đủ Dữ liệu Hiện tại
                  </button>

                  <a
                    href="/FFL-Profile-Web.html"
                    download="FFL-Profile-Web.html"
                    className="inline-flex items-center gap-2 px-4 py-2.5 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg"
                  >
                    <FileCode2 className="w-4 h-4 text-[#156b45] dark:text-[#34d399]" />
                    Tải bản HTML Chuẩn có sẵn
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-6 space-y-4">
                <h3 className="text-[16px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
                  Sao lưu &amp; Khôi phục Dữ liệu
                </h3>
                <p className="text-[#506356] dark:text-[#b0c2b5] leading-relaxed">
                  Xuất bảng tính Excel 3 sheet (Danh sách Sinh viên + Cá nhân &amp; Gia đình + Bảng điểm Tiến độ học tập) hoặc khôi phục lại {BASE_STUDENTS.length} hồ sơ K29 ban đầu.
                </p>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      exportStudentsToExcel(students);
                      notify('Đã xuất file Excel FFL-Profile-BDU-DayDu.xlsx.');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] rounded-lg cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#156b45] dark:text-[#34d399]" />
                    Xuất Excel Đầy đủ (.xlsx)
                  </button>

                  {auth.loggedIn && (
                    <button
                      type="button"
                      onClick={() => setConfirmResetOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 hover:bg-red-100 rounded-lg cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Khôi phục {BASE_STUDENTS.length} hồ sơ gốc K29
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Student Modal */}
      {editModalOpen && (
        <StudentEditModal
          student={editingStudent}
          onClose={() => {
            setEditModalOpen(false);
            setEditingStudent(null);
          }}
          onSave={handleSaveStudent}
        />
      )}

      {/* Confirm Delete Modal */}
      {confirmDeleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-[17px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
              Xác nhận xóa hồ sơ sinh viên
            </h3>
            <p className="text-[#506356] dark:text-[#b0c2b5]">
              Bạn có chắc muốn xóa hồ sơ của{' '}
              <span className="font-bold text-[#172b1f] dark:text-[#f4efe1]">
                {confirmDeleteTarget.fullName}
              </span>{' '}
              (MSSV <span className="font-bold">{confirmDeleteTarget.mssv}</span>)? Thao tác này không thể hoàn tác nếu chưa sao lưu file HTML hoặc Excel.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteTarget(null)}
                className="px-4 py-2 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] rounded-lg cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => handleDeleteStudent(confirmDeleteTarget)}
                className="px-4 py-2 font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Xóa hồ sơ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-[17px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
              Khôi phục dữ liệu gốc K29?
            </h3>
            <p className="text-[#506356] dark:text-[#b0c2b5]">
              Thao tác này sẽ đặt lại toàn bộ danh sách về {BASE_STUDENTS.length} hồ sơ gốc ban đầu và xóa các thay đổi cục bộ chưa xuất ra HTML/Excel.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] rounded-lg cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleResetOriginal}
                className="px-4 py-2 font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Xác nhận khôi phục
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#156b45] dark:bg-[#1f4230] text-white border border-[#0f5336] dark:border-[#34d399] text-[15px] font-medium px-4 py-2.5 rounded-xl shadow-lg max-w-sm">
          {toast}
        </div>
      )}
    </div>
  );
}
