import * as XLSX from 'xlsx';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { StudentRecord } from '../types/student';
import { formatBirthOrder, getInitials, hasValidImage } from './studentHelpers';

function esc(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportSingleStudentExcel(student: StudentRecord) {
  const prog = student.academicProgress;
  const sem = prog?.semesters?.[0];

  const infoRow = [
    {
      MSSV: student.mssv,
      'Họ và tên': student.fullName,
      'Ngày sinh': student.dateOfBirth || '',
      'Lớp sinh hoạt': student.className || '',
      Khóa: student.cohort || 'K29',
      'Chuyên ngành': student.major || '',
      Email: student.email || '',
      'Số điện thoại': student.phone || '',
      'Địa chỉ hiện tại': student.address || '',
      'Quê quán': student.hometown || '',
      'Di chuyển đi học': student.commuteDistance || '',
      'Người giám hộ': student.guardianName || '',
      'SĐT Giám hộ': student.guardianPhone || '',
      'Nghề nghiệp gia đình': student.familyOccupation || '',
      'Thứ tự con': formatBirthOrder(student.birthOrder) || '',
      'Việc làm thêm': student.partTimeJob || '',
      'Ngoại ngữ 2': student.secondLanguage || '',
      'Kế hoạch Tin học': student.itCertPlan || '',
      'Ban Khoa': student.desiredClubCommittee || '',
      'Thể thao': student.preferredSport || '',
      'Năng khiếu': student.talent || '',
      'Môn mở trong kỳ': sem?.totalOpenedCourses ?? '',
      'Môn đã ĐK': sem?.registeredCoursesCount ?? '',
      'Môn đã có điểm': sem?.completedWithGradeCount ?? '',
      'Môn chờ điểm': sem?.pendingGradeCount ?? '',
      'GPA Tích lũy (Hệ 4)': prog?.gpa4 ?? student.gpa ?? '',
      'TC tích lũy': prog?.accumulatedCredits ?? '',
      'Trạng thái hồ sơ': student.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt',
    },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(infoRow), 'HoSoSinhVien');

  const courseRows = (prog?.courses || []).map((c) => ({
    MSSV: student.mssv,
    'Học kỳ': c.semesterName || c.semesterCode,
    'Mã học phần': c.courseCode,
    'Tên học phần': c.courseName,
    'Số TC': c.credits,
    'Trạng thái ĐK': c.isRegistered ? 'Đã đăng ký' : 'Mở chưa ĐK',
    'Trạng thái điểm':
      c.gradeStatus === 'graded'
        ? 'Đã có điểm'
        : c.gradeStatus === 'pending_grade'
        ? 'Chờ điểm'
        : 'Đang học / Chưa học',
    'Điểm TK (10)': c.totalScore10 ?? '',
    'Điểm TK (4)': c.totalScore4 ?? '',
    'Điểm chữ': c.letterGrade || '',
  }));

  if (courseRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(courseRows), 'TienDoHocTap');
  }

  XLSX.writeFile(wb, `Ho-So-SV-${student.mssv}.xlsx`);
}

export function exportSingleStudentJson(student: StudentRecord) {
  const blob = new Blob([JSON.stringify(student, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Ho-So-SV-${student.mssv}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderStarsHtml(filled: number): string {
  let out = '';
  for (let i = 1; i <= 5; i++) {
    out += `<span style="color:${i <= filled ? '#fbbf24' : '#cbd5e1'};font-size:15px;">★</span>`;
  }
  return out;
}

export function buildSingleStudentDossierHtml(student: StudentRecord): string {
  const prog = student.academicProgress;
  const sems = prog?.semesters || [];
  const sem = sems[0];
  const courses = prog?.courses || [];
  const acts = student.activities || [];

  const gpaNum = prog?.gpa4 ?? student.gpa ?? null;
  const gpaVal = gpaNum !== null ? `${Number(gpaNum).toFixed(2)} / 4.00` : 'Chưa đồng bộ';
  const credVal = prog
    ? `${prog.accumulatedCredits || 0} / ${prog.curriculumTotalCredits || 128} TC`
    : 'Chưa đồng bộ';

  const today = new Date();
  const dateLine = `Bình Dương, ngày ${String(today.getDate()).padStart(2, '0')} tháng ${String(
    today.getMonth() + 1
  ).padStart(2, '0')} năm ${today.getFullYear()}`;

  const portraitHtml = hasValidImage(student.avatarUrl)
    ? `<img src="${esc(student.avatarUrl)}" alt="${esc(student.fullName)}" class="portrait-img" />`
    : `<div class="portrait-fallback">${esc(getInitials(student.fullName))}</div>`;

  const introText =
    student.bio ||
    student.careerGoal ||
    `Sinh viên ${student.fullName} (MSSV ${student.mssv}) hiện đang theo học ngành ${student.major}, Khoa Ngoại ngữ - Trường Đại học Bình Dương. Chủ động hoàn thiện các học phần chuyên ngành mã ENG, trau dồi ${
      student.secondLanguage || 'ngoại ngữ 2'
    } và tham gia tích cực các hoạt động phong trào của ${
      student.desiredClubCommittee || 'Khoa Ngoại ngữ (FFL)'
    }.`;

  const courseRowsHtml =
    courses.length === 0
      ? `<tr><td colspan="5" style="text-align:center;color:var(--mut);padding:12px;">Chưa có dữ liệu học phần. Sinh viên có thể đồng bộ từ sv.bdu.edu.vn hoặc tải file Excel.</td></tr>`
      : courses
          .slice(0, 14)
          .map((c) => {
            const isG = c.gradeStatus === 'graded' && typeof c.totalScore10 === 'number';
            const statusText = !c.isRegistered ? 'Mở chưa ĐK' : isG ? 'Có điểm' : 'Chờ điểm';
            const scoreText = isG
              ? `${c.totalScore10!.toFixed(1)}${c.letterGrade ? ` (${esc(c.letterGrade)})` : ''}`
              : '—';
            return `<tr>
              <td class="ed" style="font-weight:700;color:var(--grn);">${esc(c.courseCode)}</td>
              <td class="ed">${esc(c.courseName)}</td>
              <td class="ed" style="text-align:right;">${esc(c.credits)}</td>
              <td class="ed">${statusText}</td>
              <td class="ed" style="text-align:right;font-weight:700;">${scoreText}</td>
            </tr>`;
          })
          .join('');

  const actsHtml =
    acts.length === 0
      ? `<ul class="ed" style="margin:6px 0 0 18px;padding:0;">
          <li>Ban hoạt động Khoa: <strong>${esc(student.desiredClubCommittee || 'Chưa đăng ký')}</strong></li>
          <li>Thể thao &amp; Năng khiếu: <strong>${esc([student.preferredSport, student.talent].filter(Boolean).join(' · ') || 'Đang cập nhật')}</strong></li>
          <li>Chưa ghi nhận hoạt động sự kiện bổ sung.</li>
        </ul>`
      : `<ul class="ed" style="margin:6px 0 0 18px;padding:0;">${acts
          .map(
            (a) =>
              `<li style="margin-bottom:3px;"><strong>${esc(a.title)}</strong>${
                [a.type, a.role, a.period].filter(Boolean).length
                  ? ` <span style="color:var(--mut);">(${esc([a.type, a.role, a.period].filter(Boolean).join(' · '))})</span>`
                  : ''
              }</li>`
          )
          .join('')}</ul>`;

  const engStars = gpaNum !== null && gpaNum >= 3.2 ? 5 : 4;
  const actStars = acts.length >= 2 ? 5 : acts.length === 1 ? 4 : 3;

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Hồ sơ Sinh viên ${esc(student.mssv)} - ${esc(student.fullName)}</title>
  <style>
    :root {
      --bg: #fbf8f1;
      --paper: #fffdf7;
      --soft: #f3ede0;
      --left-bg: #156b45;
      --left-band: #fbf8f1;
      --banner: #36413b;
      --txt: #172b1f;
      --mut: #506356;
      --brd: #d7ceba;
      --grn: #156b45;
    }
    html.dark {
      --bg: #0c1711;
      --paper: #13231a;
      --soft: #1a2f23;
      --left-bg: #0e442c;
      --left-band: #1a2f23;
      --banner: #1e2d25;
      --txt: #f4efe1;
      --mut: #b0c2b5;
      --brd: #2c4b39;
      --grn: #34d399;
    }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; background: var(--bg); color: var(--txt); font-family: "Times New Roman", Times, serif; font-size: 15px; line-height: 1.45; }
    .bar { max-width: 920px; margin: 14px auto 0; padding: 0 16px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .btn { font-family: inherit; font-size: 15px; font-weight: 700; padding: 7px 14px; border-radius: 8px; border: 1px solid var(--brd); background: var(--paper); color: var(--txt); cursor: pointer; }
    .btn-p { background: #156b45; border-color: #156b45; color: #fff; }
    .sheet {
      max-width: 920px;
      margin: 12px auto 28px;
      background: var(--paper);
      border: 1px solid var(--brd);
      border-radius: 10px;
      overflow: hidden;
      display: grid;
      grid-template-columns: 37% 63%;
      box-shadow: 0 4px 18px rgba(15, 23, 42, 0.08);
    }
    .col-left { background: var(--left-bg); color: #fffdf7; padding-bottom: 18px; }
    .portrait-wrap {
      padding: 20px 22px 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      background: radial-gradient(circle at 50% 56%, rgba(251, 248, 241, 0.28) 0%, rgba(251, 248, 241, 0.08) 54%, transparent 55%);
    }
    .photo-btn {
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.16);
      color: #fff;
      border: 1px solid rgba(255, 255, 255, 0.3);
      cursor: pointer;
    }
    .sheet[data-ed="1"] .ed { outline: 1px dashed #34d399; border-radius: 3px; background: rgba(52, 211, 153, 0.10); cursor: text; padding: 0 3px; }
    .sheet[data-ed="1"] .col-left .ed { outline: 1px dashed #fbbf24; background: rgba(251, 191, 36, 0.14); }
    .portrait-img, .portrait-fallback {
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
    .left-band {
      background: var(--left-band);
      color: var(--txt);
      padding: 7px 20px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-top: 10px;
    }
    .left-box { padding: 10px 20px; }
    .left-row { margin-bottom: 6px; }
    .left-muted { color: rgba(251, 248, 241, 0.82); font-style: italic; }
    .skill-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px; }
    .col-right { background: var(--paper); padding: 22px 0 20px; display: flex; flex-direction: column; }
    .name-banner {
      background: var(--banner);
      color: #ffffff;
      padding: 16px 26px;
      margin-bottom: 14px;
    }
    .name-banner h1 { margin: 0; font-size: 25px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; }
    .name-banner p { margin: 4px 0 0; color: #e2ebe5; }
    .right-body { padding: 0 26px; flex: 1; display: flex; flex-direction: column; gap: 14px; }
    .pill-title {
      display: inline-block;
      background: var(--left-bg);
      color: #ffffff;
      font-weight: 700;
      text-transform: uppercase;
      padding: 5px 18px;
      border-radius: 999px;
      margin-bottom: 8px;
    }
    .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
    .kpi { background: var(--soft); border: 1px solid var(--brd); border-radius: 8px; padding: 6px 8px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 5px 7px; border-bottom: 1px solid var(--brd); text-align: left; font-size: 15px; }
    th { background: var(--soft); }
    .sig { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: auto; padding-top: 14px; border-top: 1px dashed var(--brd); text-align: center; }
    @media (max-width: 720px) {
      .sheet { grid-template-columns: 1fr; }
      .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @page { size: A4 portrait; margin: 8mm; }
    @media print {
      .no-print { display: none !important; }
      body { background: #fff !important; font-size: 13.5px !important; }
      .sheet { margin: 0; max-width: 100%; border: none; box-shadow: none; border-radius: 0; grid-template-columns: 37% 63% !important; }
      th, td { font-size: 13.5px !important; padding: 4px 6px !important; }
    }
  </style>
</head>
<body>
  <div class="bar no-print">
    <div>
      <strong>Hồ sơ Sinh viên 1 Trang · FFL BDU</strong>
      <span id="ed-hint" style="display:none;margin-left:10px;color:var(--grn);font-weight:700;">Nhấp vào dòng chữ bất kỳ bên dưới để sửa trực tiếp!</span>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button class="btn" onclick="document.documentElement.classList.toggle('dark')">Bật / Tắt đèn</button>
      <button class="btn" id="btn-ed" onclick="var sh=document.querySelector('.sheet');var on=sh.getAttribute('data-ed')==='1';sh.setAttribute('data-ed',on?'0':'1');document.querySelectorAll('.ed').forEach(function(e){e.contentEditable=on?'false':'true'});this.textContent=on?'Chỉnh sửa thông tin':'Xong chỉnh sửa';document.getElementById('ed-hint').style.display=on?'none':'inline';">Chỉnh sửa thông tin</button>
      <button class="btn btn-p" onclick="var sh=document.querySelector('.sheet');sh.setAttribute('data-ed','0');document.querySelectorAll('.ed').forEach(function(e){e.contentEditable='false'});var b=document.getElementById('btn-ed');if(b)b.textContent='Chỉnh sửa thông tin';document.getElementById('ed-hint').style.display='none';window.print();">In / Xuất PDF (1 Trang)</button>
    </div>
  </div>

  <article class="sheet" data-ed="0">
    <aside class="col-left">
      <div class="portrait-wrap">
        <div id="cv-photo-box">${portraitHtml}</div>
        <label class="photo-btn no-print">
          Đổi ảnh thẻ
          <input type="file" accept="image/*" style="display:none;" onchange="var f=this.files&&this.files[0];if(!f)return;var r=new FileReader();r.onload=function(ev){var im=document.createElement('img');im.className='portrait-img';im.alt='Avatar';im.src=ev.target.result;var bx=document.getElementById('cv-photo-box');bx.innerHTML='';bx.appendChild(im);};r.readAsDataURL(f);" />
        </label>
      </div>

      <div class="left-band">Trình độ học vấn</div>
      <div class="left-box">
        <div class="left-row">
          <strong>Đại học Bình Dương · Khoa Ngoại ngữ</strong>
          <div class="left-muted ed">Khóa ${esc(student.cohort || 'K29')}${student.className ? ` · Lớp ${esc(student.className)}` : ''}</div>
          <div class="ed">${esc(student.major)}</div>
        </div>
        <div class="left-row"><strong>MSSV:</strong> <span class="ed">${esc(student.mssv)}</span></div>
        <div class="left-row"><strong>Ngoại ngữ 2:</strong> <span class="ed">${esc(student.secondLanguage || 'Chưa cập nhật')}</span></div>
        <div class="left-row"><strong>Tin học:</strong> <span class="ed">${esc(student.itCertPlan || 'Chưa cập nhật')}</span></div>
      </div>

      <div class="left-band">Thông tin liên hệ &amp; Gia đình</div>
      <div class="left-box">
        <div class="left-row">☎ <span class="ed">${esc(student.phone || 'Chưa cập nhật')}</span></div>
        <div class="left-row">✉ <span class="ed">${esc(student.email || 'Chưa cập nhật')}</span></div>
        <div class="left-row">⌂ <span class="ed">${esc(student.address || 'Chưa cập nhật')}</span></div>
        ${student.hometown ? `<div class="left-row">Quê quán: <span class="ed">${esc(student.hometown)}</span></div>` : ''}
        <div class="left-row">Giám hộ: <strong class="ed">${esc(student.guardianName || '—')}</strong>${student.guardianPhone ? ` (<span class="ed">${esc(student.guardianPhone)}</span>)` : ''}</div>
        <div class="left-row">Gia đình: <span class="ed">${esc([student.familyOccupation, formatBirthOrder(student.birthOrder)].filter(Boolean).join(' · ') || '—')}</span></div>
        <div class="left-row">Di chuyển / Làm thêm: <span class="ed">${esc([student.commuteDistance, student.partTimeJob].filter(Boolean).join(' · ') || '—')}</span></div>
      </div>

      <div class="left-band">Kỹ năng &amp; Năng khiếu</div>
      <div class="left-box">
        <div class="skill-row"><span>Ngôn ngữ Anh (ENG)</span><span>${renderStarsHtml(engStars)}</span></div>
        <div class="skill-row"><span>Hoạt động &amp; Làm việc nhóm</span><span>${renderStarsHtml(actStars)}</span></div>
        <div class="skill-row"><span>Tin học &amp; Thuyết trình</span><span>${renderStarsHtml(4)}</span></div>
        <div class="left-row" style="margin-top:8px;">
          <span class="left-muted">Sở thích / Ban Khoa:</span><br />
          <strong class="ed">${esc([student.desiredClubCommittee, student.preferredSport, student.talent].filter(Boolean).join(' · ') || 'Đang cập nhật')}</strong>
        </div>
      </div>
    </aside>

    <section class="col-right">
      <div class="name-banner">
        <h1 class="ed">${esc(student.fullName)}</h1>
        <p class="ed">${esc(student.major)} · MSSV: ${esc(student.mssv)} · ${esc(student.cohort || 'K29')}${student.className ? ` · Lớp ${esc(student.className)}` : ''}</p>
      </div>

      <div class="right-body">
        <div>
          <div class="pill-title">Giới thiệu &amp; Chỉ số học tập</div>
          <p class="ed" style="margin:0;">${esc(introText)}</p>
          <div class="kpis">
            <div class="kpi"><div style="color:var(--mut);">GPA Tích lũy</div><strong class="ed" style="color:var(--grn);">${esc(gpaVal)}</strong></div>
            <div class="kpi"><div style="color:var(--mut);">Tín chỉ</div><strong class="ed">${esc(credVal)}</strong></div>
            <div class="kpi"><div style="color:var(--mut);">Môn mở / ĐK</div><strong class="ed">${sem?.totalOpenedCourses ?? 0} / ${sem?.registeredCoursesCount ?? 0}</strong></div>
            <div class="kpi"><div style="color:var(--mut);">Có điểm / Chờ</div><strong class="ed">${sem?.completedWithGradeCount ?? 0} / ${sem?.pendingGradeCount ?? 0}</strong></div>
          </div>
        </div>

        <div>
          <div class="pill-title" style="background:#0f766e;">Tiến độ học tập · Học phần ENG</div>
          <table>
            <thead>
              <tr><th>Mã MH</th><th>Tên học phần</th><th style="text-align:right;">TC</th><th>Trạng thái</th><th style="text-align:right;">Điểm</th></tr>
            </thead>
            <tbody>${courseRowsHtml}</tbody>
          </table>
        </div>

        <div>
          <div class="pill-title" style="background:#b45309;">Hoạt động &amp; Kinh nghiệm tham gia</div>
          ${actsHtml}
        </div>

        <div class="sig">
          <div><strong>XÁC NHẬN CỦA KHOA / CVHT</strong><br /><span style="color:var(--mut);">(Ký và ghi rõ họ tên)</span><div style="height:46px;"></div></div>
          <div><span class="ed" style="color:var(--mut);font-style:italic;">${esc(dateLine)}</span><br /><strong>SINH VIÊN LẬP HỒ SƠ</strong><div style="height:36px;"></div><strong class="ed">${esc(student.fullName)}</strong></div>
        </div>
      </div>
    </section>
  </article>
</body>
</html>`;
}

export function downloadSingleStudentHtml(student: StudentRecord) {
  const html = buildSingleStudentDossierHtml(student);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Ho-So-SV-${student.mssv}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportSingleStudentPdf(student: StudentRecord, sheetEl: HTMLElement | null) {
  if (!sheetEl) {
    downloadSingleStudentHtml(student);
    return;
  }
  const htmlEl = document.documentElement;
  const wasDark = htmlEl.classList.contains('dark');
  const prevWidth = sheetEl.style.width;
  const prevMinWidth = sheetEl.style.minWidth;
  const prevGrid = sheetEl.style.gridTemplateColumns;
  const prevShadow = sheetEl.style.boxShadow;
  const inputs = Array.from(sheetEl.querySelectorAll('input'));
  const prevBorders = inputs.map((inp) => ({
    el: inp,
    border: inp.style.border,
    bg: inp.style.background,
    valAttr: inp.getAttribute('value'),
  }));

  try {
    if (wasDark) htmlEl.classList.remove('dark');
    sheetEl.style.width = '920px';
    sheetEl.style.minWidth = '920px';
    sheetEl.style.gridTemplateColumns = '37% 63%';
    sheetEl.style.boxShadow = 'none';
    for (const item of prevBorders) {
      item.el.setAttribute('value', item.el.value);
      item.el.style.border = 'none';
      item.el.style.background = 'transparent';
    }

    await new Promise((r) => setTimeout(r, 60));

    const dataUrl = await toPng(sheetEl, {
      pixelRatio: 2,
      backgroundColor: '#fffdf7',
      skipFonts: true,
      cacheBust: true,
      filter: (node) => !(node instanceof HTMLElement && node.classList.contains('no-print')),
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = dataUrl;
    });

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const margin = 6;
    const maxW = 210 - margin * 2;
    const maxH = 297 - margin * 2;
    const ratio = Math.min(maxW / img.width, maxH / img.height);
    const drawW = img.width * ratio;
    const drawH = img.height * ratio;
    const x = (210 - drawW) / 2;

    pdf.addImage(dataUrl, 'PNG', x, margin, drawW, drawH, undefined, 'FAST');
    pdf.save(`Ho-So-SV-${student.mssv}.pdf`);
  } finally {
    if (wasDark) htmlEl.classList.add('dark');
    sheetEl.style.width = prevWidth;
    sheetEl.style.minWidth = prevMinWidth;
    sheetEl.style.gridTemplateColumns = prevGrid;
    sheetEl.style.boxShadow = prevShadow;
    for (const item of prevBorders) {
      item.el.style.border = item.border;
      item.el.style.background = item.bg;
      if (item.valAttr === null) item.el.removeAttribute('value');
      else item.el.setAttribute('value', item.valAttr);
    }
  }
}
