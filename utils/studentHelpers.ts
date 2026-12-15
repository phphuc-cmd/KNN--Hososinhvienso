import { AcademicProgress, CourseProgressItem, SemesterSummary, StudentRecord } from '../types/student';

export const TEACHING_MAJOR = 'Ngôn ngữ Anh (Tiếng Anh giảng dạy)';
export const COMMERCE_MAJOR = 'Ngôn ngữ Anh (Thương mại - Văn Phòng)';

export function normText(h: unknown): string {
  return String(h || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSurveyJunk(v: unknown): boolean {
  const k = normText(v);
  if (!k) return true;
  if (
    [
      'co',
      'co a',
      'da co',
      'da co a',
      'khong',
      'kh co',
      'hong co',
      'da k',
      'da hong',
      'da khong',
      'chua',
      'chua co',
      'khong co',
      'chua biet',
      'khong biet',
      'chua ro',
      'khong ro',
      'chua nghi ra',
      'chua nghi toi',
      'chua nhan ra',
      'chua thay',
      'oke',
      'ok',
      'okeo',
      'tot',
      'binh thuong',
      'cung co',
      'kha',
      'tam',
      'on',
      'on.',
      '50/50',
      'c',
      'khac',
      'moi thu 1 it',
      'hien tai thi chua',
      'hien tai em thay kha on',
      'minh k co y kien',
      'khong can',
      'vo dung',
      'em cung khong biet',
      'chua tham gia chua biet',
    ].includes(k)
  ) {
    return true;
  }
  return k.length <= 2;
}

export function tidyVnText(raw: unknown, capFirst = true): string {
  let s = String(raw || '')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return '';
  s = s
    .replace(/\s+([,.;:!?)])/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/([,;:])(?=[^\s/])/g, '$1 ')
    .replace(/\b(TP|TX|TT|P|Q|H|KP|Kp)\.(?=[A-Za-zÀ-ỹ0-9])/g, '$1. ')
    .replace(/^so\s+nh[aà]\b/i, 'Số nhà')
    .replace(/\b[đd]kien\b/gi, (m, o) => (o === 0 ? 'Tạo điều kiện' : 'tạo điều kiện'))
    .replace(/\bdurong\b/gi, 'đường')
    .replace(/\bh[uù]yng\b/gi, 'Huỳnh')
    .replace(/\s+/g, ' ')
    .trim();
  if (capFirst && s) s = s.charAt(0).toUpperCase() + s.slice(1);
  return s;
}

export function tidyName(raw: unknown): string {
  const s = tidyVnText(raw, true);
  if (!s) return '';
  const hasU = /[A-ZÀ-Ỹ]/.test(s);
  const hasL = /[a-zà-ỹ]/.test(s);
  if (!hasU || !hasL) {
    return s
      .toLowerCase()
      .split(' ')
      .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
      .join(' ');
  }
  return s;
}

export function formatBirthOrder(raw: unknown): string {
  const s = tidyVnText(raw, true);
  if (!s) return '';
  const k = normText(s);
  if (['1', 'con 1', 'mot', 'nhat', 'thu nhat', 'dau tien', 'con dau tien', 'con dau', 'con ca'].includes(k)) {
    return 'Con 1 (Con cả)';
  }
  if (k === 'con truong') return 'Con 1 (Con trưởng)';
  if (['2', 'hai', 'thu 2', 'con thu 2', 'con thu 2 trong gia dinh'].includes(k)) return 'Con thứ 2';
  if (['3', 'con ba', 'thu 3', 'con thu 3'].includes(k)) return 'Con thứ 3';
  if (['4', 'thu 4', 'con thu 4'].includes(k)) return 'Con thứ 4';
  if (/^\d+$/.test(k)) return `Con thứ ${k}`;
  if (k === 'ut' || k === 'con ut') return 'Con út';
  if (k.startsWith('ut')) return 'Con út';
  if (k.includes('nuoi')) return 'Con nuôi trong gia đình';
  return s;
}

export function canonicalMajor(v: unknown): string {
  const k = normText(v);
  if (k.includes('thuong mai') || k.includes('van phong') || k.includes('commerce')) return COMMERCE_MAJOR;
  return TEACHING_MAJOR;
}

export function getInitials(name: string): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'SV';
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function hasValidImage(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('data:image/') || url.startsWith('https://') || url.startsWith('http://');
}

export function computeSemesterSummary(
  courses: CourseProgressItem[],
  semesterCode: string,
  semesterName: string
): SemesterSummary {
  const list = courses.filter((c) => c.semesterCode === semesterCode);
  const opened = list.filter((c) => c.isOpenedInSemester);
  const registered = list.filter((c) => c.isRegistered);
  const graded = registered.filter((c) => c.gradeStatus === 'graded' && c.totalScore10 !== null && c.totalScore10 !== undefined);
  const pending = registered.filter((c) => c.gradeStatus !== 'graded');

  let sumWeighted10 = 0;
  let sumWeighted4 = 0;
  let gradedCredits = 0;
  let passedCredits = 0;

  for (const c of graded) {
    const cr = Number(c.credits) || 0;
    if (cr > 0 && typeof c.totalScore10 === 'number') {
      sumWeighted10 += c.totalScore10 * cr;
      const s4 = typeof c.totalScore4 === 'number' ? c.totalScore4 : score10To4(c.totalScore10);
      sumWeighted4 += s4 * cr;
      gradedCredits += cr;
      if (c.passed !== false && c.totalScore10 >= 4.0) {
        passedCredits += cr;
      }
    }
  }

  return {
    semesterCode,
    semesterName,
    totalOpenedCourses: opened.length || list.length,
    registeredCoursesCount: registered.length,
    registeredCredits: registered.reduce((acc, c) => acc + (Number(c.credits) || 0), 0),
    completedWithGradeCount: graded.length,
    pendingGradeCount: pending.length,
    passedCredits,
    semesterGpa10: gradedCredits > 0 ? Number((sumWeighted10 / gradedCredits).toFixed(2)) : null,
    semesterGpa4: gradedCredits > 0 ? Number((sumWeighted4 / gradedCredits).toFixed(2)) : null,
  };
}

export function score10To4(s10: number): number {
  if (s10 >= 8.5) return 4.0;
  if (s10 >= 8.0) return 3.5;
  if (s10 >= 7.0) return 3.0;
  if (s10 >= 6.5) return 2.5;
  if (s10 >= 5.5) return 2.0;
  if (s10 >= 5.0) return 1.5;
  if (s10 >= 4.0) return 1.0;
  return 0.0;
}

export function score10ToLetter(s10: number): string {
  if (s10 >= 8.5) return 'A';
  if (s10 >= 8.0) return 'B+';
  if (s10 >= 7.0) return 'B';
  if (s10 >= 6.5) return 'C+';
  if (s10 >= 5.5) return 'C';
  if (s10 >= 5.0) return 'D+';
  if (s10 >= 4.0) return 'D';
  return 'F';
}

export function recalculateProgress(progress: AcademicProgress): AcademicProgress {
  const semMap = new Map<string, string>();
  for (const s of progress.semesters) semMap.set(s.semesterCode, s.semesterName);
  for (const c of progress.courses) {
    if (!semMap.has(c.semesterCode)) semMap.set(c.semesterCode, c.semesterName || c.semesterCode);
  }

  const semesters: SemesterSummary[] = Array.from(semMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([code, name]) => computeSemesterSummary(progress.courses, code, name));

  const allGraded = progress.courses.filter(
    (c) => c.isRegistered && c.gradeStatus === 'graded' && typeof c.totalScore10 === 'number'
  );
  let totalWeight10 = 0;
  let totalWeight4 = 0;
  let totalGradedCr = 0;
  let accumulatedCredits = 0;

  for (const c of allGraded) {
    const cr = Number(c.credits) || 0;
    const s10 = c.totalScore10 as number;
    const s4 = typeof c.totalScore4 === 'number' ? c.totalScore4 : score10To4(s10);
    if (cr > 0) {
      totalWeight10 += s10 * cr;
      totalWeight4 += s4 * cr;
      totalGradedCr += cr;
      if (c.passed !== false && s10 >= 4.0) accumulatedCredits += cr;
    }
  }

  const gpa4 = totalGradedCr > 0 ? Number((totalWeight4 / totalGradedCr).toFixed(2)) : progress.gpa4 ?? null;
  const gpa10 = totalGradedCr > 0 ? Number((totalWeight10 / totalGradedCr).toFixed(2)) : progress.gpa10 ?? null;

  return {
    ...progress,
    semesters,
    accumulatedCredits: accumulatedCredits || progress.accumulatedCredits || 0,
    gpa4,
    gpa10,
  };
}

export function sanitizeStudents(rawList: StudentRecord[]): StudentRecord[] {
  const seen = new Map<string, StudentRecord>();
  for (const item of rawList) {
    const mssv = String(item.mssv || '').trim();
    if (!mssv) continue;
    const key = mssv.toLowerCase();

    const cleanedSkills = (item.skills || []).filter((sk) => !isSurveyJunk(sk.name));
    const cleanedTalent = !isSurveyJunk(item.talent) ? tidyVnText(item.talent, true) : '';
    const cleanedComm = !isSurveyJunk(item.desiredClubCommittee) ? tidyVnText(item.desiredClubCommittee, true) : '';

    const prev = seen.get(key);
    const normalized: StudentRecord = {
      ...item,
      mssv,
      fullName: tidyName(item.fullName),
      major: canonicalMajor(item.major),
      cohort: !item.cohort || item.cohort === 'K26' ? 'K29' : item.cohort,
      email: String(item.email || `${mssv}@student.bdu.edu.vn`).trim(),
      phone: String(item.phone || '').trim(),
      address: tidyVnText(item.address, true),
      hometown: tidyVnText(item.hometown, true),
      bio: tidyVnText(item.bio, true),
      careerGoal: tidyVnText(item.careerGoal, true),
      desiredClubCommittee: cleanedComm,
      talent: cleanedTalent,
      skills: cleanedSkills,
      activities: item.activities || [],
      certificates: item.certificates || [],
      avatarUrl: hasValidImage(item.avatarUrl) ? item.avatarUrl : prev?.avatarUrl || '',
      coverUrl: hasValidImage(item.coverUrl) ? item.coverUrl : '',
      academicProgress: item.academicProgress || prev?.academicProgress,
    };

    if (!prev || hasValidImage(normalized.avatarUrl)) {
      seen.set(key, normalized);
    }
  }
  return Array.from(seen.values());
}

/**
 * Normalizes raw JSON returned by sv.bdu.edu.vn (either via /api/bdu/sync or Bookmarklet)
 * into our AcademicProgress structure.
 */
export function parseBduSyncPayload(payload: any): {
  mssv?: string;
  fullName?: string;
  className?: string;
  major?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  progress: AcademicProgress;
} {
  const sv = payload?.svInfo || {};
  const mssv = String(sv.ma_sv || payload?.userName || '').trim();
  const fullName = sv.ten_day_du ? tidyName(sv.ten_day_du) : undefined;
  const className = sv.lop ? String(sv.lop).trim() : undefined;
  const major = sv.nganh ? canonicalMajor(sv.nganh) : undefined;
  const email = sv.email ? String(sv.email).trim() : undefined;
  const phone = sv.dien_thoai ? String(sv.dien_thoai).trim() : undefined;
  const dateOfBirth = sv.ngay_sinh ? String(sv.ngay_sinh).trim() : undefined;

  const coursesMap = new Map<string, CourseProgressItem>();
  const semNames = new Map<string, string>();

  // 1. Semesters from registration & grades
  const semItems = [
    ...(payload?.semesters?.ds_hoc_ky || []),
    ...(payload?.grades?.ds_diem_hocky || []),
  ];
  for (const s of semItems) {
    const code = String(s.hoc_ky || '').trim();
    const name = String(s.ten_hoc_ky || code).trim();
    if (code) semNames.set(code, name);
  }

  const activeSemCode = String(
    payload?.activeSemester ||
      payload?.semesters?.ds_hoc_ky?.[0]?.hoc_ky ||
      payload?.grades?.ds_diem_hocky?.[0]?.hoc_ky ||
      '20261'
  );
  const activeSemName = semNames.get(activeSemCode) || `Học kỳ ${activeSemCode}`;

  // 2. Opened courses in active semester (w-locdsnhomto), filtered by major/course prefix (default: ENG)
  const prefix = String(payload?.coursePrefix ?? 'ENG').trim().toUpperCase();
  const openedList = payload?.openedCourses?.ds_nhom_to || [];
  const openedSubjectCodes = new Set<string>();
  for (const item of openedList) {
    const mCode = String(item.ma_mon || '').trim();
    if (!mCode || openedSubjectCodes.has(mCode)) continue;
    if (prefix && prefix !== 'ALL') {
      const upperCode = mCode.toUpperCase();
      const maNganh = String(item.ma_nganh || item.nganh || '').toUpperCase();
      const matchPrefix = upperCode.startsWith(prefix) || maNganh.includes(prefix);
      if (!matchPrefix) continue;
    }
    openedSubjectCodes.add(mCode);
    const key = `${activeSemCode}::${mCode}`;
    coursesMap.set(key, {
      id: key,
      courseCode: mCode,
      courseName: String(item.ten_mon || mCode).trim(),
      credits: Number(item.so_tc || item.stc || 0),
      semesterCode: activeSemCode,
      semesterName: activeSemName,
      isOpenedInSemester: true,
      isRegistered: false,
      registrationStatus: 'open_not_registered',
      gradeStatus: 'not_taken',
      lecturer: String(item.gv || item.giang_vien || '').trim(),
      scheduleText: String(item.tkb || '').trim(),
      classGroup: String(item.nhom_to || item.nhom || '').trim(),
    });
  }

  // 3. Registered courses in active semester (w-locdskqdkmhsinhvien)
  const regList = payload?.registered?.ds_kqdkmh || [];
  for (const item of regList) {
    const nhom = item.nhom_to || item;
    const mCode = String(nhom.ma_mon || item.ma_mon || '').trim();
    if (!mCode) continue;
    const key = `${activeSemCode}::${mCode}`;
    const existing = coursesMap.get(key);
    coursesMap.set(key, {
      id: key,
      courseCode: mCode,
      courseName: String(nhom.ten_mon || item.ten_mon || existing?.courseName || mCode).trim(),
      credits: Number(nhom.so_tc || item.so_tc || existing?.credits || 0),
      semesterCode: activeSemCode,
      semesterName: activeSemName,
      isOpenedInSemester: true,
      isRegistered: true,
      registrationStatus: 'registered',
      gradeStatus: existing?.gradeStatus === 'graded' ? 'graded' : 'in_progress',
      lecturer: String(nhom.gv || existing?.lecturer || '').trim(),
      scheduleText: String(nhom.tkb || existing?.scheduleText || '').trim(),
      classGroup: String(nhom.nhom_to || item.nhom_to_str || existing?.classGroup || '').trim(),
      midtermScore: existing?.midtermScore ?? null,
      finalScore: existing?.finalScore ?? null,
      totalScore10: existing?.totalScore10 ?? null,
      totalScore4: existing?.totalScore4 ?? null,
      letterGrade: existing?.letterGrade || '',
      passed: existing?.passed ?? null,
    });
  }

  // 4. Grades across semesters (w-locdsdiemsinhvien)
  const gradeSemesters = payload?.grades?.ds_diem_hocky || [];
  let latestGpa4: number | null = null;
  let latestGpa10: number | null = null;
  let totalAccCredits = 0;

  for (const gs of gradeSemesters) {
    const sCode = String(gs.hoc_ky || activeSemCode).trim();
    const sName = String(gs.ten_hoc_ky || semNames.get(sCode) || sCode).trim();
    semNames.set(sCode, sName);

    if (latestGpa4 === null && gs.dtb_tich_luy_he_4) {
      const parsed4 = parseFloat(String(gs.dtb_tich_luy_he_4).replace(',', '.'));
      if (!isNaN(parsed4)) latestGpa4 = parsed4;
    }
    if (latestGpa10 === null && gs.dtb_tich_luy_he_10) {
      const parsed10 = parseFloat(String(gs.dtb_tich_luy_he_10).replace(',', '.'));
      if (!isNaN(parsed10)) latestGpa10 = parsed10;
    }
    if (gs.so_tin_chi_dat_tich_luy) {
      const cr = parseInt(String(gs.so_tin_chi_dat_tich_luy), 10);
      if (!isNaN(cr) && cr > totalAccCredits) totalAccCredits = cr;
    }

    for (const dm of gs.ds_diem_mon_hoc || []) {
      const mCode = String(dm.ma_mon || '').trim();
      if (!mCode) continue;
      const key = `${sCode}::${mCode}`;
      const existing = coursesMap.get(key);
      const rawTk = dm.diem_tk ?? dm.diem_tk_so ?? dm.diem_hp;
      const parsed10 =
        rawTk !== undefined && rawTk !== null && String(rawTk).trim() !== ''
          ? parseFloat(String(rawTk).replace(',', '.'))
          : NaN;
      const hasScore = !isNaN(parsed10);
      const rawS4 = dm.diem_tk_4 ?? dm.diem_tk_he_4;
      const parsed4 =
        rawS4 !== undefined && rawS4 !== null && String(rawS4).trim() !== ''
          ? parseFloat(String(rawS4).replace(',', '.'))
          : hasScore
          ? score10To4(parsed10)
          : NaN;

      const gk = dm.diem_giua_ky ? parseFloat(String(dm.diem_giua_ky).replace(',', '.')) : NaN;
      const thi = dm.diem_thi ? parseFloat(String(dm.diem_thi).replace(',', '.')) : NaN;
      const letter = String(dm.diem_tk_chu || (hasScore ? score10ToLetter(parsed10) : '')).trim();
      const passed = dm.ket_qua === 1 || dm.dat === true || (hasScore ? parsed10 >= 4.0 : null);

      coursesMap.set(key, {
        id: key,
        courseCode: mCode,
        courseName: String(dm.ten_mon || existing?.courseName || mCode).trim(),
        credits: Number(dm.so_tin_chi || dm.so_tc || existing?.credits || 0),
        semesterCode: sCode,
        semesterName: sName,
        isOpenedInSemester: existing?.isOpenedInSemester ?? true,
        isRegistered: true,
        registrationStatus: 'registered',
        gradeStatus: hasScore ? 'graded' : 'pending_grade',
        midtermScore: !isNaN(gk) ? gk : null,
        finalScore: !isNaN(thi) ? thi : null,
        totalScore10: hasScore ? parsed10 : null,
        totalScore4: !isNaN(parsed4) ? parsed4 : null,
        letterGrade: letter,
        passed,
        lecturer: existing?.lecturer || '',
        scheduleText: existing?.scheduleText || '',
        classGroup: String(dm.nhom_to || existing?.classGroup || '').trim(),
      });
    }
  }

  // 5. Curriculum total credits (w-locdsctdtsinhvien)
  let curriculumTotalCredits = 128;
  const ctdtGroups = payload?.curriculum?.ds_nganh_ctdt?.[0]?.ds_CTDT_hocky || payload?.curriculum?.ds_CTDT_hocky || [];
  let sumCtdt = 0;
  for (const grp of ctdtGroups) {
    for (const mh of grp.ds_mon_hoc || []) {
      sumCtdt += Number(mh.so_tin_chi || mh.so_tc || 0);
    }
  }
  if (sumCtdt > 60) curriculumTotalCredits = sumCtdt;

  const baseProgress: AcademicProgress = {
    source: 'sv.bdu.edu.vn',
    lastSyncedAt: new Date().toISOString(),
    currentSemesterCode: activeSemCode,
    currentSemesterName: activeSemName,
    curriculumTotalCredits,
    accumulatedCredits: totalAccCredits,
    gpa4: latestGpa4,
    gpa10: latestGpa10,
    semesters: Array.from(semNames.entries()).map(([semesterCode, semesterName]) => ({
      semesterCode,
      semesterName,
      totalOpenedCourses: 0,
      registeredCoursesCount: 0,
      registeredCredits: 0,
      completedWithGradeCount: 0,
      pendingGradeCount: 0,
      passedCredits: 0,
    })),
    courses: Array.from(coursesMap.values()),
  };

  return {
    mssv,
    fullName,
    className,
    major,
    email,
    phone,
    dateOfBirth,
    progress: recalculateProgress(baseProgress),
  };
}
