import * as XLSX from 'xlsx';
import { AcademicProgress, CourseProgressItem, StudentRecord } from '../types/student';
import {
  canonicalMajor,
  COMMERCE_MAJOR,
  formatBirthOrder,
  normText,
  parseBduSyncPayload,
  recalculateProgress,
  sanitizeStudents,
  score10To4,
  score10ToLetter,
  TEACHING_MAJOR,
  tidyName,
  tidyVnText,
} from './studentHelpers';

export type ImportCategory = 'auto' | 'students' | 'personal_family' | 'progress' | 'activities';

export interface ImportResult {
  nextStudents: StudentRecord[];
  updatedCount: number;
  addedCount: number;
  courseRowsCount: number;
  detectedType: string;
}

export function exportStudentsToExcel(students: StudentRecord[]) {
  const rows = students.map((s) => {
    const curSem = s.academicProgress?.semesters?.[0];
    return {
      MSSV: s.mssv,
      'Họ và tên': s.fullName,
      'Ngày sinh': s.dateOfBirth || '',
      Email: s.email,
      'Số điện thoại': s.phone || '',
      'Ngành / Định hướng': s.major,
      Khóa: s.cohort,
      'Lớp sinh hoạt': s.className || '',
      'Ngoại ngữ 2': s.secondLanguage || '',
      'Trình độ Tiếng Anh': s.englishLevel || '',
      'Kế hoạch Tin học': s.itCertPlan || '',
      'Môn mở trong kỳ': curSem?.totalOpenedCourses ?? '',
      'Môn đã ĐK': curSem?.registeredCoursesCount ?? '',
      'TC đã ĐK': curSem?.registeredCredits ?? '',
      'Môn đã có điểm': curSem?.completedWithGradeCount ?? '',
      'Môn chờ điểm': curSem?.pendingGradeCount ?? '',
      'GPA (Hệ 4)': s.academicProgress?.gpa4 ?? s.gpa ?? '',
      'TC tích lũy': s.academicProgress?.accumulatedCredits ?? '',
      'Trạng thái': s.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt',
    };
  });

  const familyRows = students.map((s) => ({
    MSSV: s.mssv,
    'Họ và tên': s.fullName,
    'Ngày sinh': s.dateOfBirth || '',
    'Địa chỉ hiện tại': s.address || '',
    'Quê quán': s.hometown || '',
    'Di chuyển đi học': s.commuteDistance || '',
    'Người giám hộ': s.guardianName || '',
    'SĐT Giám hộ': s.guardianPhone || '',
    'Nghề nghiệp gia đình': s.familyOccupation || '',
    'Vị trí trong gia đình': s.birthOrder || '',
    'Việc làm thêm': s.partTimeJob || '',
    'Ban Khoa mong muốn': s.desiredClubCommittee || '',
    'Môn thể thao': s.preferredSport || '',
    'Năng khiếu': s.talent || '',
    'Điểm rèn luyện': s.conductScore || '',
    'Ngày CTXH': s.socialWorkDays || '',
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'DanhSachSinhVien');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(familyRows), 'CaNhanVaGiaDinh');

  const courseRows: Array<Record<string, unknown>> = [];
  for (const s of students) {
    for (const c of s.academicProgress?.courses || []) {
      courseRows.push({
        MSSV: s.mssv,
        'Họ và tên': s.fullName,
        'Học kỳ': c.semesterName || c.semesterCode,
        'Mã học phần': c.courseCode,
        'Tên học phần': c.courseName,
        'Số TC': c.credits,
        'Mở trong kỳ': c.isOpenedInSemester ? 'Có' : 'Không',
        'Trạng thái ĐK': c.isRegistered ? 'Đã đăng ký' : 'Chưa đăng ký',
        'Trạng thái điểm':
          c.gradeStatus === 'graded'
            ? 'Đã có điểm'
            : c.gradeStatus === 'pending_grade'
            ? 'Chờ công bố điểm'
            : c.gradeStatus === 'in_progress'
            ? 'Đang học'
            : 'Chưa học',
        'Điểm GK': c.midtermScore ?? '',
        'Điểm Thi': c.finalScore ?? '',
        'Điểm TK (10)': c.totalScore10 ?? '',
        'Điểm TK (4)': c.totalScore4 ?? '',
        'Điểm chữ': c.letterGrade || '',
        'Giảng viên': c.lecturer || '',
        'Kết quả': c.passed === true ? 'Đạt' : c.passed === false ? 'Chưa đạt' : '',
      });
    }
  }
  if (courseRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(courseRows), 'TienDoHocTap');
  }

  XLSX.writeFile(wb, 'FFL-Profile-BDU-DayDu.xlsx');
}

export function downloadTemplateExcel(type: 'students' | 'personal_family' | 'progress') {
  const wb = XLSX.utils.book_new();
  if (type === 'students') {
    const sample = [
      {
        MSSV: '290100001',
        'Họ và tên': 'Nguyễn Minh Anh',
        'Ngày sinh': '15/08/2007',
        Email: '290100001@student.bdu.edu.vn',
        'Số điện thoại': '0912345678',
        'Ngành / Định hướng': TEACHING_MAJOR,
        Khóa: 'K29',
        'Lớp sinh hoạt': '29ENG01',
        'Ngoại ngữ 2': 'Tiếng Trung',
        'Trạng thái': 'Đã duyệt',
      },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sample), 'DanhSachSinhVien');
    XLSX.writeFile(wb, 'Mau-Danh-Sach-Sinh-Vien.xlsx');
    return;
  }

  if (type === 'personal_family') {
    const sample = [
      {
        MSSV: '290100001',
        'Họ và tên': 'Nguyễn Minh Anh',
        'Ngày sinh': '15/08/2007',
        'Địa chỉ hiện tại': 'Phường Phú Lợi, TP. Thủ Dầu Một, Bình Dương',
        'Quê quán': 'Bình Dương',
        'Di chuyển đi học': 'Đi gần (< 5km)',
        'Người giám hộ': 'Nguyễn Văn Bình (Cha)',
        'SĐT Giám hộ': '0987654321',
        'Nghề nghiệp gia đình': 'Kinh doanh tự do',
        'Vị trí trong gia đình': 'Con thứ 2',
        'Việc làm thêm': 'Chưa có',
      },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sample), 'CaNhanVaGiaDinh');
    XLSX.writeFile(wb, 'Mau-Ca-Nhan-Va-Gia-Dinh.xlsx');
    return;
  }

  const sample = [
    {
      MSSV: '290100001',
      'Họ và tên': 'Nguyễn Minh Anh',
      'Học kỳ': 'HK1 (2026-2027)',
      'Mã học phần': 'ENG101',
      'Tên học phần': 'Kỹ năng Nghe - Nói Tiếng Anh 1',
      'Số TC': 3,
      'Mở trong kỳ': 'Có',
      'Trạng thái ĐK': 'Đã đăng ký',
      'Điểm GK': 8.5,
      'Điểm Thi': 8.0,
      'Điểm TK (10)': 8.2,
      'Giảng viên': 'ThS. Trần Thị Lan',
    },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sample), 'TienDoHocTap');
  XLSX.writeFile(wb, 'Mau-Tien-Do-Hoc-Tap-ENG.xlsx');
}

function parseExcelDate(rawVal: unknown): string {
  if (rawVal instanceof Date && !isNaN(rawVal.getTime())) {
    const d = String(rawVal.getDate()).padStart(2, '0');
    const m = String(rawVal.getMonth() + 1).padStart(2, '0');
    return `${d}/${m}/${rawVal.getFullYear()}`;
  }
  return String(rawVal ?? '').trim();
}

export async function importExcelFile(
  file: File,
  currentStudents: StudentRecord[],
  targetMssv?: string,
  options?: { mode?: 'merge' | 'replace'; category?: ImportCategory }
): Promise<ImportResult> {
  const mode = options?.mode || 'merge';
  const fileName = file.name.toLowerCase();

  // Handle JSON files directly (FFL backup array, { students: [...] }, or sv.bdu.edu.vn JSON)
  if (fileName.endsWith('.json') || file.type.includes('json')) {
    const text = await file.text();
    const raw = JSON.parse(text);

    // Case A: Full student list JSON
    const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.students) ? raw.students : null;
    if (arr) {
      const incoming = sanitizeStudents(arr as StudentRecord[]);
      if (mode === 'replace') {
        return {
          nextStudents: incoming,
          updatedCount: incoming.length,
          addedCount: 0,
          courseRowsCount: incoming.reduce((acc, s) => acc + (s.academicProgress?.courses?.length || 0), 0),
          detectedType: 'Tệp JSON danh sách hồ sơ (Thay thế)',
        };
      }
      const byMssv = new Map<string, StudentRecord>(
        currentStudents.map((s) => [s.mssv.trim().toLowerCase(), { ...s }])
      );
      let updatedCount = 0;
      let addedCount = 0;
      for (const s of incoming) {
        const k = s.mssv.trim().toLowerCase();
        const ex = byMssv.get(k);
        if (ex) {
          byMssv.set(k, { ...ex, ...s, id: ex.id, updatedAt: new Date().toISOString() });
          updatedCount++;
        } else {
          byMssv.set(k, s);
          addedCount++;
        }
      }
      return {
        nextStudents: Array.from(byMssv.values()),
        updatedCount,
        addedCount,
        courseRowsCount: 0,
        detectedType: 'Tệp JSON hồ sơ sinh viên',
      };
    }

    // Case A2: Single student exported JSON profile
    if (raw && typeof raw.mssv === 'string' && !raw.svInfo && !raw.registered && !raw.grades) {
      const incomingOne = sanitizeStudents([raw as StudentRecord])[0];
      const byMssv = new Map<string, StudentRecord>(
        currentStudents.map((s) => [s.mssv.trim().toLowerCase(), { ...s }])
      );
      const k = incomingOne.mssv.trim().toLowerCase();
      const ex = byMssv.get(k);
      if (ex) {
        byMssv.set(k, { ...ex, ...incomingOne, id: ex.id, updatedAt: new Date().toISOString() });
      } else {
        byMssv.set(k, incomingOne);
      }
      return {
        nextStudents: Array.from(byMssv.values()),
        updatedCount: ex ? 1 : 0,
        addedCount: ex ? 0 : 1,
        courseRowsCount: incomingOne.academicProgress?.courses?.length || 0,
        detectedType: `Hồ sơ JSON MSSV ${incomingOne.mssv}`,
      };
    }

    // Case B: Single student sv.bdu.edu.vn payload JSON
    if (raw && (raw.svInfo || raw.registered || raw.grades || raw.openedCourses)) {
      const parsed = parseBduSyncPayload(raw);
      const m = (parsed.mssv || targetMssv || '').trim();
      if (m) {
        const key = m.toLowerCase();
        const byMssv = new Map<string, StudentRecord>(
          currentStudents.map((s) => [s.mssv.trim().toLowerCase(), { ...s }])
        );
        const ex = byMssv.get(key);
        let updatedCount = 0;
        let addedCount = 0;
        if (ex) {
          byMssv.set(key, {
            ...ex,
            fullName: parsed.fullName || ex.fullName,
            className: parsed.className || ex.className,
            major: parsed.major || ex.major,
            email: parsed.email || ex.email,
            phone: parsed.phone || ex.phone,
            dateOfBirth: parsed.dateOfBirth || ex.dateOfBirth,
            gpa: parsed.progress.gpa4 ?? ex.gpa,
            academicProgress: parsed.progress,
            updatedAt: new Date().toISOString(),
          });
          updatedCount = 1;
        } else {
          byMssv.set(key, {
            id: `sv-json-${m}-${Date.now()}`,
            mssv: m,
            fullName: parsed.fullName || `Sinh viên ${m}`,
            className: parsed.className || '',
            major: parsed.major || TEACHING_MAJOR,
            cohort: 'K29',
            gpa: parsed.progress.gpa4 ?? null,
            email: parsed.email || `${m}@student.bdu.edu.vn`,
            phone: parsed.phone || '',
            dateOfBirth: parsed.dateOfBirth || '',
            status: 'approved',
            skills: [],
            activities: [],
            certificates: [],
            academicProgress: parsed.progress,
            updatedAt: new Date().toISOString(),
          });
          addedCount = 1;
        }
        return {
          nextStudents: Array.from(byMssv.values()),
          updatedCount,
          addedCount,
          courseRowsCount: parsed.progress.courses.length,
          detectedType: 'JSON sv.bdu.edu.vn',
        };
      }
    }

    throw new Error('JSON không khớp cấu trúc danh sách hoặc dữ liệu sv.bdu.edu.vn');
  }

  // Handle Excel / CSV workbooks
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const byMssv = new Map<string, StudentRecord>(
    mode === 'replace'
      ? []
      : currentStudents.map((s) => [s.mssv.trim().toLowerCase(), { ...s }])
  );

  let updatedCount = 0;
  let addedCount = 0;
  let courseRowsCount = 0;
  const detectedParts = new Set<string>();

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
    if (!rows.length) continue;

    const firstKeys = Object.keys(rows[0]).map(normText);
    const isCourseSheet =
      firstKeys.some(
        (k) =>
          k.includes('ma mon') ||
          k.includes('ma hoc phan') ||
          k.includes('ten hoc phan') ||
          k.includes('ten mon') ||
          k === 'ma mh' ||
          k === 'ma hp'
      ) ||
      normText(sheetName).includes('tiendo') ||
      normText(sheetName).includes('bang diem');

    if (isCourseSheet) {
      detectedParts.add('Tiến độ học phần');
      const groupedByStudent = new Map<string, { fullName?: string; items: CourseProgressItem[] }>();
      for (const row of rows) {
        let rowMssv = targetMssv || '';
        let rowFullName = '';
        let courseCode = '';
        let courseName = '';
        let credits = 0;
        let semesterCode = '20261';
        let semesterName = 'HK1 (2026-2027)';
        let isOpenedInSemester = true;
        let isRegistered = true;
        let midtermScore: number | null = null;
        let finalScore: number | null = null;
        let totalScore10: number | null = null;
        let totalScore4: number | null = null;
        let letterGrade = '';
        let lecturer = '';
        let classGroup = '';
        let statusRaw = '';

        for (const [k, rawVal] of Object.entries(row)) {
          const nk = normText(k);
          const v = String(rawVal ?? '').trim();
          if (!v) continue;

          if (nk === 'mssv' || nk.includes('ma sv') || nk.includes('ma so sinh vien')) {
            rowMssv = v.replace(/\.0$/, '');
          } else if (nk.includes('ho va ten') || nk === 'ho ten') {
            rowFullName = tidyName(v);
          } else if (nk.includes('ma mon') || nk.includes('ma hoc phan') || nk === 'ma hp' || nk === 'ma mh') {
            courseCode = v.toUpperCase();
          } else if (nk.includes('ten mon') || nk.includes('ten hoc phan') || nk === 'ten hp' || nk === 'ten mh') {
            courseName = tidyVnText(v, true);
          } else if (nk.includes('tin chi') || nk === 'tc' || nk === 'so tc' || nk === 'stc') {
            const n = parseFloat(v.replace(',', '.'));
            if (!isNaN(n)) credits = n;
          } else if (nk.includes('hoc ky') || nk === 'hk') {
            semesterName = v;
            semesterCode = v.replace(/[^0-9]/g, '') || normText(v);
          } else if (nk.includes('mo trong ky')) {
            isOpenedInSemester = !normText(v).includes('khong');
          } else if (nk.includes('trang thai dk') || nk.includes('dang ky')) {
            isRegistered = !normText(v).includes('chua') && !normText(v).includes('huy');
          } else if (nk.includes('trang thai diem')) {
            statusRaw = normText(v);
          } else if (nk.includes('giua ky') || nk === 'gk' || nk === 'diem gk') {
            const n = parseFloat(v.replace(',', '.'));
            if (!isNaN(n)) midtermScore = n;
          } else if (nk.includes('diem thi') || nk === 'thi' || nk.includes('cuoi ky')) {
            const n = parseFloat(v.replace(',', '.'));
            if (!isNaN(n)) finalScore = n;
          } else if (nk.includes('diem tk 10') || nk.includes('he 10') || nk === 'diem tk' || nk === 'tk') {
            const n = parseFloat(v.replace(',', '.'));
            if (!isNaN(n)) totalScore10 = n;
          } else if (nk.includes('diem tk 4') || nk.includes('he 4')) {
            const n = parseFloat(v.replace(',', '.'));
            if (!isNaN(n)) totalScore4 = n;
          } else if (nk.includes('diem chu')) {
            letterGrade = v.toUpperCase();
          } else if (nk.includes('giang vien')) {
            lecturer = tidyName(v);
          } else if (nk.includes('nhom')) {
            classGroup = v;
          }
        }

        if (!rowMssv || (!courseCode && !courseName)) continue;
        const mCode = courseCode || normText(courseName).slice(0, 8).toUpperCase();
        const hasScore = totalScore10 !== null;
        const gradeStatus: CourseProgressItem['gradeStatus'] = hasScore
          ? 'graded'
          : statusRaw.includes('cho')
          ? 'pending_grade'
          : isRegistered
          ? 'in_progress'
          : 'not_taken';

        const item: CourseProgressItem = {
          id: `${semesterCode}::${mCode}`,
          courseCode: mCode,
          courseName: courseName || mCode,
          credits: credits || 3,
          semesterCode,
          semesterName,
          isOpenedInSemester,
          isRegistered,
          registrationStatus: isRegistered ? 'registered' : 'open_not_registered',
          gradeStatus,
          midtermScore,
          finalScore,
          totalScore10,
          totalScore4: totalScore4 ?? (hasScore ? score10To4(totalScore10!) : null),
          letterGrade: letterGrade || (hasScore ? score10ToLetter(totalScore10!) : ''),
          passed: hasScore ? totalScore10! >= 4.0 : null,
          lecturer,
          classGroup,
          updatedAt: new Date().toISOString(),
        };

        const key = rowMssv.toLowerCase();
        const group = groupedByStudent.get(key) || { fullName: rowFullName, items: [] };
        if (rowFullName && !group.fullName) group.fullName = rowFullName;
        group.items.push(item);
        groupedByStudent.set(key, group);
        courseRowsCount++;
      }

      for (const [mssvKey, group] of groupedByStudent.entries()) {
        let sv = byMssv.get(mssvKey);
        const isNew = !sv;
        if (!sv) {
          sv = {
            id: `sv-xl-${mssvKey}-${Date.now()}`,
            mssv: mssvKey,
            fullName: group.fullName || `Sinh viên ${mssvKey}`,
            major: TEACHING_MAJOR,
            cohort: 'K29',
            gpa: null,
            email: `${mssvKey}@student.bdu.edu.vn`,
            phone: '',
            status: 'approved',
            skills: [],
            activities: [],
            certificates: [],
          };
        }
        const existingCourses = new Map((sv.academicProgress?.courses || []).map((c) => [c.id, c]));
        for (const it of group.items) existingCourses.set(it.id, it);
        const latestSem = group.items[0];
        const nextProgress: AcademicProgress = recalculateProgress({
          source: 'excel_bdu',
          lastSyncedAt: new Date().toISOString(),
          currentSemesterCode: sv.academicProgress?.currentSemesterCode || latestSem.semesterCode,
          currentSemesterName: sv.academicProgress?.currentSemesterName || latestSem.semesterName,
          curriculumTotalCredits: sv.academicProgress?.curriculumTotalCredits || 128,
          accumulatedCredits: sv.academicProgress?.accumulatedCredits || 0,
          semesters: sv.academicProgress?.semesters || [],
          courses: Array.from(existingCourses.values()),
        });
        byMssv.set(mssvKey, {
          ...sv,
          gpa: nextProgress.gpa4 ?? sv.gpa,
          academicProgress: nextProgress,
          updatedAt: new Date().toISOString(),
        });
        if (isNew) addedCount++;
        else updatedCount++;
      }
      continue;
    }

    // Student / Personal & Family / Activities / Summary Progress sheet
    if (
      firstKeys.some(
        (k) =>
          k.includes('giam ho') ||
          k.includes('nghe nghiep') ||
          k.includes('dia chi') ||
          k.includes('di chuyen')
      )
    ) {
      detectedParts.add('Cá nhân & Gia đình');
    } else {
      detectedParts.add('Danh sách Sinh viên');
    }

    for (const row of rows) {
      const map: Partial<StudentRecord> = {};
      let sumOpened: number | null = null;
      let sumReg: number | null = null;
      let sumGraded: number | null = null;
      let sumPending: number | null = null;
      let sumGpa4: number | null = null;
      let sumAccCr: number | null = null;

      for (const [k, rawVal] of Object.entries(row)) {
        const nk = normText(k);
        const str = parseExcelDate(rawVal);
        if (!str) continue;

        if (nk === 'mssv' || nk.includes('ma sv') || nk.includes('ma so sinh vien')) {
          map.mssv = str.replace(/\.0$/, '');
        } else if (nk.includes('ho va ten') || nk === 'ho ten') {
          map.fullName = tidyName(str);
        } else if (nk.includes('ngay sinh')) {
          map.dateOfBirth = str;
        } else if (nk === 'email') {
          map.email = str;
        } else if (nk.includes('giam ho') && (nk.includes('sdt') || nk.includes('dien thoai') || nk.includes('so dt'))) {
          map.guardianPhone = str;
        } else if (nk.includes('giam ho')) {
          map.guardianName = tidyName(str);
        } else if (nk === 'sdt' || nk.includes('so dien thoai') || nk.includes('dien thoai')) {
          map.phone = str;
        } else if (nk.includes('nganh') || nk.includes('dinh huong')) {
          map.major = canonicalMajor(str);
        } else if (nk === 'khoa') {
          map.cohort = str;
        } else if (nk.includes('lop')) {
          map.className = str;
        } else if (nk.includes('dia chi') || nk.includes('khu vuc')) {
          map.address = tidyVnText(str, true);
        } else if (nk.includes('que quan')) {
          map.hometown = tidyVnText(str, true);
        } else if (nk.includes('nghe nghiep')) {
          map.familyOccupation = tidyVnText(str, true);
        } else if (nk.includes('vi tri') || nk.includes('thu tu con')) {
          map.birthOrder = formatBirthOrder(str);
        } else if (nk.includes('di chuyen') || nk.includes('khoang cach')) {
          map.commuteDistance = tidyVnText(str, true);
        } else if (nk.includes('lam them') || nk.includes('viec lam')) {
          map.partTimeJob = tidyVnText(str, true);
        } else if (nk.includes('ngoai ngu 2') || nk === 'nn2') {
          map.secondLanguage = tidyVnText(str, true);
        } else if (nk.includes('trinh do tieng anh')) {
          map.englishLevel = tidyVnText(str, true);
        } else if (nk.includes('tin hoc')) {
          map.itCertPlan = tidyVnText(str, true);
        } else if (nk.includes('ban khoa') || nk.includes('ban hoat dong') || nk.includes('clb')) {
          map.desiredClubCommittee = tidyVnText(str, true);
        } else if (nk.includes('the thao')) {
          map.preferredSport = tidyVnText(str, true);
        } else if (nk.includes('nang khieu')) {
          map.talent = tidyVnText(str, true);
        } else if (nk.includes('ren luyen') || nk === 'drl') {
          map.conductScore = str;
        } else if (nk.includes('ctxh') || nk.includes('cong tac xa hoi')) {
          map.socialWorkDays = str;
        } else if (nk.includes('chuc vu')) {
          map.studentPosition = tidyVnText(str, true);
        } else if (nk.includes('trang thai')) {
          map.status = normText(str).includes('cho') ? 'pending' : 'approved';
        } else if (nk.includes('mon mo')) {
          const n = parseInt(str, 10);
          if (!isNaN(n)) sumOpened = n;
        } else if (nk.includes('mon da dk') || nk === 'da dk') {
          const n = parseInt(str, 10);
          if (!isNaN(n)) sumReg = n;
        } else if (nk.includes('da co diem')) {
          const n = parseInt(str, 10);
          if (!isNaN(n)) sumGraded = n;
        } else if (nk.includes('cho diem')) {
          const n = parseInt(str, 10);
          if (!isNaN(n)) sumPending = n;
        } else if (nk.includes('gpa')) {
          const n = parseFloat(str.replace(',', '.'));
          if (!isNaN(n)) {
            sumGpa4 = n;
            map.gpa = n;
          }
        } else if (nk.includes('tc tich luy')) {
          const n = parseInt(str, 10);
          if (!isNaN(n)) sumAccCr = n;
        }
      }

      if (!map.mssv) continue;
      const key = map.mssv.toLowerCase();
      const existing = byMssv.get(key);

      const hasSummaryProg =
        sumOpened !== null || sumReg !== null || sumGraded !== null || sumPending !== null || sumGpa4 !== null;

      let nextProgress = existing?.academicProgress;
      if (hasSummaryProg && (!existing?.academicProgress || existing.academicProgress.courses.length === 0)) {
        const semCode = '20261';
        const semName = 'HK1 (2026-2027)';
        nextProgress = {
          source: 'excel_bdu',
          lastSyncedAt: new Date().toISOString(),
          currentSemesterCode: semCode,
          currentSemesterName: semName,
          curriculumTotalCredits: 128,
          accumulatedCredits: sumAccCr ?? existing?.academicProgress?.accumulatedCredits ?? 0,
          gpa4: sumGpa4 ?? existing?.gpa ?? null,
          gpa10: null,
          semesters: [
            {
              semesterCode: semCode,
              semesterName: semName,
              totalOpenedCourses: sumOpened ?? 0,
              registeredCoursesCount: sumReg ?? 0,
              registeredCredits: (sumReg ?? 0) * 3,
              completedWithGradeCount: sumGraded ?? 0,
              pendingGradeCount: sumPending ?? 0,
              passedCredits: (sumGraded ?? 0) * 3,
              semesterGpa10: null,
              semesterGpa4: sumGpa4,
            },
          ],
          courses: existing?.academicProgress?.courses || [],
        };
      }

      if (existing) {
        byMssv.set(key, {
          ...existing,
          ...map,
          major: map.major || existing.major || TEACHING_MAJOR,
          academicProgress: nextProgress,
          updatedAt: new Date().toISOString(),
        });
        updatedCount++;
      } else if (map.fullName) {
        byMssv.set(key, {
          id: `sv-xl-${map.mssv}-${Date.now()}`,
          mssv: map.mssv,
          fullName: map.fullName,
          major: map.major || COMMERCE_MAJOR,
          cohort: map.cohort || 'K29',
          gpa: map.gpa ?? null,
          email: map.email || `${map.mssv}@student.bdu.edu.vn`,
          phone: map.phone || '',
          status: map.status || 'approved',
          skills: [],
          activities: [],
          certificates: [],
          academicProgress: nextProgress,
          ...map,
          updatedAt: new Date().toISOString(),
        });
        addedCount++;
      }
    }
  }

  return {
    nextStudents: Array.from(byMssv.values()),
    updatedCount,
    addedCount,
    courseRowsCount,
    detectedType: Array.from(detectedParts).join(' & ') || 'Excel BDU',
  };
}
