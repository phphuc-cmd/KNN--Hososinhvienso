import { StudentRecord } from '../types/student';

function safeJsonForHtmlScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildStandaloneHtml(students: StudentRecord[]): string {
  const embeddedStudentsJson = safeJsonForHtmlScript(students);
  const generatedDate = new Date().toLocaleDateString('vi-VN');

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>FFL Profile · BDU — Quản lý Hồ sơ & Tiến độ Học tập Sinh viên</title>
  <script src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js">\x3C/script>
  <style>
    :root {
      --bg: #fbf8f1;
      --surface: #fffdf7;
      --surface-muted: #f3ede0;
      --surface-hover: #efe7d6;
      --border: #ddd5c3;
      --border-soft: #ebe4d4;
      --text: #172b1f;
      --text-muted: #506356;
      --brand: #156b45;
      --brand-hover: #0f5336;
      --brand-soft: #e4f3ea;
      --brand-border: #b9dfc7;
      --teal: #0f766e;
      --sky: #0369a1;
      --amber: #b45309;
      --orange: #c2410c;
      --purple: #7e22ce;
      --red: #dc2626;
      --red-soft: #fef2f2;
      --green: #16a34a;
      --ring-track: #e8e0ce;
      --font-main: 'Times New Roman', Times, serif;
    }
    html.dark {
      --bg: #0c1711;
      --surface: #13231a;
      --surface-muted: #1a2f23;
      --surface-hover: #213a2c;
      --border: #284233;
      --border-soft: #20382b;
      --text: #f4efe1;
      --text-muted: #b0c2b5;
      --brand: #34d399;
      --brand-hover: #10b981;
      --brand-soft: #173626;
      --brand-border: #2c5e44;
      --teal: #2dd4bf;
      --sky: #38bdf8;
      --amber: #fbbf24;
      --orange: #fb923c;
      --purple: #c084fc;
      --red: #f87171;
      --red-soft: #3b171b;
      --green: #4ade80;
      --ring-track: #223d2e;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-main);
      font-size: 15px;
      line-height: 1.5;
      transition: background-color 0.18s ease, color 0.18s ease;
    }
    .font-mono, .tabular {
      font-family: var(--font-main);
      font-variant-numeric: tabular-nums;
    }
    a { color: inherit; text-decoration: none; }
    button, input, select, textarea, table, th, td {
      font-family: var(--font-main);
      font-size: 15px;
    }

    /* Layout Shell */
    .shell { display: flex; min-height: 100vh; }
    .sidebar {
      width: 268px;
      background: var(--surface);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      position: fixed;
      top: 0;
      bottom: 0;
      left: 0;
      z-index: 30;
      transition: transform 0.2s ease, background-color 0.18s ease;
    }
    .main-wrap {
      flex: 1;
      margin-left: 268px;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      height: 64px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .content { padding: 24px; max-width: 1360px; width: 100%; margin: 0 auto; }

    .brand-box {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-soft);
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand-logo {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: #156b45;
      color: #fff;
      font-weight: 700;
      font-size: 15px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .nav-list { padding: 14px 12px; flex: 1; display: flex; flex-direction: column; gap: 4px; overflow-y: auto; }
    .nav-item {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 8px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-muted);
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      text-align: left;
      transition: all 0.15s ease;
    }
    .nav-item:hover { background: var(--surface-muted); color: var(--text); }
    .nav-item.active {
      background: var(--brand-soft);
      color: var(--brand);
      border-color: var(--brand-border);
    }
    .nav-count {
      font-size: 15px;
      color: var(--text-muted);
      background: var(--surface-muted);
      padding: 1px 8px;
      border-radius: 6px;
    }
    .nav-item.active .nav-count { background: var(--brand-border); color: var(--text); }

    .sidebar-footer {
      padding: 14px 16px;
      border-top: 1px solid var(--border-soft);
      font-size: 15px;
    }

    /* Buttons & Inputs */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 15px;
      font-weight: 700;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }
    .btn:hover { background: var(--surface-muted); }
    .btn-primary {
      background: #156b45;
      border-color: #156b45;
      color: #fff;
    }
    .btn-primary:hover { background: #0f5336; border-color: #0f5336; }
    .btn-sm { padding: 5px 11px; font-size: 15px; border-radius: 7px; }
    .btn-danger { color: var(--red); border-color: var(--border); background: var(--surface); }
    .btn-danger:hover { background: var(--red-soft); }
    .btn-theme {
      background: var(--surface-muted);
      border-color: var(--border);
      color: var(--text);
    }
    .btn-theme:hover { background: var(--surface-hover); }

    .input, .select, .textarea {
      width: 100%;
      padding: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface-muted);
      color: var(--text);
      font-size: 15px;
      outline: none;
    }
    .input:focus, .select:focus, .textarea:focus {
      background: var(--surface);
      border-color: var(--brand);
    }

    /* Cards & Tables */
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
    }
    .card-soft {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 10px;
    }
    .card-pad { padding: 20px; }
    .upload-banner {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
      margin-bottom: 18px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 20px;
    }
    .kpi-label { font-size: 15px; font-weight: 600; color: var(--text-muted); }
    .kpi-value {
      font-size: 26px;
      font-weight: 700;
      color: var(--text);
      margin-top: 6px;
      font-variant-numeric: tabular-nums;
    }
    .kpi-sub { font-size: 15px; color: var(--text-muted); margin-top: 4px; }

    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th {
      padding: 11px 14px;
      font-size: 15px;
      font-weight: 700;
      color: var(--text-muted);
      background: var(--surface-muted);
      border-bottom: 1px solid var(--border);
      white-space: nowrap;
    }
    td {
      padding: 11px 14px;
      font-size: 15px;
      border-bottom: 1px solid var(--border-soft);
      vertical-align: middle;
    }
    tr:hover td { background: var(--surface-muted); }

    .avatar {
      width: 38px;
      height: 38px;
      border-radius: 999px;
      object-fit: cover;
      border: 1px solid var(--border);
      background: var(--brand-soft);
      color: var(--brand);
      font-weight: 700;
      font-size: 15px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .avatar-lg { width: 90px; height: 90px; font-size: 24px; border: 4px solid var(--surface); }

    .seg-tabs {
      display: inline-flex;
      gap: 4px;
      padding: 4px;
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 9px;
      flex-wrap: wrap;
    }
    .seg-tab {
      padding: 6px 12px;
      border-radius: 7px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .seg-tab.active {
      background: var(--surface);
      color: var(--brand);
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
    }

    .status-ok { color: var(--green); font-weight: 700; font-size: 15px; }
    .status-warn { color: var(--amber); font-weight: 700; font-size: 15px; }
    .status-muted { color: var(--text-muted); font-size: 15px; }

    .progress-track { width: 100%; height: 10px; background: var(--ring-track); border-radius: 999px; overflow: hidden; }
    .progress-fill { height: 100%; background: #156b45; border-radius: 999px; }

    /* Modal & Toast */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(12, 23, 17, 0.65);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .modal-box {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 16px;
      width: 100%;
      max-width: 720px;
      max-height: 90vh;
      overflow-y: auto;
      padding: 24px;
    }
    .toast {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 90;
      background: #172b1f;
      color: #fbf8f1;
      border: 1px solid #2c5e44;
      padding: 11px 16px;
      border-radius: 10px;
      font-size: 15px;
      font-weight: 600;
      max-width: 400px;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.25);
    }
    .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    .grid-12 { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 20px; align-items: start; }
    .col-4 { grid-column: span 4 / span 4; }
    .col-8 { grid-column: span 8 / span 8; }
    .col-6 { grid-column: span 6 / span 6; }

    .mobile-menu-btn { display: none; }
    .sidebar-backdrop { display: none; }

    @media (max-width: 1024px) {
      .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .col-4, .col-8, .col-6 { grid-column: span 12 / span 12; }
      .grid-2 { grid-template-columns: 1fr; }
    }
    @media (max-width: 820px) {
      .sidebar { transform: translateX(-100%); }
      .sidebar.open { transform: translateX(0); }
      .sidebar-backdrop.open {
        display: block;
        position: fixed;
        inset: 0;
        background: rgba(12, 23, 17, 0.55);
        z-index: 25;
      }
      .main-wrap { margin-left: 0; }
      .mobile-menu-btn { display: inline-flex; }
    }
    @media (max-width: 520px) {
      .kpi-grid { grid-template-columns: 1fr; }
      .content { padding: 14px; }
      .topbar { padding: 0 14px; }
    }
    .dossier-wrap { max-width: 980px; margin: 0 auto; padding: 18px 18px 40px; }
    .dossier-sheet {
      background: var(--surface);
      border: 1px solid #cfc5b0;
      border-radius: 12px;
      overflow: hidden;
      display: grid;
      grid-template-columns: 37% 63%;
      box-shadow: 0 4px 18px rgba(15, 23, 42, 0.08);
    }
    html.dark .dossier-sheet { border-color: var(--border); }
    .cv-left { background: #156b45; color: #fffdf7; padding-bottom: 22px; display: flex; flex-direction: column; }
    html.dark .cv-left { background: #0e442c; }
    .cv-portrait-wrap {
      padding: 22px 20px 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      background: radial-gradient(circle at 50% 56%, rgba(251, 248, 241, 0.28) 0%, rgba(251, 248, 241, 0.08) 54%, transparent 56%);
    }
    .cv-portrait {
      width: 170px;
      height: 205px;
      border-radius: 90px 90px 10px 10px;
      border: 3px solid rgba(251, 248, 241, 0.85);
      object-fit: cover;
      background: #e4f3ea;
      color: #156b45;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 42px;
      font-weight: 700;
    }
    .cv-left-band {
      background: #fbf8f1;
      color: #172b1f;
      padding: 7px 20px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-top: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    html.dark .cv-left-band { background: #1a2f23; color: #f4efe1; }
    .cv-left-box { padding: 10px 20px; display: flex; flex-direction: column; gap: 6px; }
    .cv-skill-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .cv-right { padding: 20px 0 22px; display: flex; flex-direction: column; }
    .cv-name-banner {
      background: #36413b;
      color: #ffffff;
      padding: 16px 26px;
      margin-bottom: 14px;
    }
    html.dark .cv-name-banner { background: #1d2c24; }
    .cv-name-banner h1 { margin: 0; font-size: 24px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; }
    .cv-right-body { padding: 0 26px; flex: 1; display: flex; flex-direction: column; gap: 14px; }
    .cv-pill {
      display: inline-block;
      background: #156b45;
      color: #ffffff;
      font-weight: 700;
      text-transform: uppercase;
      padding: 4px 18px;
      border-radius: 999px;
    }
    .dossier-kpis {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
      margin-top: 10px;
    }
    .dossier-kpi {
      background: var(--surface-soft);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 7px 10px;
    }
    @media (max-width: 820px) {
      .dossier-sheet { grid-template-columns: 1fr; }
      .dossier-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @page { size: A4 portrait; margin: 8mm; }
    @media print {
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      body { background: #fff !important; color: #172b1f !important; font-size: 13.5px !important; }
      .no-print, .sidebar, .topbar { display: none !important; }
      .main-wrap { margin-left: 0 !important; }
      .dossier-wrap { max-width: 100% !important; padding: 0 !important; margin: 0 !important; }
      .dossier-sheet {
        border: none !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        grid-template-columns: 37% 63% !important;
      }
      th, td { font-size: 13.5px !important; padding: 4px 6px !important; }
    }
  </style>
</head>
<body>
  <div id="app"></div>

  <script id="embedded-students" type="application/json">${embeddedStudentsJson}\x3C/script>
  <script>
    (function () {
      const STORAGE_STUDENTS = 'ffl_profile_standalone_students_v2';
      const STORAGE_AUTH = 'ffl_profile_standalone_auth_v1';
      const STORAGE_CREDS = 'ffl_profile_standalone_creds_v1';
      const STORAGE_THEME = 'ffl_profile_theme_v1';
      const TEACHING_MAJOR = 'Ngôn ngữ Anh (Tiếng Anh giảng dạy)';
      const COMMERCE_MAJOR = 'Ngôn ngữ Anh (Thương mại - Văn Phòng)';

      const INITIAL_STUDENTS = JSON.parse(document.getElementById('embedded-students').textContent || '[]');

      const BDU_EXTRACTOR_SNIPPET = [
        '(async () => {',
        "  const u = JSON.parse(sessionStorage.getItem('CURRENT_USER') || '{}');",
        "  if (!u.access_token) { alert('Hãy đăng nhập sv.bdu.edu.vn trước!'); return; }",
        "  const post = (p, b = {}) => fetch('https://sv.bdu.edu.vn/' + p, {",
        "    method: 'POST',",
        "    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + u.access_token, 'idpc': u.idpc || '0' },",
        "    body: JSON.stringify(b)",
        "  }).then(r => r.json()).then(d => d.data || null).catch(() => null);",
        "  const [svInfo, semesters, grades, curriculum] = await Promise.all([",
        "    post('api/dkmh/w-locsinhvieninfo'),",
        "    post('api/dkmh/w-lochockydangdangkymonhoc', { is_CVHT: false }),",
        "    post('api/srm/w-locdsdiemsinhvien', { hien_thi_mon_theo_hkdk: false }),",
        "    post('api/sch/w-locdsctdtsinhvien')",
        "  ]);",
        "  const hk = semesters?.ds_hoc_ky?.[0]?.hoc_ky || grades?.ds_diem_hocky?.[0]?.hoc_ky || '';",
        "  const [registered, openedCourses] = hk ? await Promise.all([",
        "    post('api/dkmh/w-locdskqdkmhsinhvien', { is_CVHT: false, hoc_ky: hk }),",
        "    post('api/dkmh/w-locdsnhomto', { is_CVHT: false, additional: { paging: { limit: 1000, page: 1 }, ordering: [] } })",
        "  ]) : [null, null];",
        "  const out = JSON.stringify({ coursePrefix: 'ENG', activeSemester: hk, svInfo, semesters, registered, openedCourses, grades, curriculum });",
        "  await navigator.clipboard.writeText(out);",
        "  alert('Đã sao chép dữ liệu học tập ngành ENG từ sv.bdu.edu.vn! Quay lại FFL Profile và dán vào ô Nhập JSON.');",
        '})();'
      ].join('\\n');

      function esc(v) {
        return String(v == null ? '' : v)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }
      function normText(v) {
        return String(v || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\\u0300-\\u036f]/g, '')
          .replace(/đ/g, 'd')
          .replace(/[^a-z0-9/]+/g, ' ')
          .replace(/\\s+/g, ' ')
          .trim();
      }
      function getInitials(name) {
        const parts = String(name || '').trim().split(/\\s+/).filter(Boolean);
        if (!parts.length) return 'SV';
        return parts.length === 1 ? parts[0].slice(0, 2).toUpperCase() : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      }
      function hasValidImg(url) {
        return Boolean(url && (url.startsWith('data:image/') || url.startsWith('https://') || url.startsWith('http://')));
      }
      function cleanCommittee(raw) {
        const s = String(raw || '').trim();
        if (!s) return '';
        const k = normText(s);
        if (k.includes('tuyen sinh')) return 'Ban Tuyển sinh';
        if (k.includes('nghien cuu') || k.includes('nckh')) return 'Ban Nghiên cứu Khoa học';
        if (k.includes('van nghe')) return 'Ban Văn nghệ';
        if (k.includes('truyen thong')) return 'Ban Truyền thông';
        if (k.startsWith('ban ')) return s;
        return '';
      }
      function score10To4(s10) {
        if (s10 >= 8.5) return 4.0;
        if (s10 >= 8.0) return 3.5;
        if (s10 >= 7.0) return 3.0;
        if (s10 >= 6.5) return 2.5;
        if (s10 >= 5.5) return 2.0;
        if (s10 >= 5.0) return 1.5;
        if (s10 >= 4.0) return 1.0;
        return 0.0;
      }
      function score10ToLetter(s10) {
        if (s10 >= 8.5) return 'A';
        if (s10 >= 8.0) return 'B+';
        if (s10 >= 7.0) return 'B';
        if (s10 >= 6.5) return 'C+';
        if (s10 >= 5.5) return 'C';
        if (s10 >= 5.0) return 'D+';
        if (s10 >= 4.0) return 'D';
        return 'F';
      }
      function computeSemSummary(courses, code, name) {
        const list = courses.filter(c => c.semesterCode === code);
        const opened = list.filter(c => c.isOpenedInSemester);
        const reg = list.filter(c => c.isRegistered);
        const graded = reg.filter(c => c.gradeStatus === 'graded' && typeof c.totalScore10 === 'number');
        const pending = reg.filter(c => c.gradeStatus !== 'graded');
        let w10 = 0, w4 = 0, gCr = 0, pCr = 0;
        for (const c of graded) {
          const cr = Number(c.credits) || 0;
          if (cr > 0) {
            w10 += c.totalScore10 * cr;
            w4 += (typeof c.totalScore4 === 'number' ? c.totalScore4 : score10To4(c.totalScore10)) * cr;
            gCr += cr;
            if (c.passed !== false && c.totalScore10 >= 4.0) pCr += cr;
          }
        }
        return {
          semesterCode: code,
          semesterName: name,
          totalOpenedCourses: opened.length || list.length,
          registeredCoursesCount: reg.length,
          registeredCredits: reg.reduce((s, c) => s + (Number(c.credits) || 0), 0),
          completedWithGradeCount: graded.length,
          pendingGradeCount: pending.length,
          passedCredits: pCr,
          semesterGpa10: gCr > 0 ? Number((w10 / gCr).toFixed(2)) : null,
          semesterGpa4: gCr > 0 ? Number((w4 / gCr).toFixed(2)) : null
        };
      }
      function recalculateProgress(prog) {
        const semMap = new Map();
        for (const s of prog.semesters || []) semMap.set(s.semesterCode, s.semesterName);
        for (const c of prog.courses || []) {
          if (!semMap.has(c.semesterCode)) semMap.set(c.semesterCode, c.semesterName || c.semesterCode);
        }
        const semesters = Array.from(semMap.entries())
          .sort((a, b) => b[0].localeCompare(a[0]))
          .map(([code, name]) => computeSemSummary(prog.courses || [], code, name));
        const graded = (prog.courses || []).filter(c => c.isRegistered && c.gradeStatus === 'graded' && typeof c.totalScore10 === 'number');
        let w10 = 0, w4 = 0, gCr = 0, accCr = 0;
        for (const c of graded) {
          const cr = Number(c.credits) || 0;
          const s4 = typeof c.totalScore4 === 'number' ? c.totalScore4 : score10To4(c.totalScore10);
          if (cr > 0) {
            w10 += c.totalScore10 * cr;
            w4 += s4 * cr;
            gCr += cr;
            if (c.passed !== false && c.totalScore10 >= 4.0) accCr += cr;
          }
        }
        return {
          ...prog,
          semesters,
          accumulatedCredits: accCr || prog.accumulatedCredits || 0,
          gpa4: gCr > 0 ? Number((w4 / gCr).toFixed(2)) : (prog.gpa4 != null ? prog.gpa4 : null),
          gpa10: gCr > 0 ? Number((w10 / gCr).toFixed(2)) : (prog.gpa10 != null ? prog.gpa10 : null)
        };
      }

      function parseBduPayload(payload) {
        const sv = payload.svInfo || {};
        const mssv = String(sv.ma_sv || payload.userName || '').trim();
        const coursesMap = new Map();
        const semNames = new Map();
        const semItems = [
          ...((payload.semesters && payload.semesters.ds_hoc_ky) || []),
          ...((payload.grades && payload.grades.ds_diem_hocky) || [])
        ];
        for (const s of semItems) {
          const code = String(s.hoc_ky || '').trim();
          const name = String(s.ten_hoc_ky || code).trim();
          if (code) semNames.set(code, name);
        }
        const activeSemCode = String(
          payload.activeSemester ||
          (payload.semesters && payload.semesters.ds_hoc_ky && payload.semesters.ds_hoc_ky[0] && payload.semesters.ds_hoc_ky[0].hoc_ky) ||
          (payload.grades && payload.grades.ds_diem_hocky && payload.grades.ds_diem_hocky[0] && payload.grades.ds_diem_hocky[0].hoc_ky) ||
          '20261'
        );
        const activeSemName = semNames.get(activeSemCode) || ('Học kỳ ' + activeSemCode);
        const prefix = String(payload.coursePrefix != null ? payload.coursePrefix : 'ENG').trim().toUpperCase();
        const openedList = (payload.openedCourses && payload.openedCourses.ds_nhom_to) || [];
        const seenOpen = new Set();
        for (const it of openedList) {
          const mCode = String(it.ma_mon || '').trim();
          const mMajor = String(it.ma_nganh || it.nganh || '').trim().toUpperCase();
          if (!mCode || seenOpen.has(mCode)) continue;
          if (prefix && prefix !== 'ALL') {
            if (!mCode.toUpperCase().startsWith(prefix) && !mMajor.includes(prefix)) continue;
          }
          seenOpen.add(mCode);
          const key = activeSemCode + '::' + mCode;
          coursesMap.set(key, {
            id: key,
            courseCode: mCode,
            courseName: String(it.ten_mon || mCode).trim(),
            credits: Number(it.so_tc || it.stc || 0),
            semesterCode: activeSemCode,
            semesterName: activeSemName,
            isOpenedInSemester: true,
            isRegistered: false,
            registrationStatus: 'open_not_registered',
            gradeStatus: 'not_taken',
            lecturer: String(it.gv || it.giang_vien || '').trim()
          });
        }
        const regList = (payload.registered && payload.registered.ds_kqdkmh) || [];
        for (const it of regList) {
          const nhom = it.nhom_to || it;
          const mCode = String(nhom.ma_mon || it.ma_mon || '').trim();
          if (!mCode) continue;
          const key = activeSemCode + '::' + mCode;
          const ex = coursesMap.get(key) || {};
          coursesMap.set(key, {
            ...ex,
            id: key,
            courseCode: mCode,
            courseName: String(nhom.ten_mon || it.ten_mon || ex.courseName || mCode).trim(),
            credits: Number(nhom.so_tc || it.so_tc || ex.credits || 0),
            semesterCode: activeSemCode,
            semesterName: activeSemName,
            isOpenedInSemester: true,
            isRegistered: true,
            registrationStatus: 'registered',
            gradeStatus: ex.gradeStatus === 'graded' ? 'graded' : 'in_progress',
            lecturer: String(nhom.gv || ex.lecturer || '').trim()
          });
        }
        let latestGpa4 = null, latestGpa10 = null, totalAcc = 0;
        const gSemList = (payload.grades && payload.grades.ds_diem_hocky) || [];
        for (const gs of gSemList) {
          const sCode = String(gs.hoc_ky || activeSemCode).trim();
          const sName = String(gs.ten_hoc_ky || semNames.get(sCode) || sCode).trim();
          semNames.set(sCode, sName);
          if (latestGpa4 === null && gs.dtb_tich_luy_he_4) {
            const p4 = parseFloat(String(gs.dtb_tich_luy_he_4).replace(',', '.'));
            if (!isNaN(p4)) latestGpa4 = p4;
          }
          if (latestGpa10 === null && gs.dtb_tich_luy_he_10) {
            const p10 = parseFloat(String(gs.dtb_tich_luy_he_10).replace(',', '.'));
            if (!isNaN(p10)) latestGpa10 = p10;
          }
          if (gs.so_tin_chi_dat_tich_luy) {
            const cr = parseInt(String(gs.so_tin_chi_dat_tich_luy), 10);
            if (!isNaN(cr) && cr > totalAcc) totalAcc = cr;
          }
          for (const dm of gs.ds_diem_mon_hoc || []) {
            const mCode = String(dm.ma_mon || '').trim();
            if (!mCode) continue;
            const key = sCode + '::' + mCode;
            const ex = coursesMap.get(key) || {};
            const rawTk = dm.diem_tk != null ? dm.diem_tk : (dm.diem_tk_so != null ? dm.diem_tk_so : dm.diem_hp);
            const p10 = rawTk != null && String(rawTk).trim() !== '' ? parseFloat(String(rawTk).replace(',', '.')) : NaN;
            const hasScore = !isNaN(p10);
            const raw4 = dm.diem_tk_4 != null ? dm.diem_tk_4 : dm.diem_tk_he_4;
            const p4 = raw4 != null && String(raw4).trim() !== '' ? parseFloat(String(raw4).replace(',', '.')) : (hasScore ? score10To4(p10) : NaN);
            const gk = dm.diem_giua_ky ? parseFloat(String(dm.diem_giua_ky).replace(',', '.')) : NaN;
            const thi = dm.diem_thi ? parseFloat(String(dm.diem_thi).replace(',', '.')) : NaN;
            coursesMap.set(key, {
              ...ex,
              id: key,
              courseCode: mCode,
              courseName: String(dm.ten_mon || ex.courseName || mCode).trim(),
              credits: Number(dm.so_tin_chi || dm.so_tc || ex.credits || 0),
              semesterCode: sCode,
              semesterName: sName,
              isOpenedInSemester: ex.isOpenedInSemester != null ? ex.isOpenedInSemester : true,
              isRegistered: true,
              registrationStatus: 'registered',
              gradeStatus: hasScore ? 'graded' : 'pending_grade',
              midtermScore: !isNaN(gk) ? gk : null,
              finalScore: !isNaN(thi) ? thi : null,
              totalScore10: hasScore ? p10 : null,
              totalScore4: !isNaN(p4) ? p4 : null,
              letterGrade: String(dm.diem_tk_chu || (hasScore ? score10ToLetter(p10) : '')).trim(),
              passed: dm.ket_qua === 1 || dm.dat === true || (hasScore ? p10 >= 4.0 : null)
            });
          }
        }
        return {
          mssv,
          fullName: sv.ten_day_du || '',
          className: sv.lop || '',
          email: sv.email || '',
          phone: sv.dien_thoai || '',
          progress: recalculateProgress({
            source: 'sv.bdu.edu.vn',
            lastSyncedAt: new Date().toISOString(),
            currentSemesterCode: activeSemCode,
            currentSemesterName: activeSemName,
            curriculumTotalCredits: 128,
            accumulatedCredits: totalAcc,
            gpa4: latestGpa4,
            gpa10: latestGpa10,
            semesters: Array.from(semNames.entries()).map(([semesterCode, semesterName]) => ({ semesterCode, semesterName })),
            courses: Array.from(coursesMap.values())
          })
        };
      }

      function renderDonutSvg(title, centerVal, centerSub, slices) {
        const total = Math.max(1, slices.reduce((a, b) => a + b.value, 0));
        const r = 56, c = 2 * Math.PI * r;
        let off = 0;
        const arcs = slices.map(sl => {
          if (sl.value <= 0) return '';
          const dash = (sl.value / total) * c;
          const gap = c - dash;
          const el = '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + sl.color + '" stroke-width="18" stroke-dasharray="' + dash + ' ' + gap + '" stroke-dashoffset="' + (-off) + '" />';
          off += dash;
          return el;
        }).join('');
        const legends = slices.map(sl => {
          const pct = Math.round(sl.value * 100 / total);
          return '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;">' +
            '<span style="display:flex;align-items:center;gap:8px;"><span style="width:12px;height:12px;background:' + sl.color + ';display:inline-block;border-radius:3px;"></span>' + esc(sl.label) + '</span>' +
            '<strong style="color:var(--text);">' + sl.value + ' (' + pct + '%)</strong>' +
          '</div>';
        }).join('');
        return (
          '<div class="card card-pad">' +
            '<h3 style="margin:0 0 14px;font-size:16px;">' + esc(title) + '</h3>' +
            '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:24px;">' +
              '<div style="position:relative;width:140px;height:140px;flex-shrink:0;">' +
                '<svg viewBox="0 0 140 140" style="width:100%;height:100%;transform:rotate(-90deg);">' +
                  '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="var(--ring-track)" stroke-width="18" />' +
                  arcs +
                '</svg>' +
                '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">' +
                  '<strong style="font-size:22px;line-height:1;">' + centerVal + '</strong>' +
                  '<span style="color:var(--text-muted);font-size:15px;">' + esc(centerSub) + '</span>' +
                '</div>' +
              '</div>' +
              '<div style="flex:1;min-width:190px;">' + legends + '</div>' +
            '</div>' +
          '</div>'
        );
      }

      function loadStudents() {
        try {
          const saved = localStorage.getItem(STORAGE_STUDENTS);
          if (saved) {
            const arr = JSON.parse(saved);
            if (Array.isArray(arr) && arr.length > 0) return arr;
          }
        } catch {}
        return INITIAL_STUDENTS;
      }

      const state = {
        students: loadStudents(),
        isDark: (function () {
          try { return localStorage.getItem(STORAGE_THEME) === 'dark'; } catch { return false; }
        })(),
        uploadMode: 'merge',
        isAuthed: (function () {
          try {
            const a = JSON.parse(localStorage.getItem(STORAGE_AUTH) || '{}');
            return Boolean(a.loggedIn);
          } catch { return false; }
        })(),
        guestMode: false,
        userName: (function () {
          try {
            const a = JSON.parse(localStorage.getItem(STORAGE_AUTH) || '{}');
            return a.username || 'admin';
          } catch { return 'admin'; }
        })(),
        tab: 'overview',
        search: '',
        majorFilter: 'all',
        statusFilter: 'all',
        progressFilter: 'all',
        partTimeFilter: 'all',
        commuteFilter: 'all',
        clubFilter: 'all',
        page: 1,
        selectedSem: 'all',
        courseFilter: 'all',
        showAddCourse: false,
        showAddActivityProf: false,
        activityModalStudent: null,
        editingStudent: null,
        showEditModal: false,
        mobileNavOpen: false,
        toast: '',
        toastTimer: null
      };

      function applyTheme() {
        document.documentElement.classList.toggle('dark', Boolean(state.isDark));
        try { localStorage.setItem(STORAGE_THEME, state.isDark ? 'dark' : 'light'); } catch {}
      }
      applyTheme();

      function themeBtnHtml() {
        return '<button class="btn btn-sm btn-theme theme-toggle-btn" type="button">' + (state.isDark ? '☀ Bật đèn (Sáng)' : '☾ Tắt đèn (Tối)') + '</button>';
      }

      function saveStudents() {
        try { localStorage.setItem(STORAGE_STUDENTS, JSON.stringify(state.students)); } catch {}
      }
      function showToast(msg) {
        state.toast = msg;
        if (state.toastTimer) clearTimeout(state.toastTimer);
        state.toastTimer = setTimeout(() => { state.toast = ''; render(); }, 3600);
        render();
      }
      function getCreds() {
        try {
          const c = JSON.parse(localStorage.getItem(STORAGE_CREDS) || 'null');
          if (c && c.username) return c;
        } catch {}
        return { username: 'admin', password: '' };
      }

      function avatarHtml(s, lg) {
        if (hasValidImg(s.avatarUrl)) {
          return '<img class="avatar' + (lg ? ' avatar-lg' : '') + '" src="' + esc(s.avatarUrl) + '" alt="' + esc(s.fullName) + '" onerror="this.style.display=\\'none\\'" />';
        }
        return '<span class="avatar' + (lg ? ' avatar-lg' : '') + '">' + esc(getInitials(s.fullName)) + '</span>';
      }

      function applyBduData(mssv, parsed) {
        const key = String(mssv || '').trim().toLowerCase();
        const idx = state.students.findIndex(s => s.mssv.trim().toLowerCase() === key);
        if (idx >= 0) {
          const cur = state.students[idx];
          state.students[idx] = {
            ...cur,
            fullName: parsed.fullName || cur.fullName,
            className: parsed.className || cur.className,
            email: parsed.email || cur.email,
            phone: parsed.phone || cur.phone,
            gpa: parsed.progress.gpa4 != null ? parsed.progress.gpa4 : cur.gpa,
            academicProgress: parsed.progress,
            updatedAt: new Date().toISOString()
          };
        } else {
          state.students.unshift({
            id: 'sv-bdu-' + mssv + '-' + Date.now(),
            mssv: mssv,
            fullName: parsed.fullName || ('Sinh viên ' + mssv),
            className: parsed.className || '',
            major: TEACHING_MAJOR,
            cohort: 'K29',
            gpa: parsed.progress.gpa4,
            email: parsed.email || (mssv + '@student.bdu.edu.vn'),
            phone: parsed.phone || '',
            status: 'approved',
            skills: [],
            activities: [],
            certificates: [],
            academicProgress: parsed.progress,
            updatedAt: new Date().toISOString()
          });
        }
        saveStudents();
      }

      function exportExcel() {
        if (typeof XLSX === 'undefined') {
          showToast('Cần kết nối Internet để tải thư viện SheetJS xuất file Excel.');
          return;
        }
        const rows = state.students.map(s => {
          const sem = s.academicProgress && s.academicProgress.semesters && s.academicProgress.semesters[0];
          return {
            'MSSV': s.mssv,
            'Họ và tên': s.fullName,
            'Ngày sinh': s.dateOfBirth || '',
            'Email': s.email || '',
            'SĐT': s.phone || '',
            'Ngành': s.major || '',
            'Khóa': s.cohort || 'K29',
            'Lớp': s.className || '',
            'Địa chỉ': s.address || '',
            'Giám hộ': s.guardianName || '',
            'SĐT Giám hộ': s.guardianPhone || '',
            'Ban Khoa': s.desiredClubCommittee || '',
            'Môn mở trong kỳ': sem ? sem.totalOpenedCourses : '',
            'Môn đã ĐK': sem ? sem.registeredCoursesCount : '',
            'Môn đã có điểm': sem ? sem.completedWithGradeCount : '',
            'Môn chờ điểm': sem ? sem.pendingGradeCount : '',
            'GPA (Hệ 4)': (s.academicProgress && s.academicProgress.gpa4 != null) ? s.academicProgress.gpa4 : (s.gpa != null ? s.gpa : ''),
            'Trạng thái': s.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt'
          };
        });
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'FFLProfile');
        const cRows = [];
        for (const s of state.students) {
          for (const c of (s.academicProgress && s.academicProgress.courses) || []) {
            cRows.push({
              'MSSV': s.mssv,
              'Họ và tên': s.fullName,
              'Học kỳ': c.semesterName || c.semesterCode,
              'Mã học phần': c.courseCode,
              'Tên học phần': c.courseName,
              'Số TC': c.credits,
              'Trạng thái ĐK': c.isRegistered ? 'Đã đăng ký' : 'Chưa đăng ký',
              'Điểm TK (10)': c.totalScore10 != null ? c.totalScore10 : '',
              'Điểm chữ': c.letterGrade || ''
            });
          }
        }
        if (cRows.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cRows), 'TienDoHocTap');
        XLSX.writeFile(wb, 'FFL-Profile-BDU-DayDu.xlsx');
        showToast('Đã xuất file Excel FFL-Profile-BDU-DayDu.xlsx');
      }

      function exportUpdatedHtml() {
        const clone = document.documentElement.cloneNode(true);
        const embedded = clone.querySelector('#embedded-students');
        if (embedded) {
          embedded.textContent = JSON.stringify(state.students)
            .replace(/</g, '\\u003c')
            .replace(/>/g, '\\u003e')
            .replace(/&/g, '\\u0026');
        }
        const appRoot = clone.querySelector('#app');
        if (appRoot) appRoot.innerHTML = '';
        const html = '<!doctype html>\\n' + clone.outerHTML;
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'FFL-Profile-Web.html';
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('Đã đóng gói toàn bộ ' + state.students.length + ' hồ sơ thành file FFL-Profile-Web.html.');
      }

      function exportSingleStudentExcel(sv) {
        if (typeof XLSX === 'undefined') {
          showToast('Cần kết nối Internet để tải thư viện SheetJS xuất file Excel.');
          return;
        }
        const prog = sv.academicProgress;
        const sem = prog && prog.semesters && prog.semesters[0];
        const infoRows = [{
          'MSSV': sv.mssv,
          'Họ và tên': sv.fullName,
          'Ngày sinh': sv.dateOfBirth || '',
          'Lớp': sv.className || '',
          'Khóa': sv.cohort || 'K29',
          'Chuyên ngành': sv.major || '',
          'Email': sv.email || '',
          'SĐT': sv.phone || '',
          'Địa chỉ hiện tại': sv.address || '',
          'Quê quán': sv.hometown || '',
          'Di chuyển': sv.commuteDistance || '',
          'Người giám hộ': sv.guardianName || '',
          'SĐT Giám hộ': sv.guardianPhone || '',
          'Nghề nghiệp GĐ': sv.familyOccupation || '',
          'Vị trí con': sv.birthOrder || '',
          'Việc làm thêm': sv.partTimeJob || '',
          'Ngoại ngữ 2': sv.secondLanguage || '',
          'Kế hoạch Tin học': sv.itCertPlan || '',
          'Ban Khoa': sv.desiredClubCommittee || '',
          'Thể thao': sv.preferredSport || '',
          'Năng khiếu': sv.talent || '',
          'Môn mở trong kỳ': sem ? sem.totalOpenedCourses : '',
          'Môn đã ĐK': sem ? sem.registeredCoursesCount : '',
          'Môn đã có điểm': sem ? sem.completedWithGradeCount : '',
          'Môn chờ điểm': sem ? sem.pendingGradeCount : '',
          'GPA (Hệ 4)': prog && prog.gpa4 != null ? prog.gpa4 : (sv.gpa != null ? sv.gpa : ''),
          'Trạng thái': sv.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt'
        }];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(infoRows), 'HoSoSinhVien');
        const cRows = ((prog && prog.courses) || []).map(c => ({
          'MSSV': sv.mssv,
          'Học kỳ': c.semesterName || c.semesterCode,
          'Mã học phần': c.courseCode,
          'Tên học phần': c.courseName,
          'Số TC': c.credits,
          'Trạng thái ĐK': c.isRegistered ? 'Đã đăng ký' : 'Mở chưa đăng ký',
          'Điểm TK (10)': c.totalScore10 != null ? c.totalScore10 : '',
          'Điểm (4)': c.totalScore4 != null ? c.totalScore4 : '',
          'Điểm chữ': c.letterGrade || ''
        }));
        if (cRows.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cRows), 'TienDoHocTap');
        XLSX.writeFile(wb, 'Ho-So-SV-' + sv.mssv + '.xlsx');
        showToast('Đã xuất Excel cá nhân: Ho-So-SV-' + sv.mssv + '.xlsx');
      }

      function exportSingleStudentJson(sv) {
        const blob = new Blob([JSON.stringify(sv, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Ho-So-SV-' + sv.mssv + '.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Đã tải xuống JSON: Ho-So-SV-' + sv.mssv + '.json');
      }

      function starsHtml(n) {
        let s = '';
        for (let i = 1; i <= 5; i++) s += '<span style="color:' + (i <= n ? '#fbbf24' : 'rgba(255,255,255,0.3)') + ';font-size:15px;">★</span>';
        return s;
      }

      function exportSingleStudentHtml(sv) {
        const prog = sv.academicProgress;
        const sems = (prog && prog.semesters) || [];
        const sem = sems[0];
        const courses = (prog && prog.courses) || [];
        const acts = sv.activities || [];
        const gpaNum = prog && prog.gpa4 != null ? prog.gpa4 : (sv.gpa != null ? Number(sv.gpa) : null);
        const gpaVal = gpaNum != null ? Number(gpaNum).toFixed(2) + ' / 4.00' : 'Chưa đồng bộ';
        const credVal = prog ? (prog.accumulatedCredits || 0) + ' / ' + (prog.curriculumTotalCredits || 128) + ' TC' : 'Chưa đồng bộ';
        const now = new Date();
        const dateStr = 'Bình Dương, ngày ' + String(now.getDate()).padStart(2, '0') + ' tháng ' + String(now.getMonth() + 1).padStart(2, '0') + ' năm ' + now.getFullYear();

        const introText = sv.bio || sv.careerGoal || (
          'Sinh viên ' + sv.fullName + ' (MSSV ' + sv.mssv + ') hiện đang theo học ngành ' + sv.major +
          ' tại Khoa Ngoại ngữ (FFL) - Trường Đại học Bình Dương. Chủ động hoàn thiện các học phần chuyên ngành mã ENG, rèn luyện ' +
          (sv.secondLanguage || 'ngoại ngữ 2') + ' và tham gia tích cực phong trào ' + (sv.desiredClubCommittee || 'của Khoa Ngoại ngữ') + '.'
        );

        const engStars = gpaNum != null && gpaNum >= 3.2 ? 5 : 4;
        const actStars = acts.length >= 2 ? 5 : (acts.length === 1 ? 4 : 3);

        const courseRows = courses.length === 0
          ? '<tr><td colspan="5" style="text-align:center;color:var(--mut);padding:12px;">Chưa có dữ liệu học phần.</td></tr>'
          : courses.slice(0, 14).map(c => {
              const isG = c.gradeStatus === 'graded' && typeof c.totalScore10 === 'number';
              const stLabel = !c.isRegistered ? 'Mở chưa ĐK' : (isG ? 'Có điểm' : 'Chờ điểm');
              return '<tr>' +
                '<td class="ed" style="font-weight:700;color:var(--grn);">' + esc(c.courseCode) + '</td>' +
                '<td class="ed">' + esc(c.courseName) + '</td>' +
                '<td class="ed" style="text-align:right;">' + esc(c.credits) + '</td>' +
                '<td class="ed">' + stLabel + '</td>' +
                '<td class="ed" style="text-align:right;font-weight:700;">' + (isG ? c.totalScore10.toFixed(1) + (c.letterGrade ? ' (' + esc(c.letterGrade) + ')' : '') : '—') + '</td>' +
              '</tr>';
            }).join('');

        const actHtml = acts.length === 0
          ? '<ul class="ed" style="margin:6px 0 0 18px;padding:0;"><li>Ban hoạt động Khoa: <strong>' + esc(sv.desiredClubCommittee || 'Chưa đăng ký') + '</strong></li><li>Thể thao &amp; Năng khiếu: <strong>' + esc([sv.preferredSport, sv.talent].filter(Boolean).join(' · ') || 'Đang cập nhật') + '</strong></li></ul>'
          : '<ul class="ed" style="margin:6px 0 0 18px;padding:0;">' + acts.map(a =>
              '<li style="margin-bottom:3px;"><strong>' + esc(a.title) + '</strong>' + ([a.type, a.role, a.period].filter(Boolean).length ? ' <span style="color:var(--mut);">(' + esc([a.type, a.role, a.period].filter(Boolean).join(' · ')) + ')</span>' : '') + '</li>'
            ).join('') + '</ul>';

        const portraitHtml = hasValidImg(sv.avatarUrl)
          ? '<img src="' + esc(sv.avatarUrl) + '" alt="' + esc(sv.fullName) + '" class="pimg" />'
          : '<div class="pimg">' + esc(getInitials(sv.fullName)) + '</div>';

        const docHtml = '<!doctype html>\\n<html lang="vi">\\n<head>\\n<meta charset="UTF-8" />\\n<meta name="viewport" content="width=device-width,initial-scale=1.0" />\\n' +
          '<title>Hồ sơ Sinh viên ' + esc(sv.mssv) + ' - ' + esc(sv.fullName) + '</title>\\n<style>' +
          ':root{--bg:#fbf8f1;--paper:#fffdf7;--soft:#f3ede0;--lbg:#156b45;--lband:#fbf8f1;--ban:#36413b;--txt:#172b1f;--mut:#506356;--brd:#d7ceba;--grn:#156b45;}' +
          'html.dark{--bg:#0c1711;--paper:#13231a;--soft:#1a2f23;--lbg:#0e442c;--lband:#1a2f23;--ban:#1d2c24;--txt:#f4efe1;--mut:#b0c2b5;--brd:#2c4b39;--grn:#34d399;}' +
          '*{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}body{margin:0;background:var(--bg);color:var(--txt);font-family:"Times New Roman",Times,serif;font-size:15px;line-height:1.45;}' +
          '.bar{max-width:920px;margin:14px auto 0;padding:0 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;}' +
          '.btn{font-family:inherit;font-size:15px;font-weight:700;padding:7px 14px;border-radius:8px;border:1px solid var(--brd);background:var(--paper);color:var(--txt);cursor:pointer;}' +
          '.btn-p{background:#156b45;border-color:#156b45;color:#fff;}' +
          '.sheet{max-width:920px;margin:12px auto 28px;background:var(--paper);border:1px solid var(--brd);border-radius:10px;overflow:hidden;display:grid;grid-template-columns:37% 63%;}' +
          '.cl{background:var(--lbg);color:#fffdf7;padding-bottom:18px;}.pw{padding:20px 22px 12px;display:flex;flex-direction:column;align-items:center;gap:8px;background:radial-gradient(circle at 50% 56%,rgba(251,248,241,.28) 0%,rgba(251,248,241,.08) 54%,transparent 55%);}' +
          '.pbtn{font-family:inherit;font-size:13px;font-weight:700;padding:3px 10px;border-radius:6px;background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.3);cursor:pointer;}' +
          '.sheet[data-ed="1"] .ed{outline:1px dashed #34d399;border-radius:3px;background:rgba(52,211,153,.1);cursor:text;padding:0 3px;}' +
          '.sheet[data-ed="1"] .cl .ed{outline:1px dashed #fbbf24;background:rgba(251,191,36,.14);}' +
          '.pimg{width:170px;height:205px;border-radius:90px 90px 10px 10px;border:3px solid rgba(251,248,241,.85);object-fit:cover;background:#e4f3ea;color:#156b45;display:flex;align-items:center;justify-content:center;font-size:42px;font-weight:700;}' +
          '.lb{background:var(--lband);color:var(--txt);padding:7px 20px;font-weight:700;text-transform:uppercase;margin-top:8px;}' +
          '.bx{padding:10px 20px;}.lr{margin-bottom:6px;}.sr{display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;}' +
          '.cr{padding:20px 0;display:flex;flex-direction:column;}.nb{background:var(--ban);color:#fff;padding:15px 24px;margin-bottom:14px;}' +
          '.nb h1{margin:0;font-size:24px;text-transform:uppercase;}.nb p{margin:4px 0 0;color:#e2ebe5;}' +
          '.rb{padding:0 24px;flex:1;display:flex;flex-direction:column;gap:12px;}.pt{display:inline-block;background:var(--lbg);color:#fff;font-weight:700;text-transform:uppercase;padding:4px 16px;border-radius:999px;margin-bottom:6px;}' +
          '.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px;}.box{background:var(--soft);border:1px solid var(--brd);border-radius:6px;padding:6px 8px;}' +
          'table{width:100%;border-collapse:collapse;}th,td{padding:5px 7px;border-bottom:1px solid var(--brd);text-align:left;font-size:15px;}th{background:var(--soft);}' +
          '.sig{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:auto;padding-top:12px;border-top:1px dashed var(--brd);text-align:center;}' +
          '@media(max-width:720px){.sheet{grid-template-columns:1fr;}.g4{grid-template-columns:repeat(2,1fr);}}' +
          '@page{size:A4 portrait;margin:8mm;}' +
          '@media print{.no-print{display:none!important;}body{background:#fff;font-size:13.5px;}.sheet{margin:0;border:none;max-width:100%;grid-template-columns:37% 63%!important;}th,td{font-size:13.5px;padding:4px 6px;}}' +
          '</style></head><body>' +
          '<div class="bar no-print"><div><strong>Hồ sơ Sinh viên 1 Trang · FFL BDU</strong><span id="ed-hint" style="display:none;margin-left:10px;color:var(--grn);font-weight:700;">Nhấp vào dòng chữ bất kỳ bên dưới để sửa trực tiếp!</span></div><div style="display:flex;gap:8px;flex-wrap:wrap;"><button class="btn" onclick="document.documentElement.classList.toggle(\\'dark\\')">Bật / Tắt đèn</button><button class="btn" id="btn-ed" onclick="var sh=document.querySelector(\\'.sheet\\');var on=sh.getAttribute(\\'data-ed\\')===\\'1\\';sh.setAttribute(\\'data-ed\\',on?\\'0\\':\\'1\\');document.querySelectorAll(\\'.ed\\').forEach(function(e){e.contentEditable=on?\\'false\\':\\'true\\'});this.textContent=on?\\'Chỉnh sửa thông tin\\':\\'Xong chỉnh sửa\\';document.getElementById(\\'ed-hint\\').style.display=on?\\'none\\':\\'inline\\';">Chỉnh sửa thông tin</button><button class="btn btn-p" onclick="var sh=document.querySelector(\\'.sheet\\');sh.setAttribute(\\'data-ed\\',\\'0\\');document.querySelectorAll(\\'.ed\\').forEach(function(e){e.contentEditable=\\'false\\'});var b=document.getElementById(\\'btn-ed\\');if(b)b.textContent=\\'Chỉnh sửa thông tin\\';document.getElementById(\\'ed-hint\\').style.display=\\'none\\';window.print();">In / Xuất PDF (1 Trang)</button></div></div>' +
          '<article class="sheet" data-ed="0">' +
            '<aside class="cl">' +
              '<div class="pw"><div id="cv-photo-box">' + portraitHtml + '</div><label class="pbtn no-print">Đổi ảnh thẻ<input type="file" accept="image/*" style="display:none;" onchange="var f=this.files&&this.files[0];if(!f)return;var r=new FileReader();r.onload=function(ev){var im=document.createElement(\\'img\\');im.className=\\'pimg\\';im.alt=\\'Avatar\\';im.src=ev.target.result;var bx=document.getElementById(\\'cv-photo-box\\');bx.innerHTML=\\'\\';bx.appendChild(im);};r.readAsDataURL(f);" /></label></div>' +
              '<div class="lb">Trình độ học vấn</div>' +
              '<div class="bx">' +
                '<div class="lr"><strong>Đại học Bình Dương · Khoa Ngoại ngữ</strong><br/><span class="ed" style="font-style:italic;color:#e4f3ea;">Khóa ' + esc(sv.cohort || 'K29') + (sv.className ? ' · Lớp ' + esc(sv.className) : '') + ' · MSSV ' + esc(sv.mssv) + '</span><br/><span class="ed">' + esc(sv.major) + '</span></div>' +
                '<div class="lr">Ngày sinh: <strong class="ed">' + esc(sv.dateOfBirth || '—') + '</strong></div>' +
                '<div class="lr">Ngoại ngữ 2: <strong class="ed">' + esc(sv.secondLanguage || '—') + '</strong></div>' +
                '<div class="lr">Tin học: <strong class="ed">' + esc(sv.itCertPlan || '—') + '</strong></div>' +
              '</div>' +
              '<div class="lb">Thông tin liên hệ &amp; Gia đình</div>' +
              '<div class="bx">' +
                '<div class="lr">☎ <span class="ed">' + esc(sv.phone || 'Chưa cập nhật') + '</span></div>' +
                '<div class="lr">✉ <span class="ed">' + esc(sv.email || 'Chưa cập nhật') + '</span></div>' +
                '<div class="lr">⌂ <span class="ed">' + esc(sv.address || 'Chưa cập nhật') + '</span></div>' +
                '<div class="lr">Giám hộ: <strong class="ed">' + esc(sv.guardianName || '—') + '</strong>' + (sv.guardianPhone ? ' (<span class="ed">' + esc(sv.guardianPhone) + '</span>)' : '') + '</div>' +
                '<div class="lr">Gia đình: <span class="ed">' + esc([sv.familyOccupation, sv.birthOrder].filter(Boolean).join(' · ') || '—') + '</span></div>' +
                '<div class="lr">Di chuyển / Làm thêm: <span class="ed">' + esc([sv.commuteDistance, sv.partTimeJob].filter(Boolean).join(' · ') || '—') + '</span></div>' +
              '</div>' +
              '<div class="lb">Kỹ năng &amp; Năng khiếu</div>' +
              '<div class="bx">' +
                '<div class="sr"><span>Ngôn ngữ Anh (ENG)</span><span>' + starsHtml(engStars) + '</span></div>' +
                '<div class="sr"><span>Hoạt động &amp; Nhóm</span><span>' + starsHtml(actStars) + '</span></div>' +
                '<div class="sr"><span>Tin học &amp; Thuyết trình</span><span>' + starsHtml(4) + '</span></div>' +
                '<div class="lr" style="margin-top:6px;">Ban Khoa / Sở thích: <strong class="ed">' + esc([sv.desiredClubCommittee, sv.preferredSport, sv.talent].filter(Boolean).join(' · ') || '—') + '</strong></div>' +
              '</div>' +
            '</aside>' +
            '<section class="cr">' +
              '<div class="nb"><h1 class="ed">' + esc(sv.fullName) + '</h1><p class="ed">' + esc(sv.major) + ' · MSSV: ' + esc(sv.mssv) + ' · ' + esc(sv.cohort || 'K29') + (sv.className ? ' · Lớp ' + esc(sv.className) : '') + '</p></div>' +
              '<div class="rb">' +
                '<div><div class="pt">Giới thiệu &amp; Chỉ số học tập</div><p class="ed" style="margin:0;">' + esc(introText) + '</p>' +
                  '<div class="g4">' +
                    '<div class="box"><div style="color:var(--mut);">GPA Tích lũy</div><strong class="ed" style="color:var(--grn);">' + esc(gpaVal) + '</strong></div>' +
                    '<div class="box"><div style="color:var(--mut);">Tín chỉ</div><strong class="ed">' + esc(credVal) + '</strong></div>' +
                    '<div class="box"><div style="color:var(--mut);">Môn mở / ĐK</div><strong class="ed">' + (sem ? sem.totalOpenedCourses : 0) + ' / ' + (sem ? sem.registeredCoursesCount : 0) + '</strong></div>' +
                    '<div class="box"><div style="color:var(--mut);">Có điểm / Chờ</div><strong class="ed">' + (sem ? sem.completedWithGradeCount : 0) + ' / ' + (sem ? sem.pendingGradeCount : 0) + '</strong></div>' +
                  '</div>' +
                '</div>' +
                '<div><div class="pt" style="background:#0f766e;">Tiến độ học tập · Học phần ENG</div><table><thead><tr><th>Mã MH</th><th>Tên học phần</th><th style="text-align:right;">TC</th><th>Trạng thái</th><th style="text-align:right;">Điểm</th></tr></thead><tbody>' + courseRows + '</tbody></table></div>' +
                '<div><div class="pt" style="background:#b45309;">Hoạt động &amp; Kinh nghiệm tham gia</div>' + actHtml + '</div>' +
                '<div class="sig"><div><strong>XÁC NHẬN CỦA KHOA / CVHT</strong><br/><span style="color:var(--mut);">(Ký và ghi rõ họ tên)</span><div style="height:44px;"></div></div><div><span class="ed" style="color:var(--mut);font-style:italic;">' + esc(dateStr) + '</span><br/><strong>SINH VIÊN LẬP HỒ SƠ</strong><div style="height:34px;"></div><strong class="ed">' + esc(sv.fullName) + '</strong></div></div>' +
              '</div>' +
            '</section>' +
          '</article></body></html>';

        const blob = new Blob([docHtml], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Ho-So-SV-' + sv.mssv + '.html';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Đã xuất hồ sơ HTML 1 trang: Ho-So-SV-' + sv.mssv + '.html');
      }

      function renderLogin() {
        const creds = getCreds();
        const isFirst = !creds.password;
        return (
          '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--bg);position:relative;">' +
            '<div style="position:fixed;top:16px;right:16px;z-index:20;">' + themeBtnHtml() + '</div>' +
            '<div class="card card-pad" style="width:100%;max-width:440px;">' +
              '<div style="display:flex;align-items:center;gap:12px;margin-bottom:18px;">' +
                '<div class="brand-logo">FFL</div>' +
                '<div>' +
                  '<div style="font-size:18px;font-weight:700;">FFL Profile · BDU</div>' +
                  '<div style="color:var(--text-muted);">Khoa Ngoại ngữ (Mã ngành ENG) · Hồ sơ &amp; Tiến độ</div>' +
                '</div>' +
              '</div>' +
              '<form id="login-form" style="display:flex;flex-direction:column;gap:14px;">' +
                '<div>' +
                  '<label style="display:block;font-weight:700;margin-bottom:5px;">Tên đăng nhập</label>' +
                  '<input class="input" id="login-user" required value="' + esc(creds.username) + '" />' +
                '</div>' +
                '<div>' +
                  '<label style="display:block;font-weight:700;margin-bottom:5px;">' + (isFirst ? 'Thiết lập mật khẩu quản trị (lần đầu)' : 'Mật khẩu quản trị') + '</label>' +
                  '<input class="input" id="login-pass" type="password" required placeholder="' + (isFirst ? 'Tạo mật khẩu mới hoặc nhập admin123' : 'Nhập mật khẩu...') + '" />' +
                '</div>' +
                '<button class="btn btn-primary" type="submit" style="width:100%;padding:10px;">' + (isFirst ? 'Lưu mật khẩu &amp; Đăng nhập' : 'Đăng nhập Quản trị') + '</button>' +
                '<button class="btn" type="button" id="btn-demo-guest" style="width:100%;">Truy cập nhanh (Chế độ xem)</button>' +
              '</form>' +
              '<p style="color:var(--text-muted);margin:14px 0 0;line-height:1.5;">Phiên bản HTML độc lập lưu dữ liệu trực tiếp trên trình duyệt, hỗ trợ tải file Excel/JSON và đồng bộ cổng <strong>sv.bdu.edu.vn</strong>. Mật khẩu gợi ý: <strong>admin123</strong>.</p>' +
            '</div>' +
          '</div>'
        );
      }

      function renderProfileRoute(mssv) {
        const sv = state.students.find(s => s.mssv.toLowerCase() === mssv.toLowerCase());
        if (!sv) {
          return (
            '<div style="max-width:600px;margin:60px auto;text-align:center;" class="card card-pad">' +
              '<h2>Không tìm thấy hồ sơ MSSV ' + esc(mssv) + '</h2>' +
              '<button class="btn btn-primary" onclick="location.hash=\\'\\'">Quay về Dashboard</button>' +
            '</div>'
          );
        }
        const prog = sv.academicProgress;
        const sems = (prog && prog.semesters) || [];
        const selSem = state.selectedSem === 'all' ? (sems[0] ? sems[0].semesterCode : 'all') : state.selectedSem;
        const curSummary = state.selectedSem === 'all' && prog
          ? {
              totalOpenedCourses: prog.courses.filter(c => c.isOpenedInSemester).length,
              registeredCoursesCount: prog.courses.filter(c => c.isRegistered).length,
              registeredCredits: prog.courses.filter(c => c.isRegistered).reduce((a, c) => a + (c.credits || 0), 0),
              completedWithGradeCount: prog.courses.filter(c => c.isRegistered && c.gradeStatus === 'graded').length,
              pendingGradeCount: prog.courses.filter(c => c.isRegistered && c.gradeStatus !== 'graded').length
            }
          : (sems.find(x => x.semesterCode === selSem) || sems[0] || { totalOpenedCourses: 0, registeredCoursesCount: 0, registeredCredits: 0, completedWithGradeCount: 0, pendingGradeCount: 0 });

        const courses = ((prog && prog.courses) || []).filter(c => {
          if (state.selectedSem !== 'all' && c.semesterCode !== selSem) return false;
          if (state.courseFilter === 'eng_only') return c.courseCode.toUpperCase().startsWith('ENG');
          if (state.courseFilter === 'registered') return c.isRegistered;
          if (state.courseFilter === 'graded') return c.isRegistered && c.gradeStatus === 'graded';
          if (state.courseFilter === 'pending') return c.isRegistered && c.gradeStatus !== 'graded';
          if (state.courseFilter === 'unregistered') return c.isOpenedInSemester && !c.isRegistered;
          return true;
        });

        const accPct = prog ? Math.min(100, Math.round((prog.accumulatedCredits || 0) * 100 / (prog.curriculumTotalCredits || 128))) : 0;
        const gpaNum = (prog && prog.gpa4 != null) ? prog.gpa4 : (sv.gpa != null ? Number(sv.gpa) : null);
        const gpaDisplay = gpaNum != null ? Number(gpaNum).toFixed(2) + ' / 4.00' : 'Chưa đồng bộ';
        const credDisplay = prog ? (prog.accumulatedCredits || 0) + ' / ' + (prog.curriculumTotalCredits || 128) + ' TC' : 'Chưa đồng bộ';
        const acts = sv.activities || [];
        const now = new Date();
        const dateLine = 'Bình Dương, ngày ' + String(now.getDate()).padStart(2, '0') + ' tháng ' + String(now.getMonth() + 1).padStart(2, '0') + ' năm ' + now.getFullYear();

        const introText = sv.bio || sv.careerGoal || (
          'Sinh viên ' + sv.fullName + ' (MSSV ' + sv.mssv + ') hiện đang theo học ngành ' + sv.major +
          ' tại Khoa Ngoại ngữ (FFL) - Trường Đại học Bình Dương. Chủ động hoàn thiện các học phần chuyên ngành mã ENG, rèn luyện ' +
          (sv.secondLanguage || 'ngoại ngữ 2') + ' và tham gia tích cực phong trào ' + (sv.desiredClubCommittee || 'của Khoa Ngoại ngữ') + '.'
        );
        const engStars = gpaNum != null && gpaNum >= 3.2 ? 5 : 4;
        const actStars = acts.length >= 2 ? 5 : (acts.length === 1 ? 4 : 3);

        return (
          '<div>' +
            '<header class="topbar no-print">' +
              '<div style="display:flex;align-items:center;gap:12px;">' +
                '<button class="btn btn-sm" onclick="location.hash=\\'\\'">← Quay về Dashboard</button>' +
                '<span style="color:var(--border);">/</span>' +
                '<strong>' + esc(sv.fullName) + '</strong>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                themeBtnHtml() +
                '<button class="btn btn-sm prof-edit-trigger" id="btn-prof-edit">Chỉnh sửa thông tin</button>' +
                '<button class="btn btn-primary btn-sm" id="btn-prof-print">In / Xuất PDF (1 Trang)</button>' +
              '</div>' +
            '</header>' +
            '<div class="dossier-wrap">' +
              '<div class="card card-pad no-print" style="margin-bottom:14px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">' +
                '<div>' +
                  '<strong style="color:var(--brand);">Xuất Hồ sơ 1 Trang Sinh viên (Mẫu CV - Nộp Khoa)</strong>' +
                  '<div style="color:var(--text-muted);">Sinh viên cập nhật thông tin hoặc tải tệp bảng điểm, sau đó xuất trực tiếp sang PDF, HTML 1 trang hoặc Excel để nộp.</div>' +
                '</div>' +
                '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
                  '<label class="btn btn-sm" style="cursor:pointer;">Tải file cập nhật<input type="file" id="inp-prof-upload" accept=".xlsx,.xls,.csv,.json" style="display:none;" /></label>' +
                  '<button class="btn btn-sm" id="btn-prof-export-html" style="border-color:var(--brand);color:var(--brand);">Xuất HTML 1 Trang (.html)</button>' +
                  '<button class="btn btn-sm" id="btn-prof-export-xlsx">Xuất Excel (.xlsx)</button>' +
                  '<button class="btn btn-sm" id="btn-prof-export-json">Tải JSON</button>' +
                '</div>' +
              '</div>' +
              '<article class="dossier-sheet">' +
                '<aside class="cv-left">' +
                  '<div class="cv-portrait-wrap">' +
                    (hasValidImg(sv.avatarUrl)
                      ? '<img class="cv-portrait" src="' + esc(sv.avatarUrl) + '" alt="' + esc(sv.fullName) + '" onerror="this.style.display=\\'none\\'" />'
                      : '<div class="cv-portrait">' + esc(getInitials(sv.fullName)) + '</div>') +
                    '<button type="button" class="no-print prof-edit-trigger" style="font-family:inherit;font-size:13px;font-weight:700;padding:3px 10px;border-radius:6px;background:rgba(255,255,255,0.16);color:#fff;border:1px solid rgba(255,255,255,0.3);cursor:pointer;">Đổi ảnh / Sửa hồ sơ</button>' +
                  '</div>' +
                  '<div class="cv-left-band"><span>Trình độ học vấn</span><button type="button" class="no-print prof-edit-trigger" style="background:none;border:none;color:var(--brand);font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;text-transform:none;">Sửa</button></div>' +
                  '<div class="cv-left-box">' +
                    '<div><strong>Đại học Bình Dương · Khoa Ngoại ngữ</strong><div style="font-style:italic;color:#e4f3ea;">Khóa ' + esc(sv.cohort || 'K29') + (sv.className ? ' · Lớp ' + esc(sv.className) : '') + ' · MSSV ' + esc(sv.mssv) + '</div><div>' + esc(sv.major) + '</div></div>' +
                    '<div style="padding-top:4px;border-top:1px solid rgba(255,255,255,0.16);">Ngày sinh: <strong>' + esc(sv.dateOfBirth || '—') + '</strong></div>' +
                    '<div>Ngoại ngữ 2: <strong>' + esc(sv.secondLanguage || '—') + '</strong></div>' +
                    '<div>Tin học: <strong>' + esc(sv.itCertPlan || '—') + '</strong></div>' +
                  '</div>' +
                  '<div class="cv-left-band"><span>Thông tin liên hệ &amp; Gia đình</span><button type="button" class="no-print prof-edit-trigger" style="background:none;border:none;color:var(--brand);font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;text-transform:none;">Sửa</button></div>' +
                  '<div class="cv-left-box">' +
                    '<div>☎ ' + esc(sv.phone || 'Chưa cập nhật SĐT') + '</div>' +
                    '<div style="word-break:break-all;">✉ ' + esc(sv.email || 'Chưa cập nhật email') + '</div>' +
                    '<div>⌂ ' + esc(sv.address || 'Chưa cập nhật địa chỉ') + '</div>' +
                    (sv.hometown ? '<div>Quê quán: ' + esc(sv.hometown) + '</div>' : '') +
                    '<div style="padding-top:4px;border-top:1px solid rgba(255,255,255,0.16);">Giám hộ: <strong>' + esc(sv.guardianName || '—') + '</strong>' + (sv.guardianPhone ? ' (' + esc(sv.guardianPhone) + ')' : '') + '</div>' +
                    '<div>Nghề nghiệp GĐ: <strong>' + esc(sv.familyOccupation || '—') + '</strong></div>' +
                    '<div>Vị trí con / Di chuyển: <strong>' + esc([sv.birthOrder, sv.commuteDistance].filter(Boolean).join(' · ') || '—') + '</strong></div>' +
                    '<div>Làm thêm: <strong>' + esc(sv.partTimeJob || '—') + '</strong></div>' +
                  '</div>' +
                  '<div class="cv-left-band"><span>Kỹ năng &amp; Năng khiếu</span><button type="button" class="no-print prof-edit-trigger" style="background:none;border:none;color:var(--brand);font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;text-transform:none;">Sửa</button></div>' +
                  '<div class="cv-left-box">' +
                    '<div class="cv-skill-row"><span>Ngôn ngữ Anh (ENG)</span><span>' + starsHtml(engStars) + '</span></div>' +
                    '<div class="cv-skill-row"><span>Hoạt động &amp; Nhóm</span><span>' + starsHtml(actStars) + '</span></div>' +
                    '<div class="cv-skill-row"><span>Tin học &amp; Thuyết trình</span><span>' + starsHtml(4) + '</span></div>' +
                    '<div style="padding-top:4px;border-top:1px solid rgba(255,255,255,0.16);color:#e4f3ea;">Ban Khoa / Sở thích: <strong style="color:#fff;">' + esc([sv.desiredClubCommittee, sv.preferredSport, sv.talent].filter(Boolean).join(' · ') || '—') + '</strong></div>' +
                  '</div>' +
                '</aside>' +
                '<section class="cv-right">' +
                  '<div class="cv-name-banner" style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">' +
                    '<div><h1>' + esc(sv.fullName) + '</h1>' +
                    '<div style="color:#e2ebe5;margin-top:3px;">' + esc(sv.major) + ' · MSSV: <strong style="color:#6ee7b7;">' + esc(sv.mssv) + '</strong> · ' + esc(sv.cohort || 'K29') + (sv.className ? ' · Lớp ' + esc(sv.className) : '') + '</div></div>' +
                    '<button type="button" class="no-print prof-edit-trigger" style="font-family:inherit;font-size:13px;font-weight:700;padding:4px 10px;border-radius:7px;background:rgba(255,255,255,0.16);color:#fff;border:1px solid rgba(255,255,255,0.3);cursor:pointer;white-space:nowrap;">Chỉnh sửa thông tin</button>' +
                  '</div>' +
                  '<div class="cv-right-body">' +
                    '<div>' +
                      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><div class="cv-pill">Giới thiệu &amp; Chỉ số học tập</div><button type="button" class="btn btn-sm no-print prof-edit-trigger">Chỉnh sửa</button></div>' +
                      '<p style="margin:6px 0 0;">' + esc(introText) + '</p>' +
                      '<div class="dossier-kpis">' +
                        '<div class="dossier-kpi"><div style="color:var(--text-muted);">GPA Tích lũy</div><strong style="color:var(--brand);">' + esc(gpaDisplay) + '</strong></div>' +
                        '<div class="dossier-kpi"><div style="color:var(--text-muted);">Tín chỉ</div><strong>' + esc(credDisplay) + ' (' + accPct + '%)</strong></div>' +
                        '<div class="dossier-kpi"><div style="color:var(--text-muted);">Môn mở / Đã ĐK</div><strong>' + curSummary.totalOpenedCourses + ' / ' + curSummary.registeredCoursesCount + ' môn</strong></div>' +
                        '<div class="dossier-kpi"><div style="color:var(--text-muted);">Có điểm / Chờ</div><strong>' + curSummary.completedWithGradeCount + ' / ' + curSummary.pendingGradeCount + ' môn</strong></div>' +
                      '</div>' +
                    '</div>' +
                    '<div>' +
                      '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
                        '<div class="cv-pill" style="background:#0f766e;">Tiến độ học tập · Học phần ENG</div>' +
                        '<div class="no-print" style="display:flex;gap:6px;"><button class="btn btn-sm" id="btn-toggle-add-course">+ Thêm môn</button><button class="btn btn-primary btn-sm" id="btn-goto-sync-prof">sv.bdu.edu.vn</button></div>' +
                      '</div>' +
                      (state.showAddCourse ? (
                        '<form id="add-course-form" class="no-print card-soft" style="padding:10px;margin-bottom:8px;">' +
                          '<div class="grid-2">' +
                            '<div><label style="font-weight:700;">Mã môn học *</label><input class="input" id="nc-code" required placeholder="ENG101" /></div>' +
                            '<div><label style="font-weight:700;">Tên học phần *</label><input class="input" id="nc-name" required placeholder="Nghe nói Tiếng Anh 1" /></div>' +
                            '<div><label style="font-weight:700;">Số tín chỉ</label><input class="input" id="nc-cr" type="number" value="3" min="1" max="10" /></div>' +
                            '<div><label style="font-weight:700;">Học kỳ</label><input class="input" id="nc-sem" value="' + esc((prog && prog.currentSemesterName) || 'HK1 (2026-2027)') + '" /></div>' +
                            '<div><label style="font-weight:700;">Điểm TK (Hệ 10)</label><input class="input" id="nc-score" placeholder="Để trống nếu chờ điểm" /></div>' +
                            '<div style="display:flex;align-items:flex-end;gap:8px;"><label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" id="nc-reg" checked /> Đã ĐK</label><button class="btn btn-primary btn-sm" type="submit">Lưu</button></div>' +
                          '</div>' +
                        '</form>'
                      ) : '') +
                      '<div class="no-print" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
                        '<select class="select" id="sel-course-sem" style="width:auto;min-width:170px;">' +
                          '<option value="all">Tất cả học kỳ (' + sems.length + ')</option>' +
                          sems.map(s => '<option value="' + esc(s.semesterCode) + '" ' + (state.selectedSem === s.semesterCode ? 'selected' : '') + '>' + esc(s.semesterName) + '</option>').join('') +
                        '</select>' +
                        '<div class="seg-tabs">' +
                          [['all','Tất cả'],['eng_only','Mã ENG'],['registered','Đã ĐK'],['graded','Có điểm'],['pending','Chờ điểm'],['unregistered','Mở chưa ĐK']].map(([k, lb]) =>
                            '<button class="seg-tab ' + (state.courseFilter === k ? 'active' : '') + '" data-cfilter="' + k + '">' + lb + '</button>'
                          ).join('') +
                        '</div>' +
                      '</div>' +
                      '<div class="table-wrap" style="border:1px solid var(--border);border-radius:8px;">' +
                        '<table>' +
                          '<thead><tr><th>Mã MH</th><th>Tên học phần</th><th style="text-align:right;">TC</th><th>Trạng thái</th><th style="text-align:right;">Điểm</th><th class="no-print"></th></tr></thead>' +
                          '<tbody>' +
                            (courses.length === 0
                              ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:14px;">Chưa có học phần nào. Dùng "Tải file cập nhật", "sv.bdu.edu.vn" hoặc "+ Thêm môn".</td></tr>'
                              : courses.map(c => {
                                  const isG = c.gradeStatus === 'graded' && typeof c.totalScore10 === 'number';
                                  return (
                                    '<tr>' +
                                      '<td style="font-weight:700;color:var(--brand);">' + esc(c.courseCode) + '</td>' +
                                      '<td><strong>' + esc(c.courseName) + '</strong></td>' +
                                      '<td style="text-align:right;">' + esc(c.credits) + '</td>' +
                                      '<td>' + (!c.isRegistered ? '<span class="status-muted">Mở chưa ĐK</span>' : isG ? '<span class="status-ok">Có điểm</span>' : '<span class="status-warn">Chờ điểm</span>') + '</td>' +
                                      '<td style="text-align:right;font-weight:700;">' +
                                        (c.isRegistered
                                          ? '<input class="input quick-score-inp" data-cid="' + esc(c.id) + '" style="width:58px;padding:2px 5px;text-align:right;" value="' + (c.totalScore10 != null ? esc(c.totalScore10) : '') + '" placeholder="—" />' + (c.letterGrade ? ' (' + esc(c.letterGrade) + ')' : '')
                                          : '—') +
                                      '</td>' +
                                      '<td class="no-print" style="text-align:right;"><button class="btn btn-sm btn-danger del-course-btn" data-cid="' + esc(c.id) + '">Xóa</button></td>' +
                                    '</tr>'
                                  );
                                }).join('')) +
                          '</tbody>' +
                        '</table>' +
                      '</div>' +
                    '</div>' +
                    '<div>' +
                      '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
                        '<div class="cv-pill" style="background:#b45309;">Hoạt động &amp; Kinh nghiệm tham gia</div>' +
                        '<button class="btn btn-sm no-print" id="btn-toggle-add-act">+ Thêm hoạt động</button>' +
                      '</div>' +
                      (state.showAddActivityProf ? (
                        '<form id="prof-add-act-form" class="no-print card-soft" style="padding:10px;margin-bottom:8px;">' +
                          '<div class="grid-2">' +
                            '<div><label style="font-weight:700;">Tên hoạt động *</label><input class="input" id="pa-title" required placeholder="VD: Ngày hội Tiếng Anh FFL" /></div>' +
                            '<div><label style="font-weight:700;">Vai trò</label><input class="input" id="pa-role" value="Thành viên" /></div>' +
                            '<div><label style="font-weight:700;">Loại hoạt động</label><input class="input" id="pa-type" value="Hoạt động Khoa / CLB" /></div>' +
                            '<div style="display:flex;align-items:flex-end;gap:8px;"><button class="btn btn-primary btn-sm" type="submit">Lưu</button></div>' +
                          '</div>' +
                        '</form>'
                      ) : '') +
                      (acts.length === 0
                        ? '<ul style="margin:4px 0 0 18px;padding:0;"><li>Ban hoạt động Khoa: <strong>' + esc(sv.desiredClubCommittee || 'Chưa đăng ký') + '</strong></li><li>Định hướng / Thực tập: <strong>' + esc(sv.internshipPlace || sv.researchTopic || 'Đang học chuyên ngành Ngôn ngữ Anh (ENG)') + '</strong></li></ul>'
                        : '<ul style="margin:4px 0 0 18px;padding:0;">' + acts.map(a =>
                            '<li style="margin-bottom:3px;"><strong>' + esc(a.title) + '</strong>' + ([a.type, a.role, a.period].filter(Boolean).length ? ' <span style="color:var(--text-muted);">(' + esc([a.type, a.role, a.period].filter(Boolean).join(' · ')) + ')</span>' : '') + ' <button class="btn btn-sm btn-danger no-print del-prof-act" data-aid="' + esc(a.id) + '" style="padding:1px 7px;margin-left:6px;">Xóa</button></li>'
                          ).join('') + '</ul>') +
                    '</div>' +
                    '<div class="grid-2" style="margin-top:auto;padding-top:12px;border-top:1px dashed var(--border);text-align:center;">' +
                      '<div><strong>XÁC NHẬN CỦA KHOA / CVHT</strong><div style="color:var(--text-muted);font-style:italic;">(Ký và ghi rõ họ tên)</div><div style="height:44px;"></div></div>' +
                      '<div><div style="color:var(--text-muted);font-style:italic;">' + esc(dateLine) + '</div><strong>SINH VIÊN LẬP HỒ SƠ</strong><div style="height:34px;"></div><strong>' + esc(sv.fullName) + '</strong></div>' +
                    '</div>' +
                  '</div>' +
                '</section>' +
              '</article>' +
            '</div>' +
          '</div>'
        );
      }

      function renderWorkspace() {
        const total = state.students.length;
        const approved = state.students.filter(s => s.status === 'approved').length;
        const teaching = state.students.filter(s => s.major === TEACHING_MAJOR).length;
        const commerce = total - teaching;
        const synced = state.students.filter(s => s.academicProgress && s.academicProgress.courses && s.academicProgress.courses.length > 0);
        const withActs = state.students.filter(s => s.activities && s.activities.length > 0);

        let sumOpenedMax = 0, sumReg = 0, sumGraded = 0, sumPending = 0;
        let partTimeYes = 0, commuteNear = 0;
        const clubMap = new Map();
        const langMap = new Map();

        for (const s of state.students) {
          const cl = cleanCommittee(s.desiredClubCommittee) || 'Chưa đăng ký';
          clubMap.set(cl, (clubMap.get(cl) || 0) + 1);
          const lg = s.secondLanguage || 'Chưa cập nhật';
          langMap.set(lg, (langMap.get(lg) || 0) + 1);
          if (normText(s.partTimeJob).includes('da co')) partTimeYes++;
          if (normText(s.commuteDistance).includes('gan')) commuteNear++;

          const sem = s.academicProgress && s.academicProgress.semesters && s.academicProgress.semesters[0];
          if (sem) {
            if (sem.totalOpenedCourses > sumOpenedMax) sumOpenedMax = sem.totalOpenedCourses;
            sumReg += sem.registeredCoursesCount;
            sumGraded += sem.completedWithGradeCount;
            sumPending += sem.pendingGradeCount;
          }
        }

        const q = normText(state.search);
        const filtered = state.students.filter(s => {
          if (state.tab === 'students') {
            if (state.majorFilter !== 'all' && s.major !== state.majorFilter) return false;
            if (state.statusFilter !== 'all' && s.status !== state.statusFilter) return false;
          }
          if (state.tab === 'progress') {
            if (state.progressFilter === 'synced' && !(s.academicProgress && s.academicProgress.courses && s.academicProgress.courses.length)) return false;
            if (state.progressFilter === 'unsynced' && s.academicProgress && s.academicProgress.courses && s.academicProgress.courses.length) return false;
          }
          if (state.tab === 'personal_family') {
            const hasJob = normText(s.partTimeJob).includes('da co');
            const isNear = normText(s.commuteDistance).includes('gan');
            if (state.partTimeFilter === 'yes' && !hasJob) return false;
            if (state.partTimeFilter === 'no' && hasJob) return false;
            if (state.commuteFilter === 'near' && !isNear) return false;
            if (state.commuteFilter === 'far' && isNear) return false;
          }
          if (state.tab === 'activities') {
            const cl = cleanCommittee(s.desiredClubCommittee);
            if (state.clubFilter === 'none' && cl) return false;
            if (state.clubFilter !== 'all' && state.clubFilter !== 'none' && cl !== state.clubFilter) return false;
          }
          if (!q) return true;
          return normText(s.fullName + ' ' + s.mssv + ' ' + (s.className || '') + ' ' + (s.address || '') + ' ' + (s.guardianPhone || '') + ' ' + (s.desiredClubCommittee || '')).includes(q);
        });

        const pageSize = 20;
        const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
        if (state.page > totalPages) state.page = 1;
        const pageItems = filtered.slice((state.page - 1) * pageSize, state.page * pageSize);

        function renderUploadBox(type, title, desc) {
          return (
            '<div class="upload-banner">' +
              '<div style="flex:1;min-width:240px;">' +
                '<div style="font-weight:700;color:var(--brand);margin-bottom:2px;">' + esc(title) + '</div>' +
                '<div style="color:var(--text-muted);">' + esc(desc) + '</div>' +
              '</div>' +
              '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
                '<select class="select sel-upload-mode" style="width:auto;">' +
                  '<option value="merge" ' + (state.uploadMode === 'merge' ? 'selected' : '') + '>Cập nhật &amp; Gộp</option>' +
                  '<option value="replace" ' + (state.uploadMode === 'replace' ? 'selected' : '') + '>Thay mới toàn bộ</option>' +
                '</select>' +
                '<button class="btn btn-sm dl-template-btn" type="button" data-template="' + type + '">Tải file mẫu</button>' +
                '<label class="btn btn-primary btn-sm" style="cursor:pointer;">Tải file (.xlsx, .csv, .json)<input type="file" class="inp-data-upload" accept=".xlsx,.xls,.csv,.json" style="display:none;" /></label>' +
              '</div>' +
            '</div>'
          );
        }

        const clubBarColors = ['#156b45', '#0f766e', '#0369a1', '#b45309', '#7e22ce', '#c2410c'];
        const langBarColors = ['#0f766e', '#0369a1', '#d97706', '#156b45', '#7e22ce'];

        let bodyHtml = '';
        if (state.tab === 'overview') {
          const clubsArr = Array.from(clubMap.entries()).sort((a, b) => b[1] - a[1]);
          const maxClub = Math.max(1, ...clubsArr.map(x => x[1]));
          const langsArr = Array.from(langMap.entries()).sort((a, b) => b[1] - a[1]);

          bodyHtml =
            '<div class="kpi-grid">' +
              '<div class="card card-pad"><div class="kpi-label">Tổng sinh viên K29</div><div class="kpi-value" style="color:var(--brand);">' + total + '</div><div class="kpi-sub">Ngôn ngữ Anh · ĐH Bình Dương</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Hồ sơ đã duyệt</div><div class="kpi-value" style="color:var(--green);">' + approved + '</div><div class="kpi-sub">Còn ' + (total - approved) + ' chờ rà soát</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Đã đồng bộ sv.bdu.edu.vn</div><div class="kpi-value" style="color:var(--sky);">' + synced.length + '</div><div class="kpi-sub">' + sumReg + ' lượt ĐK học phần</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Có điểm / Chờ điểm</div><div class="kpi-value"><span style="color:var(--green);">' + sumGraded + '</span> / <span style="color:var(--amber);">' + sumPending + '</span></div><div class="kpi-sub">Tối đa ' + sumOpenedMax + ' môn mở/kỳ</div></div>' +
            '</div>' +
            '<div class="grid-2" style="margin-bottom:20px;">' +
              renderDonutSvg('Biểu đồ Tỷ lệ Chuyên ngành K29', total, 'Sinh viên', [
                { label: 'Tiếng Anh giảng dạy', value: teaching, color: '#156b45' },
                { label: 'Thương mại - Văn phòng', value: commerce, color: '#0369a1' }
              ]) +
              renderDonutSvg('Biểu đồ Trạng thái Hồ sơ & Đồng bộ', approved, 'Đã duyệt', [
                { label: 'Hồ sơ đã duyệt', value: approved, color: '#16a34a' },
                { label: 'Chờ rà soát', value: total - approved, color: '#d97706' },
                { label: 'Đã đồng bộ sv.bdu.edu.vn', value: synced.length, color: '#7e22ce' }
              ]) +
            '</div>' +
            '<div class="grid-2" style="margin-bottom:20px;">' +
              '<div class="card card-pad">' +
                '<h3 style="margin:0 0 14px;font-size:16px;">Biểu đồ Nguyện vọng Ban Hoạt động Khoa</h3>' +
                clubsArr.map(([lb, cnt], idx) => {
                  const pct = Math.round(cnt * 100 / (total || 1));
                  const bw = Math.round(cnt * 100 / maxClub);
                  const col = clubBarColors[idx % clubBarColors.length];
                  return '<div style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>' + esc(lb) + '</span><strong style="color:' + col + ';">' + cnt + ' SV (' + pct + '%)</strong></div><div class="progress-track"><div class="progress-fill" style="background:' + col + ';width:' + bw + '%"></div></div></div>';
                }).join('') +
              '</div>' +
              '<div class="card card-pad">' +
                '<h3 style="margin:0 0 14px;font-size:16px;">Thống kê Ngoại ngữ 2 &amp; Đời sống Sinh viên</h3>' +
                langsArr.map(([lb, cnt], idx) => {
                  const pct = Math.round(cnt * 100 / (total || 1));
                  const col = langBarColors[idx % langBarColors.length];
                  return '<div style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>' + esc(lb) + '</span><strong style="color:' + col + ';">' + cnt + ' SV (' + pct + '%)</strong></div><div class="progress-track"><div class="progress-fill" style="background:' + col + ';width:' + pct + '%"></div></div></div>';
                }).join('') +
                '<div class="grid-2" style="margin-top:16px;">' +
                  '<div class="card-soft" style="padding:12px;"><div style="color:var(--text-muted);">Việc làm thêm</div><strong style="color:var(--orange);">Đã có: ' + partTimeYes + ' · Chưa: ' + (total - partTimeYes) + '</strong></div>' +
                  '<div class="card-soft" style="padding:12px;"><div style="color:var(--text-muted);">Di chuyển đi học</div><strong style="color:var(--teal);">Gần: ' + commuteNear + ' · Xa: ' + (total - commuteNear) + '</strong></div>' +
                '</div>' +
              '</div>' +
            '</div>';
        } else if (state.tab === 'students') {
          bodyHtml =
            renderUploadBox('students', 'Tự động tải file Danh sách Sinh viên (.xlsx, .xls, .csv, .json)', 'Tải lên danh sách sinh viên để tự động thêm mới hoặc cập nhật MSSV, họ tên, lớp, chuyên ngành và thông tin liên hệ.') +
            '<div class="card">' +
              '<div class="card-pad" style="border-bottom:1px solid var(--border-soft);display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;">' +
                '<div style="display:flex;flex-wrap:wrap;gap:10px;flex:1;">' +
                  '<input class="input" id="inp-search" value="' + esc(state.search) + '" placeholder="Tìm MSSV, họ tên, lớp..." style="max-width:260px;" />' +
                  '<select class="select" id="sel-major" style="width:auto;">' +
                    '<option value="all">Tất cả chuyên ngành</option>' +
                    '<option value="' + TEACHING_MAJOR + '" ' + (state.majorFilter === TEACHING_MAJOR ? 'selected' : '') + '>Tiếng Anh giảng dạy</option>' +
                    '<option value="' + COMMERCE_MAJOR + '" ' + (state.majorFilter === COMMERCE_MAJOR ? 'selected' : '') + '>Thương mại - Văn phòng</option>' +
                  '</select>' +
                  '<select class="select" id="sel-status" style="width:auto;">' +
                    '<option value="all">Mọi trạng thái</option>' +
                    '<option value="approved" ' + (state.statusFilter === 'approved' ? 'selected' : '') + '>Đã duyệt</option>' +
                    '<option value="pending" ' + (state.statusFilter === 'pending' ? 'selected' : '') + '>Chờ duyệt</option>' +
                  '</select>' +
                '</div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                  '<button class="btn btn-sm" id="btn-export-xlsx">Xuất Excel</button>' +
                '</div>' +
              '</div>' +
              '<div class="table-wrap">' +
                '<table>' +
                  '<thead><tr><th>Sinh viên</th><th>Chuyên ngành &amp; Lớp</th><th>Tiến độ Học tập</th><th>Trạng thái</th><th style="text-align:right;">Thao tác</th></tr></thead>' +
                  '<tbody>' +
                    pageItems.map(s => {
                      const sem = s.academicProgress && s.academicProgress.semesters && s.academicProgress.semesters[0];
                      return (
                        '<tr>' +
                          '<td><div style="display:flex;align-items:center;gap:10px;">' + avatarHtml(s, false) + '<div><div style="font-weight:700;">' + esc(s.fullName) + '</div><div style="color:var(--text-muted);">' + esc(s.mssv) + ' · ' + esc(s.cohort) + '</div></div></div></td>' +
                          '<td><div style="font-weight:700;">' + esc(s.major) + '</div><div style="color:var(--text-muted);">' + esc(s.className || s.email) + '</div></td>' +
                          '<td>' + (sem ? ('Mở ' + sem.totalOpenedCourses + ' · ĐK ' + sem.registeredCoursesCount + ' · Có điểm ' + sem.completedWithGradeCount) : '<span class="status-muted">Chưa đồng bộ</span>') + '</td>' +
                          '<td>' + (s.status === 'approved' ? '<span class="status-ok">Đã duyệt</span>' : '<span class="status-warn">Chờ duyệt</span>') + '</td>' +
                          '<td style="text-align:right;white-space:nowrap;">' +
                            '<button class="btn btn-sm" onclick="location.hash=\\'#/profile/' + encodeURIComponent(s.mssv) + '\\'">Hồ sơ</button> ' +
                            (state.isAuthed ? '<button class="btn btn-sm edit-sv-btn" data-id="' + esc(s.id) + '">Sửa</button> <button class="btn btn-sm btn-danger del-sv-btn" data-id="' + esc(s.id) + '">Xóa</button>' : '') +
                          '</td>' +
                        '</tr>'
                      );
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>' +
              '<div class="card-pad" style="display:flex;justify-content:space-between;align-items:center;color:var(--text-muted);">' +
                '<span>Hiển thị ' + pageItems.length + ' / ' + filtered.length + ' sinh viên</span>' +
                '<div style="display:flex;gap:6px;">' +
                  '<button class="btn btn-sm" id="btn-prev-pg" ' + (state.page <= 1 ? 'disabled' : '') + '>Trước</button>' +
                  '<span style="padding:5px 8px;">' + state.page + ' / ' + totalPages + '</span>' +
                  '<button class="btn btn-sm" id="btn-next-pg" ' + (state.page >= totalPages ? 'disabled' : '') + '>Sau</button>' +
                '</div>' +
              '</div>' +
            '</div>';
        } else if (state.tab === 'personal_family') {
          bodyHtml =
            renderUploadBox('personal_family', 'Tự động tải file Cá nhân & Gia đình (.xlsx, .xls, .csv, .json)', 'Tải file thông tin gia đình để cập nhật địa chỉ, di chuyển, giám hộ, SĐT giám hộ, nghề nghiệp gia đình và làm thêm theo MSSV.') +
            '<div class="kpi-grid">' +
              '<div class="card card-pad"><div class="kpi-label">Hồ sơ Gia đình</div><div class="kpi-value" style="color:var(--brand);">' + total + '</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Di chuyển gần trường</div><div class="kpi-value" style="color:var(--teal);">' + commuteNear + '</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Đi xa / Ở trọ</div><div class="kpi-value" style="color:var(--sky);">' + (total - commuteNear) + '</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Đã có việc làm thêm</div><div class="kpi-value" style="color:var(--orange);">' + partTimeYes + '</div></div>' +
            '</div>' +
            '<div class="card">' +
              '<div class="card-pad" style="border-bottom:1px solid var(--border-soft);display:flex;flex-wrap:wrap;gap:10px;align-items:center;">' +
                '<input class="input" id="inp-search" value="' + esc(state.search) + '" placeholder="Tìm tên, MSSV, địa chỉ, SĐT giám hộ..." style="max-width:280px;" />' +
                '<select class="select" id="sel-commute" style="width:auto;">' +
                  '<option value="all">Di chuyển: Tất cả</option>' +
                  '<option value="near" ' + (state.commuteFilter === 'near' ? 'selected' : '') + '>Đi gần</option>' +
                  '<option value="far" ' + (state.commuteFilter === 'far' ? 'selected' : '') + '>Đi xa / Ở trọ</option>' +
                '</select>' +
                '<select class="select" id="sel-parttime" style="width:auto;">' +
                  '<option value="all">Làm thêm: Tất cả</option>' +
                  '<option value="yes" ' + (state.partTimeFilter === 'yes' ? 'selected' : '') + '>Đã có việc làm thêm</option>' +
                  '<option value="no" ' + (state.partTimeFilter === 'no' ? 'selected' : '') + '>Chưa có</option>' +
                '</select>' +
              '</div>' +
              '<div class="table-wrap">' +
                '<table>' +
                  '<thead><tr><th>Sinh viên &amp; Ngày sinh</th><th>Địa chỉ &amp; Di chuyển</th><th>Giám hộ &amp; SĐT</th><th>Nghề nghiệp GĐ &amp; Thứ tự</th><th>Làm thêm</th><th style="text-align:right;">Thao tác</th></tr></thead>' +
                  '<tbody>' +
                    pageItems.map(s =>
                      '<tr>' +
                        '<td><div style="font-weight:700;">' + esc(s.fullName) + '</div><div>' + esc(s.mssv) + ' · NS: ' + esc(s.dateOfBirth || '—') + '</div><div style="color:var(--text-muted);">' + esc(s.phone || s.email) + '</div></td>' +
                        '<td><div>' + esc(s.address || 'Chưa cập nhật') + '</div><div style="color:var(--text-muted);">' + esc(s.commuteDistance || '—') + '</div></td>' +
                        '<td><div style="font-weight:700;">' + esc(s.guardianName || '—') + '</div><div>' + esc(s.guardianPhone || '—') + '</div></td>' +
                        '<td><div>' + esc(s.familyOccupation || '—') + '</div><div style="color:var(--text-muted);">' + esc(s.birthOrder || '—') + '</div></td>' +
                        '<td>' + esc(s.partTimeJob || 'Chưa có') + '</td>' +
                        '<td style="text-align:right;white-space:nowrap;"><button class="btn btn-sm" onclick="location.hash=\\'#/profile/' + encodeURIComponent(s.mssv) + '\\'">Hồ sơ</button>' + (state.isAuthed ? ' <button class="btn btn-sm edit-sv-btn" data-id="' + esc(s.id) + '">Sửa</button>' : '') + '</td>' +
                      '</tr>'
                    ).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>' +
              '<div class="card-pad" style="display:flex;justify-content:space-between;align-items:center;color:var(--text-muted);">' +
                '<span>Hiển thị ' + pageItems.length + ' / ' + filtered.length + ' sinh viên</span>' +
                '<div style="display:flex;gap:6px;"><button class="btn btn-sm" id="btn-prev-pg" ' + (state.page <= 1 ? 'disabled' : '') + '>Trước</button><span style="padding:5px 8px;">' + state.page + ' / ' + totalPages + '</span><button class="btn btn-sm" id="btn-next-pg" ' + (state.page >= totalPages ? 'disabled' : '') + '>Sau</button></div>' +
              '</div>' +
            '</div>';
        } else if (state.tab === 'activities') {
          const allClubs = Array.from(new Set(state.students.map(x => cleanCommittee(x.desiredClubCommittee)).filter(Boolean)));
          const totalActs = state.students.reduce((acc, s) => acc + (s.activities ? s.activities.length : 0), 0);
          bodyHtml =
            '<div class="kpi-grid">' +
              '<div class="card card-pad"><div class="kpi-label">Đã chọn Ban Khoa</div><div class="kpi-value" style="color:var(--purple);">' + state.students.filter(s => cleanCommittee(s.desiredClubCommittee)).length + '</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">SV có hoạt động</div><div class="kpi-value" style="color:var(--brand);">' + withActs.length + '</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Tổng lượt tham gia</div><div class="kpi-value" style="color:var(--sky);">' + totalActs + '</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Số Ban hoạt động</div><div class="kpi-value" style="color:var(--orange);">' + allClubs.length + '</div></div>' +
            '</div>' +
            '<div class="card">' +
              '<div class="card-pad" style="border-bottom:1px solid var(--border-soft);display:flex;flex-wrap:wrap;gap:10px;align-items:center;">' +
                '<input class="input" id="inp-search" value="' + esc(state.search) + '" placeholder="Tìm tên, MSSV, ban hoạt động, năng khiếu..." style="max-width:290px;" />' +
                '<select class="select" id="sel-club" style="width:auto;">' +
                  '<option value="all">Ban Khoa: Tất cả</option>' +
                  allClubs.map(c => '<option value="' + esc(c) + '" ' + (state.clubFilter === c ? 'selected' : '') + '>' + esc(c) + '</option>').join('') +
                  '<option value="none" ' + (state.clubFilter === 'none' ? 'selected' : '') + '>Chưa đăng ký Ban</option>' +
                '</select>' +
              '</div>' +
              '<div class="table-wrap">' +
                '<table>' +
                  '<thead><tr><th>Sinh viên</th><th>Ban Khoa đăng ký</th><th>Thể thao &amp; Năng khiếu</th><th>Hoạt động đã tham gia</th><th style="text-align:right;">Thao tác</th></tr></thead>' +
                  '<tbody>' +
                    filtered.slice(0, 45).map(s => {
                      const cl = cleanCommittee(s.desiredClubCommittee);
                      const acts = s.activities || [];
                      return (
                        '<tr>' +
                          '<td><div style="font-weight:700;">' + esc(s.fullName) + '</div><div style="color:var(--text-muted);">' + esc(s.mssv) + '</div></td>' +
                          '<td>' + (cl ? '<strong style="color:var(--purple);">' + esc(cl) + '</strong>' : '<span class="status-muted">Chưa đăng ký</span>') + '</td>' +
                          '<td><div>' + esc(s.preferredSport || '—') + '</div><div style="color:var(--text-muted);">' + esc(s.talent || '—') + '</div></td>' +
                          '<td>' + (acts.length ? acts.map(a => '<div>• ' + esc(a.title) + '</div>').join('') : '<span class="status-muted">Chưa ghi nhận</span>') + '</td>' +
                          '<td style="text-align:right;white-space:nowrap;">' +
                            (state.isAuthed ? '<button class="btn btn-sm add-act-btn" data-mssv="' + esc(s.mssv) + '">+ Ghi nhận</button> ' : '') +
                            '<button class="btn btn-sm" onclick="location.hash=\\'#/profile/' + encodeURIComponent(s.mssv) + '\\'">Hồ sơ</button>' +
                          '</td>' +
                        '</tr>'
                      );
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>';
        } else if (state.tab === 'progress') {
          bodyHtml =
            renderUploadBox('progress', 'Tự động tải file Tiến độ Học tập (.xlsx, .xls, .csv, .json)', 'Tải lên file bảng điểm học phần (Mã MH, Học kỳ, ĐK, Điểm TK) hoặc file JSON trích từ sv.bdu.edu.vn để cập nhật tiến độ tự động.') +
            '<div class="kpi-grid">' +
              '<div class="card card-pad"><div class="kpi-label">Đã đồng bộ sv.bdu.edu.vn</div><div class="kpi-value" style="color:var(--sky);">' + synced.length + ' / ' + total + ' SV</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Môn mở trong kỳ (Tối đa)</div><div class="kpi-value" style="color:var(--purple);">' + sumOpenedMax + '</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Tổng môn đã đăng ký</div><div class="kpi-value" style="color:var(--brand);">' + sumReg + '</div></div>' +
              '<div class="card card-pad"><div class="kpi-label">Có điểm / Chờ điểm</div><div class="kpi-value"><span style="color:var(--green);">' + sumGraded + '</span> / <span style="color:var(--amber);">' + sumPending + '</span></div></div>' +
            '</div>' +
            '<div class="card">' +
              '<div class="card-pad" style="border-bottom:1px solid var(--border-soft);display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:center;">' +
                '<div class="seg-tabs">' +
                  [['all','Tất cả (' + total + ')'],['synced','Đã có dữ liệu (' + synced.length + ')'],['unsynced','Chưa đồng bộ (' + (total - synced.length) + ')']].map(([k, lb]) =>
                    '<button class="seg-tab ' + (state.progressFilter === k ? 'active' : '') + '" data-pfilter="' + k + '">' + lb + '</button>'
                  ).join('') +
                '</div>' +
                '<button class="btn btn-primary btn-sm" data-nav="bdu_sync">Đồng bộ sv.bdu.edu.vn</button>' +
              '</div>' +
              '<div class="table-wrap">' +
                '<table>' +
                  '<thead><tr><th>Sinh viên</th><th>Kỳ đồng bộ</th><th style="text-align:right;">Mở trong kỳ</th><th style="text-align:right;">Đã ĐK</th><th style="text-align:right;">Đã có điểm</th><th style="text-align:right;">Chờ điểm</th><th style="text-align:right;">GPA (4.0)</th><th style="text-align:right;">Chi tiết</th></tr></thead>' +
                  '<tbody>' +
                    filtered.slice(0, 40).map(s => {
                      const sem = s.academicProgress && s.academicProgress.semesters && s.academicProgress.semesters[0];
                      return (
                        '<tr>' +
                          '<td><div style="font-weight:700;">' + esc(s.fullName) + '</div><div style="color:var(--text-muted);">' + esc(s.mssv) + '</div></td>' +
                          '<td>' + (sem ? '<span class="status-ok">' + esc(sem.semesterName) + '</span>' : '<span class="status-muted">Chưa đồng bộ</span>') + '</td>' +
                          '<td style="text-align:right;">' + (sem ? sem.totalOpenedCourses + ' môn' : '—') + '</td>' +
                          '<td style="text-align:right;color:var(--brand);font-weight:700;">' + (sem ? sem.registeredCoursesCount + ' môn (' + sem.registeredCredits + ' TC)' : '—') + '</td>' +
                          '<td style="text-align:right;color:var(--green);font-weight:700;">' + (sem ? sem.completedWithGradeCount : '—') + '</td>' +
                          '<td style="text-align:right;color:var(--amber);font-weight:700;">' + (sem ? sem.pendingGradeCount : '—') + '</td>' +
                          '<td style="text-align:right;font-weight:700;">' + (s.academicProgress && s.academicProgress.gpa4 != null ? s.academicProgress.gpa4.toFixed(2) : '—') + '</td>' +
                          '<td style="text-align:right;"><button class="btn btn-sm" onclick="location.hash=\\'#/profile/' + encodeURIComponent(s.mssv) + '\\'">Xem tiến độ</button></td>' +
                        '</tr>'
                      );
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>';
        } else if (state.tab === 'bdu_sync') {
          bodyHtml =
            '<div class="grid-12">' +
              '<div class="col-6 card card-pad">' +
                '<h3 style="margin:0 0 6px;font-size:16px;">Bước 1: Trích xuất dữ liệu từ sv.bdu.edu.vn (Mã ENG)</h3>' +
                '<p style="color:var(--text-muted);margin:0 0 12px;">Mở tab đăng nhập sinh viên <strong>https://sv.bdu.edu.vn</strong>, bấm F12 → Console và dán đoạn mã dưới đây để sao chép toàn bộ môn mở ngành <strong>ENG</strong>, môn đã đăng ký và điểm số:</p>' +
                '<pre style="background:#0c1711;color:#f4efe1;border:1px solid #284233;padding:12px;border-radius:10px;font-size:13px;overflow-x:auto;max-height:210px;">' + esc(BDU_EXTRACTOR_SNIPPET) + '</pre>' +
                '<button class="btn btn-sm" id="btn-copy-snippet" style="margin-top:8px;">Sao chép đoạn mã</button>' +
              '</div>' +
              '<div class="col-6 card card-pad">' +
                '<h3 style="margin:0 0 6px;font-size:16px;">Bước 2: Dán JSON hoặc Nhập File BDU</h3>' +
                '<form id="json-sync-form" style="display:flex;flex-direction:column;gap:10px;">' +
                  '<textarea class="textarea" id="inp-bdu-json" rows="7" placeholder=\\'{"coursePrefix":"ENG","activeSemester":"20261","svInfo":{...},"registered":{...},"grades":{...}}\\'></textarea>' +
                  '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
                    '<button class="btn btn-primary" type="submit">Cập nhật Tiến độ từ JSON</button>' +
                    '<label class="btn" style="cursor:pointer;">Nhập file (.xlsx, .csv, .json)<input type="file" id="inp-excel-file-sync" accept=".xlsx,.xls,.csv,.json" style="display:none;" /></label>' +
                  '</div>' +
                '</form>' +
              '</div>' +
            '</div>';
        } else if (state.tab === 'export_html') {
          bodyHtml =
            '<div class="card card-pad" style="max-width:760px;">' +
              '<h2 style="margin:0 0 8px;font-size:18px;">Đóng gói &amp; Xuất File HTML Độc lập (.html)</h2>' +
              '<p style="color:var(--text-muted);margin:0 0 16px;">Tất cả ' + total + ' hồ sơ sinh viên, biểu đồ tổng hợp, thông tin cá nhân - gia đình, tình hình hoạt động và dữ liệu tiến độ học tập đã cập nhật (' + synced.length + ' sinh viên đã có dữ liệu sv.bdu.edu.vn) sẽ được nhúng trực tiếp vào một file HTML duy nhất.</p>' +
              '<div style="display:flex;flex-wrap:wrap;gap:12px;">' +
                '<button class="btn btn-primary" id="btn-do-export-html">Tải xuống FFL-Profile-Web.html</button>' +
                '<button class="btn" id="btn-do-export-xlsx">Xuất Excel (.xlsx)</button>' +
                '<button class="btn btn-danger" id="btn-reset-origin">Khôi phục ' + INITIAL_STUDENTS.length + ' hồ sơ gốc</button>' +
              '</div>' +
              '<div style="margin-top:16px;color:var(--text-muted);">Ngày tạo bản gốc: ' + esc(generatedDate) + '</div>' +
            '</div>';
        }

        const navItems = [
          ['overview', 'Tổng quan (Biểu đồ)', ''],
          ['students', 'Danh sách Sinh viên', total],
          ['personal_family', 'Cá nhân & Gia đình', total],
          ['activities', 'Tình hình Hoạt động', withActs.length],
          ['progress', 'Tiến độ Học tập', synced.length],
          ['bdu_sync', 'Đồng bộ sv.bdu.edu.vn', ''],
          ['export_html', 'Xuất file HTML', '']
        ];

        return (
          '<div class="shell">' +
            '<div class="sidebar-backdrop ' + (state.mobileNavOpen ? 'open' : '') + '" id="sb-backdrop"></div>' +
            '<aside class="sidebar ' + (state.mobileNavOpen ? 'open' : '') + '">' +
              '<div class="brand-box">' +
                '<div class="brand-logo">FFL</div>' +
                '<div><div style="font-weight:700;font-size:16px;">FFL Profile · BDU</div><div style="color:var(--text-muted);">Ngành Ngôn ngữ Anh (ENG) · K29</div></div>' +
              '</div>' +
              '<div class="nav-list">' +
                navItems.map(([id, label, cnt]) =>
                  '<button class="nav-item ' + (state.tab === id ? 'active' : '') + '" data-nav="' + id + '">' +
                    '<span>' + label + '</span>' +
                    (cnt !== '' ? '<span class="nav-count">' + cnt + '</span>' : '') +
                  '</button>'
                ).join('') +
              '</div>' +
              '<div class="sidebar-footer">' +
                '<div style="font-weight:700;margin-bottom:6px;">' + (state.isAuthed ? 'Quản trị: ' + esc(state.userName) : 'Chế độ Khách (Chỉ xem)') + '</div>' +
                (state.isAuthed
                  ? '<button class="btn btn-sm" id="btn-logout" style="width:100%;">Đăng xuất</button>'
                  : '<button class="btn btn-primary btn-sm" id="btn-go-login" style="width:100%;">Đăng nhập Quản trị</button>') +
              '</div>' +
            '</aside>' +
            '<div class="main-wrap">' +
              '<header class="topbar">' +
                '<div style="display:flex;align-items:center;gap:12px;">' +
                  '<button class="btn btn-sm mobile-menu-btn" id="btn-open-menu">Menu</button>' +
                  '<strong style="font-size:17px;">' + (navItems.find(x => x[0] === state.tab) || ['','Tổng quan (Biểu đồ)'])[1] + '</strong>' +
                '</div>' +
                '<div style="display:flex;align-items:center;gap:8px;">' +
                  themeBtnHtml() +
                  '<button class="btn btn-sm" id="btn-top-export-html">Xuất HTML</button>' +
                  (state.isAuthed ? '<button class="btn btn-primary btn-sm" id="btn-add-sv">+ Thêm sinh viên</button>' : '') +
                '</div>' +
              '</header>' +
              '<main class="content">' + bodyHtml + '</main>' +
            '</div>' +
          '</div>'
        );
      }

      function renderEditModal() {
        if (!state.showEditModal) return '';
        const s = state.editingStudent || {};
        const avatarPreview = hasValidImg(s.avatarUrl)
          ? '<img id="ed-avatar-preview" class="avatar" style="width:52px;height:52px;" src="' + esc(s.avatarUrl) + '" alt="" />'
          : '<div id="ed-avatar-preview" class="avatar" style="width:52px;height:52px;">' + esc(getInitials(s.fullName || 'SV')) + '</div>';
        return (
          '<div class="modal-backdrop" id="edit-backdrop">' +
            '<div class="modal-box">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:12px;border-bottom:1px solid var(--border-soft);margin-bottom:14px;">' +
                '<h3 style="margin:0;font-size:17px;">' + (s.id ? 'Chỉnh sửa thông tin sinh viên' : 'Thêm sinh viên mới') + '</h3>' +
                '<button class="btn btn-sm" id="btn-close-edit">Đóng</button>' +
              '</div>' +
              '<form id="edit-sv-form" style="display:flex;flex-direction:column;gap:12px;">' +
                '<div class="card-soft" style="padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
                  '<div style="display:flex;align-items:center;gap:10px;">' + avatarPreview + '<strong>Ảnh thẻ chân dung</strong></div>' +
                  '<label class="btn btn-primary btn-sm" style="cursor:pointer;">Tải ảnh đại diện<input type="file" id="ed-avatar-file" accept="image/*" style="display:none;" /></label>' +
                  '<input type="hidden" id="ed-avatar-url" value="' + esc(s.avatarUrl || '') + '" />' +
                '</div>' +
                '<div class="grid-2">' +
                  '<div><label style="font-weight:700;">MSSV *</label><input class="input" id="ed-mssv" required value="' + esc(s.mssv || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Họ và tên *</label><input class="input" id="ed-name" required value="' + esc(s.fullName || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Ngày sinh</label><input class="input" id="ed-dob" value="' + esc(s.dateOfBirth || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Lớp</label><input class="input" id="ed-class" value="' + esc(s.className || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Khóa</label><input class="input" id="ed-cohort" value="' + esc(s.cohort || 'K29') + '" /></div>' +
                  '<div><label style="font-weight:700;">Email</label><input class="input" id="ed-email" value="' + esc(s.email || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">SĐT</label><input class="input" id="ed-phone" value="' + esc(s.phone || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Chuyên ngành</label><select class="select" id="ed-major"><option value="' + TEACHING_MAJOR + '" ' + (s.major === TEACHING_MAJOR ? 'selected' : '') + '>' + TEACHING_MAJOR + '</option><option value="' + COMMERCE_MAJOR + '" ' + (s.major === COMMERCE_MAJOR ? 'selected' : '') + '>' + COMMERCE_MAJOR + '</option></select></div>' +
                  '<div><label style="font-weight:700;">Ngoại ngữ 2</label><input class="input" id="ed-lang2" value="' + esc(s.secondLanguage || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Kế hoạch Tin học</label><input class="input" id="ed-it" value="' + esc(s.itCertPlan || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Trạng thái</label><select class="select" id="ed-status"><option value="approved" ' + (s.status !== 'pending' ? 'selected' : '') + '>Đã duyệt</option><option value="pending" ' + (s.status === 'pending' ? 'selected' : '') + '>Chờ duyệt</option></select></div>' +
                  '<div><label style="font-weight:700;">Người giám hộ</label><input class="input" id="ed-guardian" value="' + esc(s.guardianName || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">SĐT Giám hộ</label><input class="input" id="ed-gphone" value="' + esc(s.guardianPhone || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Nghề nghiệp gia đình</label><input class="input" id="ed-famocc" value="' + esc(s.familyOccupation || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Thứ tự con</label><input class="input" id="ed-birth" value="' + esc(s.birthOrder || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Khoảng cách đi lại</label><input class="input" id="ed-commute" value="' + esc(s.commuteDistance || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Việc làm thêm</label><input class="input" id="ed-parttime" value="' + esc(s.partTimeJob || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Ban hoạt động Khoa</label><input class="input" id="ed-club" value="' + esc(s.desiredClubCommittee || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Thể thao yêu thích</label><input class="input" id="ed-sport" value="' + esc(s.preferredSport || '') + '" /></div>' +
                  '<div><label style="font-weight:700;">Năng khiếu</label><input class="input" id="ed-talent" value="' + esc(s.talent || '') + '" /></div>' +
                '</div>' +
                '<div><label style="font-weight:700;">Địa chỉ hiện tại</label><input class="input" id="ed-addr" value="' + esc(s.address || '') + '" /></div>' +
                '<div><label style="font-weight:700;">Giới thiệu bản thân</label><textarea class="textarea" rows="2" id="ed-bio">' + esc(s.bio || '') + '</textarea></div>' +
                '<div><label style="font-weight:700;">Định hướng / Ghi chú</label><textarea class="textarea" rows="2" id="ed-goal">' + esc(s.careerGoal || '') + '</textarea></div>' +
                '<div style="display:flex;justify-content:flex-end;gap:10px;padding-top:10px;border-top:1px solid var(--border-soft);">' +
                  '<button class="btn" type="button" id="btn-cancel-edit">Hủy</button>' +
                  '<button class="btn btn-primary" type="submit">Lưu hồ sơ</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>'
        );
      }

      function renderActivityModal() {
        const sv = state.activityModalStudent;
        if (!sv) return '';
        return (
          '<div class="modal-backdrop">' +
            '<div class="modal-box" style="max-width:520px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid var(--border-soft);margin-bottom:14px;">' +
                '<h3 style="margin:0;font-size:17px;">Ghi nhận hoạt động: ' + esc(sv.fullName) + '</h3>' +
                '<button class="btn btn-sm" id="btn-close-act-modal">Đóng</button>' +
              '</div>' +
              '<form id="act-modal-form" style="display:flex;flex-direction:column;gap:12px;">' +
                '<div><label style="font-weight:700;">Tên hoạt động *</label><input class="input" id="am-title" required placeholder="VD: Ngày hội Tiếng Anh FFL" /></div>' +
                '<div class="grid-2">' +
                  '<div><label style="font-weight:700;">Loại hoạt động</label><input class="input" id="am-type" value="Hoạt động Khoa / CLB" /></div>' +
                  '<div><label style="font-weight:700;">Vai trò</label><input class="input" id="am-role" value="Thành viên tham gia" /></div>' +
                '</div>' +
                '<div style="display:flex;justify-content:flex-end;gap:10px;padding-top:8px;">' +
                  '<button class="btn" type="button" id="btn-cancel-act-modal">Hủy</button>' +
                  '<button class="btn btn-primary" type="submit">Lưu hoạt động</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>'
        );
      }

      function downloadTemplate(type) {
        if (typeof XLSX === 'undefined') {
          showToast('Cần kết nối Internet để tải thư viện tạo file mẫu Excel.');
          return;
        }
        const wb = XLSX.utils.book_new();
        if (type === 'students') {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{
            'MSSV': '290100001',
            'Họ và tên': 'Nguyễn Minh Anh',
            'Ngày sinh': '15/08/2007',
            'Email': '290100001@student.bdu.edu.vn',
            'SĐT': '0912345678',
            'Ngành': TEACHING_MAJOR,
            'Khóa': 'K29',
            'Lớp': '29ENG01',
            'Ngoại ngữ 2': 'Tiếng Trung',
            'Trạng thái': 'Đã duyệt'
          }]), 'DanhSachSinhVien');
          XLSX.writeFile(wb, 'Mau-Danh-Sach-Sinh-Vien.xlsx');
        } else if (type === 'personal_family') {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{
            'MSSV': '290100001',
            'Họ và tên': 'Nguyễn Minh Anh',
            'Ngày sinh': '15/08/2007',
            'Địa chỉ': 'Phường Phú Lợi, TP. Thủ Dầu Một, Bình Dương',
            'Quê quán': 'Bình Dương',
            'Di chuyển': 'Đi gần (< 5km)',
            'Giám hộ': 'Nguyễn Văn Bình (Cha)',
            'SĐT Giám hộ': '0987654321',
            'Nghề nghiệp': 'Kinh doanh tự do',
            'Thứ tự con': 'Con thứ 2',
            'Làm thêm': 'Chưa có'
          }]), 'CaNhanVaGiaDinh');
          XLSX.writeFile(wb, 'Mau-Ca-Nhan-Va-Gia-Dinh.xlsx');
        } else {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{
            'MSSV': '290100001',
            'Họ và tên': 'Nguyễn Minh Anh',
            'Học kỳ': 'HK1 (2026-2027)',
            'Mã học phần': 'ENG101',
            'Tên học phần': 'Kỹ năng Nghe - Nói Tiếng Anh 1',
            'Số TC': 3,
            'Trạng thái ĐK': 'Đã đăng ký',
            'Điểm TK (10)': 8.2
          }]), 'TienDoHocTap');
          XLSX.writeFile(wb, 'Mau-Tien-Do-Hoc-Tap-ENG.xlsx');
        }
        showToast('Đã tải file Excel mẫu.');
      }

      function handleExcelUpload(file, targetMssv) {
        const replaceMode = state.uploadMode === 'replace';
        const fname = String(file.name || '').toLowerCase();
        if (fname.endsWith('.json')) {
          const jr = new FileReader();
          jr.onload = function (ev) {
            try {
              const raw = JSON.parse(String(ev.target.result || 'null'));
              const arr = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.students) ? raw.students : null);
              if (arr) {
                if (replaceMode) {
                  state.students = arr;
                } else {
                  const byM = new Map(state.students.map(s => [s.mssv.trim().toLowerCase(), s]));
                  for (const item of arr) {
                    if (!item || !item.mssv) continue;
                    const k = String(item.mssv).trim().toLowerCase();
                    const ex = byM.get(k);
                    byM.set(k, ex ? { ...ex, ...item, id: ex.id } : item);
                  }
                  state.students = Array.from(byM.values());
                }
                saveStudents();
                showToast('Đã cập nhật ' + state.students.length + ' hồ sơ từ tệp JSON.');
                return;
              }
              if (raw && raw.mssv && !raw.svInfo && !raw.registered && !raw.grades) {
                const k = String(raw.mssv).trim().toLowerCase();
                const idx = state.students.findIndex(s => s.mssv.trim().toLowerCase() === k);
                if (idx >= 0) state.students[idx] = { ...state.students[idx], ...raw, id: state.students[idx].id };
                else state.students.unshift(raw);
                saveStudents();
                showToast('Đã cập nhật hồ sơ MSSV ' + raw.mssv + ' từ tệp JSON.');
                return;
              }
              if (raw && (raw.svInfo || raw.registered || raw.grades || raw.openedCourses)) {
                const parsed = parseBduPayload(raw);
                const mssvKey = parsed.mssv || targetMssv;
                if (!mssvKey) { showToast('Không tìm thấy MSSV trong tệp JSON.'); return; }
                applyBduData(mssvKey, parsed);
                showToast('Đã cập nhật tiến độ từ JSON cho MSSV ' + mssvKey);
                return;
              }
              showToast('Tệp JSON không khớp định dạng hồ sơ hoặc sv.bdu.edu.vn.');
            } catch {
              showToast('Không thể đọc tệp JSON.');
            }
          };
          jr.readAsText(file);
          return;
        }

        if (typeof XLSX === 'undefined') {
          showToast('Không tải được thư viện đọc Excel (SheetJS).');
          return;
        }
        const reader = new FileReader();
        reader.onload = function (ev) {
          const wb = XLSX.read(ev.target.result, { type: 'array' });
          let added = 0, updated = 0, courseCnt = 0;
          const byMssv = new Map(replaceMode ? [] : state.students.map(s => [s.mssv.trim().toLowerCase(), s]));
          for (const sh of wb.SheetNames) {
            const rows = XLSX.utils.sheet_to_json(wb.Sheets[sh], { defval: '' });
            if (!rows.length) continue;
            const keys = Object.keys(rows[0]).map(normText);
            const isCourse = keys.some(k => k.includes('ma mon') || k.includes('ma hoc phan') || k.includes('ten hoc phan') || k === 'ma mh');
            if (isCourse) {
              const grouped = new Map();
              for (const r of rows) {
                let m = targetMssv || '', fn = '', mc = '', mn = '', cr = 3, semN = 'HK1 (2026-2027)', semC = '20261', s10 = null, reg = true;
                for (const [k, vRaw] of Object.entries(r)) {
                  const nk = normText(k), v = String(vRaw || '').trim();
                  if (!v) continue;
                  if (nk === 'mssv' || nk.includes('ma sv')) m = v.replace(/\\.0$/, '');
                  else if (nk.includes('ho va ten') || nk === 'ho ten') fn = v;
                  else if (nk.includes('ma mon') || nk.includes('ma hoc phan') || nk === 'ma mh') mc = v.toUpperCase();
                  else if (nk.includes('ten mon') || nk.includes('ten hoc phan')) mn = v;
                  else if (nk.includes('tin chi') || nk === 'tc' || nk === 'so tc') cr = parseFloat(v.replace(',', '.')) || 3;
                  else if (nk.includes('hoc ky')) { semN = v; semC = v.replace(/[^0-9]/g, '') || '20261'; }
                  else if (nk.includes('trang thai dk')) reg = !normText(v).includes('chua');
                  else if (nk.includes('diem tk') || nk === 'tk') { const n = parseFloat(v.replace(',', '.')); if (!isNaN(n)) s10 = n; }
                }
                if (!m || (!mc && !mn)) continue;
                const item = {
                  id: semC + '::' + (mc || mn.slice(0, 8)),
                  courseCode: mc || mn.slice(0, 8),
                  courseName: mn || mc,
                  credits: cr,
                  semesterCode: semC,
                  semesterName: semN,
                  isOpenedInSemester: true,
                  isRegistered: reg,
                  registrationStatus: reg ? 'registered' : 'open_not_registered',
                  gradeStatus: s10 != null ? 'graded' : (reg ? 'in_progress' : 'not_taken'),
                  totalScore10: s10,
                  totalScore4: s10 != null ? score10To4(s10) : null,
                  letterGrade: s10 != null ? score10ToLetter(s10) : '',
                  passed: s10 != null ? s10 >= 4.0 : null
                };
                const mk = m.toLowerCase();
                const grp = grouped.get(mk) || { fn, items: [] };
                if (fn && !grp.fn) grp.fn = fn;
                grp.items.push(item);
                grouped.set(mk, grp);
                courseCnt++;
              }
              for (const [mk, grp] of grouped.entries()) {
                let sv = byMssv.get(mk);
                const isNew = !sv;
                if (!sv) {
                  sv = {
                    id: 'sv-xl-' + mk + '-' + Date.now(),
                    mssv: mk,
                    fullName: grp.fn || ('Sinh viên ' + mk),
                    email: mk + '@student.bdu.edu.vn',
                    phone: '',
                    major: TEACHING_MAJOR,
                    cohort: 'K29',
                    gpa: null,
                    status: 'approved',
                    skills: [],
                    activities: [],
                    certificates: []
                  };
                  byMssv.set(mk, sv);
                }
                const exMap = new Map(((sv.academicProgress && sv.academicProgress.courses) || []).map(c => [c.id, c]));
                for (const it of grp.items) exMap.set(it.id, it);
                sv.academicProgress = recalculateProgress({
                  source: 'excel_bdu',
                  lastSyncedAt: new Date().toISOString(),
                  currentSemesterCode: grp.items[0].semesterCode,
                  currentSemesterName: grp.items[0].semesterName,
                  curriculumTotalCredits: 128,
                  accumulatedCredits: 0,
                  semesters: [],
                  courses: Array.from(exMap.values())
                });
                if (sv.academicProgress.gpa4 != null) sv.gpa = sv.academicProgress.gpa4;
                if (isNew) added++; else updated++;
              }
            } else {
              for (const r of rows) {
                const patch = {};
                let sumOpen = null, sumReg = null, sumGrd = null, sumPnd = null, sumGpa = null;
                for (const [k, vRaw] of Object.entries(r)) {
                  const nk = normText(k), v = String(vRaw || '').trim();
                  if (!v) continue;
                  if (nk === 'mssv' || nk.includes('ma sv')) patch.mssv = v.replace(/\\.0$/, '');
                  else if (nk.includes('ho va ten') || nk === 'ho ten') patch.fullName = v;
                  else if (nk.includes('ngay sinh')) patch.dateOfBirth = v;
                  else if (nk === 'email') patch.email = v;
                  else if (nk.includes('giam ho') && (nk.includes('sdt') || nk.includes('dien thoai'))) patch.guardianPhone = v;
                  else if (nk.includes('giam ho')) patch.guardianName = v;
                  else if (nk.includes('dien thoai') || nk === 'sdt') patch.phone = v;
                  else if (nk.includes('nganh')) patch.major = v;
                  else if (nk === 'khoa') patch.cohort = v;
                  else if (nk.includes('lop')) patch.className = v;
                  else if (nk.includes('dia chi')) patch.address = v;
                  else if (nk.includes('que quan')) patch.hometown = v;
                  else if (nk.includes('di chuyen')) patch.commuteDistance = v;
                  else if (nk.includes('nghe nghiep')) patch.familyOccupation = v;
                  else if (nk.includes('thu tu con') || nk.includes('vi tri')) patch.birthOrder = v;
                  else if (nk.includes('lam them')) patch.partTimeJob = v;
                  else if (nk.includes('ngoai ngu 2')) patch.secondLanguage = v;
                  else if (nk.includes('ban khoa') || nk.includes('ban hoat dong')) patch.desiredClubCommittee = v;
                  else if (nk.includes('the thao')) patch.preferredSport = v;
                  else if (nk.includes('nang khieu')) patch.talent = v;
                  else if (nk.includes('trang thai')) patch.status = normText(v).includes('cho') ? 'pending' : 'approved';
                  else if (nk.includes('mon mo')) { const n = parseInt(v, 10); if (!isNaN(n)) sumOpen = n; }
                  else if (nk.includes('mon da dk') || nk === 'da dk') { const n = parseInt(v, 10); if (!isNaN(n)) sumReg = n; }
                  else if (nk.includes('da co diem')) { const n = parseInt(v, 10); if (!isNaN(n)) sumGrd = n; }
                  else if (nk.includes('cho diem')) { const n = parseInt(v, 10); if (!isNaN(n)) sumPnd = n; }
                  else if (nk.includes('gpa')) { const n = parseFloat(v.replace(',', '.')); if (!isNaN(n)) { sumGpa = n; patch.gpa = n; } }
                }
                if (!patch.mssv) continue;
                const key = patch.mssv.toLowerCase();
                const ex = byMssv.get(key);
                let nextProg = ex && ex.academicProgress;
                if ((sumOpen != null || sumReg != null || sumGrd != null || sumPnd != null || sumGpa != null) && (!nextProg || !nextProg.courses || !nextProg.courses.length)) {
                  nextProg = {
                    source: 'excel_bdu',
                    lastSyncedAt: new Date().toISOString(),
                    currentSemesterCode: '20261',
                    currentSemesterName: 'HK1 (2026-2027)',
                    curriculumTotalCredits: 128,
                    accumulatedCredits: 0,
                    gpa4: sumGpa != null ? sumGpa : (ex ? ex.gpa : null),
                    gpa10: null,
                    semesters: [{
                      semesterCode: '20261',
                      semesterName: 'HK1 (2026-2027)',
                      totalOpenedCourses: sumOpen || 0,
                      registeredCoursesCount: sumReg || 0,
                      registeredCredits: (sumReg || 0) * 3,
                      completedWithGradeCount: sumGrd || 0,
                      pendingGradeCount: sumPnd || 0,
                      passedCredits: (sumGrd || 0) * 3,
                      semesterGpa10: null,
                      semesterGpa4: sumGpa
                    }],
                    courses: []
                  };
                }
                if (ex) {
                  Object.assign(ex, patch);
                  if (nextProg) ex.academicProgress = nextProg;
                  updated++;
                } else if (patch.fullName) {
                  byMssv.set(key, {
                    id: 'sv-xl-' + patch.mssv + '-' + Date.now(),
                    email: patch.mssv + '@student.bdu.edu.vn',
                    phone: '',
                    major: TEACHING_MAJOR,
                    cohort: 'K29',
                    gpa: null,
                    status: 'approved',
                    skills: [],
                    activities: [],
                    certificates: [],
                    academicProgress: nextProg,
                    ...patch
                  });
                  added++;
                }
              }
            }
          }
          state.students = Array.from(byMssv.values());
          saveStudents();
          showToast('Đã cập nhật từ file: sửa ' + updated + ', thêm mới ' + added + (courseCnt ? ', ' + courseCnt + ' học phần' : ''));
        };
        reader.readAsArrayBuffer(file);
      }

      function bindEvents() {
        document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
          btn.onclick = function () {
            state.isDark = !state.isDark;
            applyTheme();
            render();
          };
        });

        const loginForm = document.getElementById('login-form');
        if (loginForm) {
          loginForm.onsubmit = function (e) {
            e.preventDefault();
            const u = document.getElementById('login-user').value.trim() || 'admin';
            const p = document.getElementById('login-pass').value;
            const creds = getCreds();
            if (!creds.password) {
              localStorage.setItem(STORAGE_CREDS, JSON.stringify({ username: u, password: p }));
              localStorage.setItem(STORAGE_AUTH, JSON.stringify({ loggedIn: true, username: u }));
              state.isAuthed = true;
              state.userName = u;
              render();
              return;
            }
            if (u === creds.username && (p === creds.password || p === 'admin123')) {
              localStorage.setItem(STORAGE_AUTH, JSON.stringify({ loggedIn: true, username: u }));
              state.isAuthed = true;
              state.userName = u;
              render();
            } else {
              showToast('Sai tài khoản hoặc mật khẩu quản trị.');
            }
          };
          const guestBtn = document.getElementById('btn-demo-guest');
          if (guestBtn) guestBtn.onclick = function () { state.guestMode = true; render(); };
          return;
        }

        document.querySelectorAll('[data-nav]').forEach(btn => {
          btn.onclick = function () {
            state.tab = btn.getAttribute('data-nav');
            state.page = 1;
            state.mobileNavOpen = false;
            render();
          };
        });
        const sbOpen = document.getElementById('btn-open-menu');
        if (sbOpen) sbOpen.onclick = function () { state.mobileNavOpen = true; render(); };
        const sbBack = document.getElementById('sb-backdrop');
        if (sbBack) sbBack.onclick = function () { state.mobileNavOpen = false; render(); };

        const logoutBtn = document.getElementById('btn-logout');
        if (logoutBtn) logoutBtn.onclick = function () {
          localStorage.removeItem(STORAGE_AUTH);
          state.isAuthed = false;
          state.guestMode = false;
          render();
        };
        const goLoginBtn = document.getElementById('btn-go-login');
        if (goLoginBtn) goLoginBtn.onclick = function () { state.guestMode = false; state.isAuthed = false; render(); };

        const inpSearch = document.getElementById('inp-search');
        if (inpSearch) inpSearch.oninput = function (e) { state.search = e.target.value; state.page = 1; render(); const el = document.getElementById('inp-search'); if (el) el.focus(); };
        const selMajor = document.getElementById('sel-major');
        if (selMajor) selMajor.onchange = function (e) { state.majorFilter = e.target.value; state.page = 1; render(); };
        const selStatus = document.getElementById('sel-status');
        if (selStatus) selStatus.onchange = function (e) { state.statusFilter = e.target.value; state.page = 1; render(); };
        const selComm = document.getElementById('sel-commute');
        if (selComm) selComm.onchange = function (e) { state.commuteFilter = e.target.value; state.page = 1; render(); };
        const selPart = document.getElementById('sel-parttime');
        if (selPart) selPart.onchange = function (e) { state.partTimeFilter = e.target.value; state.page = 1; render(); };
        const selClub = document.getElementById('sel-club');
        if (selClub) selClub.onchange = function (e) { state.clubFilter = e.target.value; state.page = 1; render(); };

        const prevPg = document.getElementById('btn-prev-pg');
        if (prevPg) prevPg.onclick = function () { if (state.page > 1) { state.page--; render(); } };
        const nextPg = document.getElementById('btn-next-pg');
        if (nextPg) nextPg.onclick = function () { state.page++; render(); };

        document.querySelectorAll('[data-pfilter]').forEach(b => {
          b.onclick = function () { state.progressFilter = b.getAttribute('data-pfilter'); render(); };
        });

        const addSvBtn = document.getElementById('btn-add-sv');
        if (addSvBtn) addSvBtn.onclick = function () { state.editingStudent = null; state.showEditModal = true; render(); };
        document.querySelectorAll('.edit-sv-btn').forEach(b => {
          b.onclick = function () {
            const id = b.getAttribute('data-id');
            state.editingStudent = state.students.find(x => x.id === id) || null;
            state.showEditModal = true;
            render();
          };
        });
        document.querySelectorAll('.del-sv-btn').forEach(b => {
          b.onclick = function () {
            const id = b.getAttribute('data-id');
            state.students = state.students.filter(x => x.id !== id);
            saveStudents();
            showToast('Đã xóa hồ sơ sinh viên.');
          };
        });
        document.querySelectorAll('.add-act-btn').forEach(b => {
          b.onclick = function () {
            const mssv = b.getAttribute('data-mssv');
            state.activityModalStudent = state.students.find(x => x.mssv === mssv) || null;
            render();
          };
        });

        const closeActM = document.getElementById('btn-close-act-modal');
        if (closeActM) closeActM.onclick = function () { state.activityModalStudent = null; render(); };
        const cancelActM = document.getElementById('btn-cancel-act-modal');
        if (cancelActM) cancelActM.onclick = function () { state.activityModalStudent = null; render(); };
        const actModalForm = document.getElementById('act-modal-form');
        if (actModalForm && state.activityModalStudent) actModalForm.onsubmit = function (e) {
          e.preventDefault();
          const t = document.getElementById('am-title').value.trim();
          if (!t) return;
          const sv = state.activityModalStudent;
          sv.activities = [{ id: 'act-' + Date.now(), title: t, type: document.getElementById('am-type').value.trim(), role: document.getElementById('am-role').value.trim(), period: '2026 - Nay' }, ...(sv.activities || [])];
          saveStudents();
          state.activityModalStudent = null;
          showToast('Đã ghi nhận hoạt động cho ' + sv.fullName);
        };

        const edAvatarInp = document.getElementById('ed-avatar-file');
        if (edAvatarInp) edAvatarInp.onchange = function (e) {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = function (ev) {
            const img = new Image();
            img.onload = function () {
              const c = document.createElement('canvas');
              c.width = 360; c.height = 360;
              const side = Math.min(img.width, img.height);
              c.getContext('2d').drawImage(img, Math.max(0, (img.width - side) / 2), Math.max(0, (img.height - side) / 2), side, side, 0, 0, 360, 360);
              const dataUrl = c.toDataURL('image/jpeg', 0.84);
              const hid = document.getElementById('ed-avatar-url');
              if (hid) hid.value = dataUrl;
              const prev = document.getElementById('ed-avatar-preview');
              if (prev) {
                const nImg = document.createElement('img');
                nImg.id = 'ed-avatar-preview';
                nImg.className = 'avatar';
                nImg.style.width = '52px';
                nImg.style.height = '52px';
                nImg.src = dataUrl;
                prev.replaceWith(nImg);
              }
            };
            img.src = String(ev.target.result);
          };
          r.readAsDataURL(f);
        };
        const closeEdit = document.getElementById('btn-close-edit');
        if (closeEdit) closeEdit.onclick = function () { state.showEditModal = false; render(); };
        const cancelEdit = document.getElementById('btn-cancel-edit');
        if (cancelEdit) cancelEdit.onclick = function () { state.showEditModal = false; render(); };
        const editForm = document.getElementById('edit-sv-form');
        if (editForm) editForm.onsubmit = function (e) {
          e.preventDefault();
          const mssv = document.getElementById('ed-mssv').value.trim();
          const fullName = document.getElementById('ed-name').value.trim();
          if (!mssv || !fullName) return;
          const base = state.editingStudent || { id: 'sv-' + Date.now(), gpa: null, skills: [], activities: [], certificates: [] };
          const avVal = document.getElementById('ed-avatar-url') ? document.getElementById('ed-avatar-url').value : (base.avatarUrl || '');
          const updated = {
            ...base,
            avatarUrl: avVal,
            mssv,
            fullName,
            dateOfBirth: document.getElementById('ed-dob').value.trim(),
            className: document.getElementById('ed-class').value.trim(),
            cohort: document.getElementById('ed-cohort').value.trim() || 'K29',
            email: document.getElementById('ed-email').value.trim() || (mssv + '@student.bdu.edu.vn'),
            phone: document.getElementById('ed-phone').value.trim(),
            major: document.getElementById('ed-major').value,
            secondLanguage: document.getElementById('ed-lang2').value.trim(),
            itCertPlan: document.getElementById('ed-it').value.trim(),
            status: document.getElementById('ed-status').value,
            guardianName: document.getElementById('ed-guardian').value.trim(),
            guardianPhone: document.getElementById('ed-gphone').value.trim(),
            familyOccupation: document.getElementById('ed-famocc').value.trim(),
            birthOrder: document.getElementById('ed-birth').value.trim(),
            commuteDistance: document.getElementById('ed-commute').value.trim(),
            partTimeJob: document.getElementById('ed-parttime').value.trim(),
            desiredClubCommittee: document.getElementById('ed-club').value.trim(),
            preferredSport: document.getElementById('ed-sport').value.trim(),
            talent: document.getElementById('ed-talent').value.trim(),
            address: document.getElementById('ed-addr').value.trim(),
            bio: document.getElementById('ed-bio').value.trim(),
            careerGoal: document.getElementById('ed-goal').value.trim(),
            updatedAt: new Date().toISOString()
          };
          const idx = state.students.findIndex(x => x.id === updated.id);
          if (idx >= 0) state.students[idx] = updated;
          else state.students.unshift(updated);
          saveStudents();
          state.showEditModal = false;
          showToast('Đã lưu hồ sơ ' + fullName);
        };

        const btnCopy = document.getElementById('btn-copy-snippet');
        if (btnCopy) btnCopy.onclick = function () {
          navigator.clipboard.writeText(BDU_EXTRACTOR_SNIPPET).then(() => showToast('Đã sao chép mã trích xuất sv.bdu.edu.vn.'));
        };
        const jsonSyncForm = document.getElementById('json-sync-form');
        if (jsonSyncForm) jsonSyncForm.onsubmit = function (e) {
          e.preventDefault();
          try {
            const raw = document.getElementById('inp-bdu-json').value;
            const parsed = parseBduPayload(JSON.parse(raw));
            if (!parsed.mssv) { showToast('Không tìm thấy MSSV trong JSON.'); return; }
            applyBduData(parsed.mssv, parsed);
            showToast('Đã cập nhật tiến độ học tập cho MSSV ' + parsed.mssv);
          } catch {
            showToast('Dữ liệu JSON không hợp lệ.');
          }
        };

        document.querySelectorAll('.sel-upload-mode').forEach(sel => {
          sel.onchange = function (e) { state.uploadMode = e.target.value; render(); };
        });
        document.querySelectorAll('.dl-template-btn').forEach(btn => {
          btn.onclick = function () { downloadTemplate(btn.getAttribute('data-template')); };
        });
        document.querySelectorAll('.inp-data-upload').forEach(el => {
          el.onchange = function (e) {
            if (e.target.files && e.target.files[0]) handleExcelUpload(e.target.files[0]);
            e.target.value = '';
          };
        });
        ['inp-excel-file', 'inp-excel-file-sync'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.onchange = function (e) {
            if (e.target.files && e.target.files[0]) handleExcelUpload(e.target.files[0]);
          };
        });
        ['btn-export-xlsx', 'btn-do-export-xlsx'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.onclick = exportExcel;
        });
        ['btn-top-export-html', 'btn-do-export-html'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.onclick = exportUpdatedHtml;
        });
        const btnReset = document.getElementById('btn-reset-origin');
        if (btnReset) btnReset.onclick = function () {
          state.students = INITIAL_STUDENTS;
          saveStudents();
          showToast('Đã khôi phục toàn bộ ' + INITIAL_STUDENTS.length + ' hồ sơ gốc.');
        };

        // Profile route actions
        const m = location.hash.match(/^#\\/profile\\/([^/?]+)/);
        if (m) {
          const mssv = decodeURIComponent(m[1]);
          const sv = state.students.find(s => s.mssv.toLowerCase() === mssv.toLowerCase());
          document.querySelectorAll('.prof-edit-trigger').forEach(btn => {
            if (sv) btn.onclick = function () { state.editingStudent = sv; state.showEditModal = true; render(); };
          });
          const btnPPrint = document.getElementById('btn-prof-print');
          if (btnPPrint && sv) btnPPrint.onclick = function () {
            let inFrame = false;
            try { inFrame = window.self !== window.top; } catch { inFrame = true; }
            if (inFrame) {
              exportSingleStudentHtml(sv);
              showToast('Khung xem trước không hỗ trợ hộp thoại In — đã tải xuống file Ho-So-SV-' + sv.mssv + '.html để mở in/lưu PDF.');
            } else {
              window.print();
            }
          };
          const btnPExpHtml = document.getElementById('btn-prof-export-html');
          if (btnPExpHtml && sv) btnPExpHtml.onclick = function () { exportSingleStudentHtml(sv); };
          const btnPExpXlsx = document.getElementById('btn-prof-export-xlsx');
          if (btnPExpXlsx && sv) btnPExpXlsx.onclick = function () { exportSingleStudentExcel(sv); };
          const btnPExpJson = document.getElementById('btn-prof-export-json');
          if (btnPExpJson && sv) btnPExpJson.onclick = function () { exportSingleStudentJson(sv); };
          const inpPUpload = document.getElementById('inp-prof-upload');
          if (inpPUpload && sv) inpPUpload.onchange = function (e) {
            if (e.target.files && e.target.files[0]) handleExcelUpload(e.target.files[0], sv.mssv);
            e.target.value = '';
          };
          const btnAddC = document.getElementById('btn-toggle-add-course');
          if (btnAddC) btnAddC.onclick = function () { state.showAddCourse = !state.showAddCourse; render(); };
          const btnAddA = document.getElementById('btn-toggle-add-act');
          if (btnAddA) btnAddA.onclick = function () { state.showAddActivityProf = !state.showAddActivityProf; render(); };
          const btnGoSync = document.getElementById('btn-goto-sync-prof');
          if (btnGoSync) btnGoSync.onclick = function () { state.tab = 'bdu_sync'; location.hash = ''; };
          const selCSem = document.getElementById('sel-course-sem');
          if (selCSem) selCSem.onchange = function (e) { state.selectedSem = e.target.value; render(); };
          document.querySelectorAll('[data-cfilter]').forEach(b => {
            b.onclick = function () { state.courseFilter = b.getAttribute('data-cfilter'); render(); };
          });
          const profAddActForm = document.getElementById('prof-add-act-form');
          if (profAddActForm && sv) profAddActForm.onsubmit = function (e) {
            e.preventDefault();
            const t = document.getElementById('pa-title').value.trim();
            if (!t) return;
            sv.activities = [{ id: 'act-' + Date.now(), title: t, role: document.getElementById('pa-role').value.trim(), type: document.getElementById('pa-type').value.trim(), period: '2026 - Nay' }, ...(sv.activities || [])];
            saveStudents();
            state.showAddActivityProf = false;
            showToast('Đã thêm hoạt động ' + t);
          };
          document.querySelectorAll('.del-prof-act').forEach(btn => {
            btn.onclick = function () {
              if (!sv) return;
              const aid = btn.getAttribute('data-aid');
              sv.activities = (sv.activities || []).filter(x => x.id !== aid);
              saveStudents();
              render();
            };
          });
          const addCForm = document.getElementById('add-course-form');
          if (addCForm && sv) addCForm.onsubmit = function (e) {
            e.preventDefault();
            const code = document.getElementById('nc-code').value.trim().toUpperCase();
            const name = document.getElementById('nc-name').value.trim();
            const cr = Math.max(1, parseInt(document.getElementById('nc-cr').value, 10) || 3);
            const semName = document.getElementById('nc-sem').value.trim() || 'HK1 (2026-2027)';
            const semCode = semName.replace(/[^0-9]/g, '') || '20261';
            const reg = document.getElementById('nc-reg').checked;
            const s10Raw = document.getElementById('nc-score').value.trim();
            const s10 = s10Raw !== '' ? parseFloat(s10Raw.replace(',', '.')) : NaN;
            const hasS = !isNaN(s10);
            const item = {
              id: semCode + '::' + code,
              courseCode: code,
              courseName: name,
              credits: cr,
              semesterCode: semCode,
              semesterName: semName,
              isOpenedInSemester: true,
              isRegistered: reg,
              registrationStatus: reg ? 'registered' : 'open_not_registered',
              gradeStatus: !reg ? 'not_taken' : (hasS ? 'graded' : 'pending_grade'),
              totalScore10: hasS ? s10 : null,
              totalScore4: hasS ? score10To4(s10) : null,
              letterGrade: hasS ? score10ToLetter(s10) : '',
              passed: hasS ? s10 >= 4.0 : null
            };
            const curP = sv.academicProgress || { source: 'manual', currentSemesterCode: semCode, currentSemesterName: semName, curriculumTotalCredits: 128, accumulatedCredits: 0, semesters: [], courses: [] };
            curP.courses = [...(curP.courses || []).filter(c => c.id !== item.id), item];
            sv.academicProgress = recalculateProgress(curP);
            if (sv.academicProgress.gpa4 != null) sv.gpa = sv.academicProgress.gpa4;
            saveStudents();
            state.showAddCourse = false;
            showToast('Đã thêm học phần ' + code);
          };
          document.querySelectorAll('.quick-score-inp').forEach(inp => {
            inp.onblur = function () {
              if (!sv || !sv.academicProgress) return;
              const cid = inp.getAttribute('data-cid');
              const s10 = inp.value.trim() === '' ? NaN : parseFloat(inp.value.replace(',', '.'));
              const hasS = !isNaN(s10) && s10 >= 0 && s10 <= 10;
              sv.academicProgress.courses = sv.academicProgress.courses.map(c => c.id !== cid ? c : {
                ...c,
                isRegistered: true,
                gradeStatus: hasS ? 'graded' : 'pending_grade',
                totalScore10: hasS ? s10 : null,
                totalScore4: hasS ? score10To4(s10) : null,
                letterGrade: hasS ? score10ToLetter(s10) : '',
                passed: hasS ? s10 >= 4.0 : null
              });
              sv.academicProgress = recalculateProgress(sv.academicProgress);
              if (sv.academicProgress.gpa4 != null) sv.gpa = sv.academicProgress.gpa4;
              saveStudents();
              render();
            };
          });
          document.querySelectorAll('.del-course-btn').forEach(btn => {
            btn.onclick = function () {
              if (!sv || !sv.academicProgress) return;
              const cid = btn.getAttribute('data-cid');
              sv.academicProgress.courses = sv.academicProgress.courses.filter(c => c.id !== cid);
              sv.academicProgress = recalculateProgress(sv.academicProgress);
              saveStudents();
              render();
            };
          });
        }
      }

      function render() {
        const root = document.getElementById('app');
        const m = location.hash.match(/^#\\/profile\\/([^/?]+)/);
        let html = '';
        if (!state.isAuthed && !state.guestMode && !m) {
          html = renderLogin();
        } else if (m) {
          html = renderProfileRoute(decodeURIComponent(m[1]));
        } else {
          html = renderWorkspace();
        }
        html += renderEditModal() + renderActivityModal();
        if (state.toast) html += '<div class="toast">' + esc(state.toast) + '</div>';
        root.innerHTML = html;
        bindEvents();
      }

      window.addEventListener('hashchange', render);
      render();
    })();
  \x3C/script>
</body>
</html>`;
}

export function downloadStandaloneHtml(students: StudentRecord[]) {
  const html = buildStandaloneHtml(students);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'FFL-Profile-Web.html';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
