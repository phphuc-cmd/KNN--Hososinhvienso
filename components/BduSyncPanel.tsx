import React, { useState } from 'react';
import { CheckCircle2, Code2, Copy, FileSpreadsheet, Globe, RefreshCw, Upload } from 'lucide-react';
import { StudentRecord } from '../types/student';
import { parseBduSyncPayload } from '../utils/studentHelpers';

interface BduSyncPanelProps {
  students: StudentRecord[];
  onApplyStudentProgress: (
    mssv: string,
    payload: ReturnType<typeof parseBduSyncPayload>
  ) => void;
  onImportExcel: (file: File, targetMssv?: string) => void;
  onNotify: (msg: string) => void;
}

const BDU_EXTRACTOR_SNIPPET = `(async () => {
  const u = JSON.parse(sessionStorage.getItem('CURRENT_USER') || '{}');
  if (!u.access_token) { alert('Hãy đăng nhập sv.bdu.edu.vn trước!'); return; }
  const post = (p, b = {}) => fetch('https://sv.bdu.edu.vn/' + p, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + u.access_token, 'idpc': u.idpc || '0' },
    body: JSON.stringify(b)
  }).then(r => r.json()).then(d => d.data || null).catch(() => null);
  const [svInfo, semesters, grades, curriculum] = await Promise.all([
    post('api/dkmh/w-locsinhvieninfo'),
    post('api/dkmh/w-lochockydangdangkymonhoc', { is_CVHT: false }),
    post('api/srm/w-locdsdiemsinhvien', { hien_thi_mon_theo_hkdk: false }),
    post('api/sch/w-locdsctdtsinhvien')
  ]);
  const hk = semesters?.ds_hoc_ky?.[0]?.hoc_ky || grades?.ds_diem_hocky?.[0]?.hoc_ky || '';
  const [registered, openedCourses] = hk ? await Promise.all([
    post('api/dkmh/w-locdskqdkmhsinhvien', { is_CVHT: false, hoc_ky: hk }),
    post('api/dkmh/w-locdsnhomto', { is_CVHT: false, additional: { paging: { limit: 1000, page: 1 }, ordering: [] } })
  ]) : [null, null];
  const out = JSON.stringify({ coursePrefix: 'ENG', activeSemester: hk, svInfo, semesters, registered, openedCourses, grades, curriculum });
  await navigator.clipboard.writeText(out);
  alert('Đã sao chép dữ liệu học tập ngành ENG từ sv.bdu.edu.vn! Quay lại FFL Profile và dán vào ô Nhập JSON.');
})();`;

export const BduSyncPanel: React.FC<BduSyncPanelProps> = ({
  students,
  onApplyStudentProgress,
  onImportExcel,
  onNotify,
}) => {
  const [mode, setMode] = useState<'api' | 'json' | 'excel'>('api');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [semesterCode, setSemesterCode] = useState('');
  const [coursePrefix, setCoursePrefix] = useState('ENG');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastSyncedInfo, setLastSyncedInfo] = useState<{
    mssv: string;
    fullName: string;
    opened: number;
    registered: number;
    graded: number;
    pending: number;
  } | null>(null);

  const [rawJson, setRawJson] = useState('');
  const [targetMssvExcel, setTargetMssvExcel] = useState('');

  async function handleDirectBduLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (!username.trim() || !password) {
      setErrorMsg('Vui lòng nhập đầy đủ MSSV và mật khẩu sv.bdu.edu.vn.');
      return;
    }

    setLoading(true);
    try {
      const loginRes = await fetch('/api/bdu/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const loginData = await loginRes.json();
      if (!loginRes.ok || !loginData.ok) {
        setErrorMsg(loginData.message || 'Đăng nhập sv.bdu.edu.vn không thành công.');
        setLoading(false);
        return;
      }

      const syncRes = await fetch('/api/bdu/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: loginData.access_token,
          idpc: loginData.idpc || '0',
          semesterCode: semesterCode.trim() || undefined,
          coursePrefix: coursePrefix.trim() || 'ENG',
        }),
      });
      const syncData = await syncRes.json();
      if (!syncRes.ok || !syncData.ok) {
        setErrorMsg(syncData.message || 'Không lấy được dữ liệu tiến độ học tập từ sv.bdu.edu.vn.');
        setLoading(false);
        return;
      }

      const parsed = parseBduSyncPayload({
        ...syncData,
        coursePrefix: coursePrefix.trim() || 'ENG',
        userName: loginData.userName,
      });
      const finalMssv = parsed.mssv || username.trim();
      onApplyStudentProgress(finalMssv, parsed);

      const curSem = parsed.progress.semesters[0];
      setLastSyncedInfo({
        mssv: finalMssv,
        fullName: parsed.fullName || finalMssv,
        opened: curSem?.totalOpenedCourses ?? 0,
        registered: curSem?.registeredCoursesCount ?? 0,
        graded: curSem?.completedWithGradeCount ?? 0,
        pending: curSem?.pendingGradeCount ?? 0,
      });
      setPassword('');
      onNotify(`Đã đồng bộ trực tiếp dữ liệu học tập cho MSSV ${finalMssv} từ sv.bdu.edu.vn.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Lỗi kết nối máy chủ trung gian: ${err.message}`
          : 'Không thể kết nối sv.bdu.edu.vn.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleJsonImport(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    try {
      const obj = JSON.parse(rawJson);
      const parsed = parseBduSyncPayload(obj);
      const finalMssv = parsed.mssv;
      if (!finalMssv) {
        setErrorMsg('Không tìm thấy MSSV trong dữ liệu JSON từ sv.bdu.edu.vn.');
        return;
      }
      onApplyStudentProgress(finalMssv, parsed);
      const curSem = parsed.progress.semesters[0];
      setLastSyncedInfo({
        mssv: finalMssv,
        fullName: parsed.fullName || finalMssv,
        opened: curSem?.totalOpenedCourses ?? 0,
        registered: curSem?.registeredCoursesCount ?? 0,
        graded: curSem?.completedWithGradeCount ?? 0,
        pending: curSem?.pendingGradeCount ?? 0,
      });
      setRawJson('');
      onNotify(`Đã nhập tiến độ học tập từ sv.bdu.edu.vn cho MSSV ${finalMssv}.`);
    } catch {
      setErrorMsg('Dữ liệu JSON không hợp lệ. Vui lòng kiểm tra lại đoạn sao chép từ sv.bdu.edu.vn.');
    }
  }

  function copyScript() {
    navigator.clipboard
      .writeText(BDU_EXTRACTOR_SNIPPET)
      .then(() => onNotify('Đã sao chép script trích xuất dữ liệu sv.bdu.edu.vn.'))
      .catch(() => onNotify('Không thể tự động sao chép, vui lòng chọn thủ công.'));
  }

  const inputCls =
    'w-full px-3.5 py-2 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] placeholder:text-[#6d8072] focus:bg-[#fffdf7] dark:focus:bg-[#13231a] focus:outline-none focus:border-[#156b45] dark:focus:border-[#34d399]';

  return (
    <div className="space-y-6 text-[15px]">
      <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-[#ebe4d4] dark:border-[#20382b]">
          <div>
            <h2 className="text-[18px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
              Đồng bộ Dữ liệu từ Cổng sv.bdu.edu.vn (Mã ENG)
            </h2>
            <p className="text-[#506356] dark:text-[#b0c2b5] mt-1">
              Lấy trực tiếp danh sách môn mở trong kỳ, môn sinh viên đã đăng ký, trạng thái điểm và GPA từ cổng thông tin sinh viên BDU.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('api');
                setErrorMsg('');
              }}
              className={`px-3 py-1.5 font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'api'
                  ? 'bg-[#fffdf7] dark:bg-[#13231a] text-[#156b45] dark:text-[#34d399] shadow-xs'
                  : 'text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1]'
              }`}
            >
              Kết nối trực tiếp
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('json');
                setErrorMsg('');
              }}
              className={`px-3 py-1.5 font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'json'
                  ? 'bg-[#fffdf7] dark:bg-[#13231a] text-[#156b45] dark:text-[#34d399] shadow-xs'
                  : 'text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1]'
              }`}
            >
              Trích xuất nhanh
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('excel');
                setErrorMsg('');
              }}
              className={`px-3 py-1.5 font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'excel'
                  ? 'bg-[#fffdf7] dark:bg-[#13231a] text-[#156b45] dark:text-[#34d399] shadow-xs'
                  : 'text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1]'
              }`}
            >
              Nhập Excel BDU
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        {lastSyncedInfo && (
          <div className="mt-4 p-4 rounded-lg bg-[#e4f3ea] dark:bg-[#193827] border border-[#b9dfc7] dark:border-[#2c5e44] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#156b45] dark:text-[#34d399] shrink-0 mt-0.5" />
              <div className="text-[#172b1f] dark:text-[#f4efe1]">
                <div className="font-bold">
                  Đã đồng bộ thành công: {lastSyncedInfo.fullName} ({lastSyncedInfo.mssv})
                </div>
                <div className="text-[#156b45] dark:text-[#6ee7b7] mt-0.5 tabular-nums">
                  Mở trong kỳ: {lastSyncedInfo.opened} môn · Đã ĐK: {lastSyncedInfo.registered} môn · Đã có điểm:{' '}
                  {lastSyncedInfo.graded} · Chờ điểm: {lastSyncedInfo.pending}
                </div>
              </div>
            </div>
          </div>
        )}

        {mode === 'api' && (
          <form onSubmit={handleDirectBduLogin} className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1.5">
                    Tài khoản / MSSV (sv.bdu.edu.vn)
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="VD: 260100023"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1.5">
                    Mật khẩu cổng sv.bdu.edu.vn
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mật khẩu đăng nhập BDU"
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1.5">
                    Mã ngành / Học phần lọc
                  </label>
                  <input
                    type="text"
                    value={coursePrefix}
                    onChange={(e) => setCoursePrefix(e.target.value.toUpperCase())}
                    placeholder="ENG (Ngôn ngữ Anh)"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1.5">
                    Mã học kỳ (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={semesterCode}
                    onChange={(e) => setSemesterCode(e.target.value)}
                    placeholder="Mới nhất"
                    className={inputCls}
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    {loading ? 'Đang đồng bộ...' : 'Đăng nhập & Đồng bộ'}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-4 space-y-2.5 text-[#506356] dark:text-[#b0c2b5]">
              <div className="flex items-center gap-2 font-bold text-[#172b1f] dark:text-[#f4efe1]">
                <Globe className="w-4 h-4 text-[#156b45] dark:text-[#34d399]" />
                Các dữ liệu được lấy tự động
              </div>
              <ul className="space-y-1.5 list-disc pl-4">
                <li>Số môn mở trong học kỳ hiện tại (lọc theo mã ngành ENG).</li>
                <li>Số môn và số tín chỉ sinh viên đã đăng ký thành công.</li>
                <li>Bảng điểm từng học phần: đã có điểm tổng kết hay đang chờ điểm.</li>
                <li>Điểm trung bình tích lũy (GPA hệ 4 &amp; hệ 10) và tổng tín chỉ tích lũy theo CTĐT.</li>
              </ul>
              <p className="pt-1">
                Mật khẩu được gửi qua kênh bảo mật tới sv.bdu.edu.vn và không lưu trữ trên hệ thống.
              </p>
            </div>
          </form>
        )}

        {mode === 'json' && (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#172b1f] dark:text-[#f4efe1] flex items-center gap-1.5">
                  <Code2 className="w-4 h-4 text-[#156b45] dark:text-[#34d399]" />
                  Bước 1: Sao chép mã chạy tại sv.bdu.edu.vn (F12)
                </span>
                <button
                  type="button"
                  onClick={copyScript}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#156b45] dark:text-[#6ee7b7] bg-[#e4f3ea] dark:bg-[#193827] border border-[#b9dfc7] dark:border-[#2c5e44] hover:bg-[#d2ebd9] rounded-md cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Sao chép mã
                </button>
              </div>
              <pre className="p-3.5 bg-[#0f1f17] text-[#e7f1ea] rounded-lg overflow-x-auto leading-relaxed max-h-48">
                {BDU_EXTRACTOR_SNIPPET}
              </pre>
              <p className="text-[#506356] dark:text-[#b0c2b5]">
                Cách này hoạt động cả khi bạn mở file HTML độc lập trên máy tính cá nhân mà không cần máy chủ.
              </p>
            </div>

            <form onSubmit={handleJsonImport} className="lg:col-span-6 space-y-3">
              <label className="block font-bold text-[#172b1f] dark:text-[#f4efe1]">
                Bước 2: Dán dữ liệu JSON đã sao chép từ sv.bdu.edu.vn vào đây
              </label>
              <textarea
                rows={7}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                placeholder='{"coursePrefix":"ENG","activeSemester":"20261","svInfo":{...},"registered":{...},"grades":{...}}'
                className={inputCls}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer"
              >
                Cập nhật tiến độ học tập
              </button>
            </form>
          </div>
        )}

        {mode === 'excel' && (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="space-y-3">
              <label className="block font-semibold text-[#172b1f] dark:text-[#f4efe1]">
                Chọn sinh viên mặc định (nếu file Excel bảng điểm BDU không có cột MSSV)
              </label>
              <select
                value={targetMssvExcel}
                onChange={(e) => setTargetMssvExcel(e.target.value)}
                className={inputCls}
              >
                <option value="">-- Tự nhận diện theo cột MSSV trong file --</option>
                {students.map((s) => (
                  <option key={s.id} value={s.mssv}>
                    {s.mssv} · {s.fullName}
                  </option>
                ))}
              </select>
              <label className="mt-2 flex flex-col items-center justify-center p-6 border-2 border-dashed border-[#c8bfaa] dark:border-[#2e4b3a] rounded-xl bg-[#f3ede0] dark:bg-[#1a2f23] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] transition-colors cursor-pointer text-center">
                <Upload className="w-6 h-6 text-[#156b45] dark:text-[#34d399] mb-2" />
                <span className="font-bold text-[#172b1f] dark:text-[#f4efe1]">
                  Chọn file Excel (.xlsx, .xls, .csv) hoặc JSON
                </span>
                <span className="text-[#506356] dark:text-[#b0c2b5] mt-1">
                  Hỗ trợ danh sách sinh viên, cá nhân - gia đình, bảng điểm học phần, hoặc Tiến độ học tập
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportExcel(file, targetMssvExcel || undefined);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <div className="bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] rounded-xl p-4 text-[#506356] dark:text-[#b0c2b5] space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#172b1f] dark:text-[#f4efe1]">
                <FileSpreadsheet className="w-4 h-4 text-[#156b45] dark:text-[#34d399]" />
                Cột dữ liệu được hỗ trợ tự động
              </div>
              <p>Hệ thống tự động nhận diện cả 3 nhóm dữ liệu:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  <strong>Danh sách Sinh viên:</strong> MSSV, Họ và tên, Ngành, Khóa, Lớp, SĐT, Email...
                </li>
                <li>
                  <strong>Cá nhân &amp; Gia đình:</strong> Địa chỉ, Giám hộ, SĐT Giám hộ, Nghề nghiệp GĐ, Thứ tự con, Di chuyển, Làm thêm...
                </li>
                <li>
                  <strong>Tiến độ Học phần / Bảng điểm:</strong> MSSV, Học kỳ, Mã học phần, Tên học phần, Số TC, Mở trong kỳ, Trạng thái ĐK, Điểm GK, Điểm Thi, Điểm TK.
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
