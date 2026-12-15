import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BDU_BASE = 'https://sv.bdu.edu.vn';

async function bduPost(endpoint: string, token: string, body: Record<string, unknown> = {}, idpc = '0') {
  const res = await fetch(`${BDU_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/plain, */*',
      Authorization: `Bearer ${token}`,
      idpc: String(idpc || '0'),
      Origin: BDU_BASE,
      Referer: `${BDU_BASE}/`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  const text = await res.text();
  try {
    return { status: res.status, data: JSON.parse(text) };
  } catch {
    return { status: res.status, data: { result: false, message: text.slice(0, 300) } };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, portal: BDU_BASE });
  });

  app.post('/api/bdu/login', async (req, res) => {
    try {
      const username = String(req.body?.username || '').trim();
      const password = String(req.body?.password || '');
      if (!username || !password) {
        res.status(400).json({ ok: false, message: 'Vui lòng nhập MSSV/tài khoản và mật khẩu sv.bdu.edu.vn.' });
        return;
      }

      const form = new URLSearchParams();
      form.set('grant_type', 'password');
      form.set('username', username);
      form.set('password', password);
      form.set('uri', `${BDU_BASE}/#/home`);
      form.set('vaitro', '');
      form.set('mgr', '0');

      const loginRes = await fetch(`${BDU_BASE}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json, text/plain, */*',
          Origin: BDU_BASE,
          Referer: `${BDU_BASE}/`,
        },
        body: form.toString(),
        signal: AbortSignal.timeout(12000),
      });

      const rawText = await loginRes.text();
      let payload: Record<string, unknown> = {};
      try {
        payload = JSON.parse(rawText);
      } catch {
        res.status(502).json({ ok: false, message: 'Phản hồi từ sv.bdu.edu.vn không đúng định dạng JSON.' });
        return;
      }

      if (!loginRes.ok || !payload.access_token) {
        const msg =
          (typeof payload.error_description === 'string' && payload.error_description) ||
          (typeof payload.message === 'string' && payload.message) ||
          'Sai tài khoản hoặc mật khẩu cổng sv.bdu.edu.vn.';
        res.status(401).json({ ok: false, message: msg });
        return;
      }

      res.json({
        ok: true,
        access_token: payload.access_token,
        idpc: payload.idpc || '0',
        userName: payload.userName || username,
        name: payload.name || '',
        roles: payload.roles || '',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối';
      res.status(502).json({ ok: false, message: `Không thể kết nối sv.bdu.edu.vn: ${msg}` });
    }
  });

  app.post('/api/bdu/sync', async (req, res) => {
    try {
      const token = String(req.body?.token || '').trim();
      const idpc = String(req.body?.idpc || '0');
      const requestedSemester = String(req.body?.semesterCode || '').trim();
      const coursePrefix = String(req.body?.coursePrefix ?? 'ENG').trim().toUpperCase();
      if (!token) {
        res.status(400).json({ ok: false, message: 'Thiếu mã xác thực sv.bdu.edu.vn.' });
        return;
      }

      const [infoRes, semestersRes, gradesRes, ctdtRes] = await Promise.allSettled([
        bduPost('/api/dkmh/w-locsinhvieninfo', token, {}, idpc),
        bduPost('/api/dkmh/w-lochockydangdangkymonhoc', token, { is_CVHT: false }, idpc),
        bduPost('/api/srm/w-locdsdiemsinhvien', token, { hien_thi_mon_theo_hkdk: false }, idpc),
        bduPost('/api/sch/w-locdsctdtsinhvien', token, {}, idpc),
      ]);

      const svInfo = infoRes.status === 'fulfilled' ? infoRes.value.data?.data : null;
      const semPayload = semestersRes.status === 'fulfilled' ? semestersRes.value.data?.data : null;
      const gradesPayload = gradesRes.status === 'fulfilled' ? gradesRes.value.data?.data : null;
      const ctdtPayload = ctdtRes.status === 'fulfilled' ? ctdtRes.value.data?.data : null;

      const semList: Array<{ hoc_ky?: string | number; ten_hoc_ky?: string }> =
        semPayload?.ds_hoc_ky || gradesPayload?.ds_diem_hocky || [];

      const activeSemester =
        requestedSemester ||
        (semList[0]?.hoc_ky ? String(semList[0].hoc_ky) : '');

      let registeredPayload = null;
      let openedCoursesPayload = null;

      if (activeSemester) {
        const [regRes, openRes] = await Promise.allSettled([
          bduPost('/api/dkmh/w-locdskqdkmhsinhvien', token, { is_CVHT: false, hoc_ky: activeSemester }, idpc),
          bduPost(
            '/api/dkmh/w-locdsnhomto',
            token,
            {
              is_CVHT: false,
              additional: { paging: { limit: 1000, page: 1 }, ordering: [{ name: '', order_type: '' }] },
            },
            idpc
          ),
        ]);
        registeredPayload = regRes.status === 'fulfilled' ? regRes.value.data?.data : null;
        openedCoursesPayload = openRes.status === 'fulfilled' ? openRes.value.data?.data : null;
      }

      res.json({
        ok: true,
        coursePrefix,
        activeSemester,
        svInfo,
        semesters: semPayload,
        registered: registeredPayload,
        openedCourses: openedCoursesPayload,
        grades: gradesPayload,
        curriculum: ctdtPayload,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi đồng bộ';
      res.status(502).json({ ok: false, message: `Lỗi đồng bộ dữ liệu từ sv.bdu.edu.vn: ${msg}` });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FFL Profile server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
