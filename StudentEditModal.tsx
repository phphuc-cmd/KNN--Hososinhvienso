import React, { useState } from 'react';
import { X } from 'lucide-react';
import { StudentRecord } from '../types/student';
import { COMMERCE_MAJOR, TEACHING_MAJOR } from '../utils/studentHelpers';
import { StudentAvatar } from './StudentAvatar';

interface StudentEditModalProps {
  student: StudentRecord | null;
  onClose: () => void;
  onSave: (nextStudent: StudentRecord, originalMssv?: string) => void;
}

async function compressPhoto(file: File, maxW: number, maxH: number, square: boolean): Promise<string> {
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
  const c = document.createElement('canvas');
  if (square) {
    c.width = maxW;
    c.height = maxH;
    const minSide = Math.min(img.width, img.height);
    const sx = Math.max(0, (img.width - minSide) / 2);
    const sy = Math.max(0, (img.height - minSide) / 2);
    c.getContext('2d')?.drawImage(img, sx, sy, minSide, minSide, 0, 0, c.width, c.height);
  } else {
    const ratio = Math.min(1, maxW / img.width, maxH / img.height);
    c.width = Math.max(1, Math.round(img.width * ratio));
    c.height = Math.max(1, Math.round(img.height * ratio));
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
  }
  return c.toDataURL('image/jpeg', 0.84);
}

const inputCls =
  'w-full px-3 py-2 border border-[#ddd5c3] dark:border-[#284233] rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] focus:bg-[#fffdf7] dark:focus:bg-[#13231a] focus:outline-none focus:border-[#156b45] dark:focus:border-[#34d399]';
const labelCls = 'block font-semibold text-[#172b1f] dark:text-[#f4efe1] mb-1';

export const StudentEditModal: React.FC<StudentEditModalProps> = ({
  student,
  onClose,
  onSave,
}) => {
  const [avatarUrl, setAvatarUrl] = useState(student?.avatarUrl || '');
  const [coverUrl, setCoverUrl] = useState(student?.coverUrl || '');
  const [mssv, setMssv] = useState(student?.mssv || '');
  const [fullName, setFullName] = useState(student?.fullName || '');
  const [className, setClassName] = useState(student?.className || '');
  const [cohort, setCohort] = useState(student?.cohort || 'K29');
  const [email, setEmail] = useState(student?.email || '');
  const [phone, setPhone] = useState(student?.phone || '');
  const [major, setMajor] = useState(student?.major || TEACHING_MAJOR);
  const [status, setStatus] = useState<'approved' | 'pending'>(student?.status || 'approved');
  const [dateOfBirth, setDateOfBirth] = useState(student?.dateOfBirth || '');
  const [secondLanguage, setSecondLanguage] = useState(student?.secondLanguage || '');
  const [itCertPlan, setItCertPlan] = useState(student?.itCertPlan || '');
  const [englishLevel, setEnglishLevel] = useState(student?.englishLevel || '');
  const [conductScore, setConductScore] = useState(student?.conductScore || '');
  const [hometown, setHometown] = useState(student?.hometown || '');
  const [address, setAddress] = useState(student?.address || '');
  const [guardianName, setGuardianName] = useState(student?.guardianName || '');
  const [guardianPhone, setGuardianPhone] = useState(student?.guardianPhone || '');
  const [familyOccupation, setFamilyOccupation] = useState(student?.familyOccupation || '');
  const [birthOrder, setBirthOrder] = useState(student?.birthOrder || '');
  const [commuteDistance, setCommuteDistance] = useState(student?.commuteDistance || '');
  const [partTimeJob, setPartTimeJob] = useState(student?.partTimeJob || '');
  const [desiredClubCommittee, setDesiredClubCommittee] = useState(student?.desiredClubCommittee || '');
  const [preferredSport, setPreferredSport] = useState(student?.preferredSport || '');
  const [talent, setTalent] = useState(student?.talent || '');
  const [internshipPlace, setInternshipPlace] = useState(student?.internshipPlace || '');
  const [researchTopic, setResearchTopic] = useState(student?.researchTopic || '');
  const [bio, setBio] = useState(student?.bio || '');
  const [careerGoal, setCareerGoal] = useState(student?.careerGoal || '');

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await compressPhoto(f, 400, 400, true);
    setAvatarUrl(url);
  }

  async function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await compressPhoto(f, 1200, 480, false);
    setCoverUrl(url);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!mssv.trim() || !fullName.trim()) return;
    const nextObj: StudentRecord = {
      ...(student || {
        id: `sv-${Date.now()}`,
        gpa: null,
        skills: [],
        activities: [],
        certificates: [],
      }),
      mssv: mssv.trim(),
      fullName: fullName.trim(),
      avatarUrl,
      coverUrl,
      className: className.trim(),
      cohort: cohort.trim() || 'K29',
      email: email.trim() || `${mssv.trim()}@student.bdu.edu.vn`,
      phone: phone.trim(),
      major,
      status,
      dateOfBirth: dateOfBirth.trim(),
      secondLanguage: secondLanguage.trim(),
      itCertPlan: itCertPlan.trim(),
      englishLevel: englishLevel.trim(),
      conductScore: conductScore.trim(),
      hometown: hometown.trim(),
      address: address.trim(),
      guardianName: guardianName.trim(),
      guardianPhone: guardianPhone.trim(),
      familyOccupation: familyOccupation.trim(),
      birthOrder: birthOrder.trim(),
      commuteDistance: commuteDistance.trim(),
      partTimeJob: partTimeJob.trim(),
      desiredClubCommittee: desiredClubCommittee.trim(),
      preferredSport: preferredSport.trim(),
      talent: talent.trim(),
      internshipPlace: internshipPlace.trim(),
      researchTopic: researchTopic.trim(),
      bio: bio.trim(),
      careerGoal: careerGoal.trim(),
      updatedAt: new Date().toISOString(),
    };
    onSave(nextObj, student?.mssv);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 text-[15px]">
        <div className="flex items-center justify-between pb-4 border-b border-[#ebe4d4] dark:border-[#20382b]">
          <h2 className="text-[18px] font-bold text-[#172b1f] dark:text-[#f4efe1]">
            {student ? 'Chỉnh sửa thông tin sinh viên' : 'Thêm sinh viên mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="p-4 bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#172b1f] dark:text-[#f4efe1]">Ảnh đại diện &amp; Ảnh bìa</span>
              <div className="flex items-center gap-2">
                <label className="px-3.5 py-1.5 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer">
                  Tải ảnh đại diện
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                </label>
                <label className="px-3.5 py-1.5 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#fffdf7] dark:bg-[#13231a] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] rounded-lg cursor-pointer">
                  Tải ảnh bìa
                  <input type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
                </label>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <StudentAvatar fullName={fullName || 'SV'} avatarUrl={avatarUrl} sizeClass="w-12 h-12" />
              <div
                className="flex-1 h-12 rounded-lg border border-[#ddd5c3] dark:border-[#284233] overflow-hidden bg-gradient-to-r from-[#0f5336] via-[#156b45] to-[#0f766e]"
                style={
                  coverUrl && (coverUrl.startsWith('data:') || coverUrl.startsWith('http'))
                    ? { backgroundImage: `url(${coverUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                    : undefined
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>MSSV *</label>
              <input required value={mssv} onChange={(e) => setMssv(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Họ và tên *</label>
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Lớp sinh hoạt</label>
              <input
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="VD: 29ENG01"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Khóa</label>
              <input value={cohort} onChange={(e) => setCohort(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Số điện thoại</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Chuyên ngành</label>
              <select value={major} onChange={(e) => setMajor(e.target.value)} className={inputCls}>
                <option value={TEACHING_MAJOR}>{TEACHING_MAJOR}</option>
                <option value={COMMERCE_MAJOR}>{COMMERCE_MAJOR}</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Trạng thái hồ sơ</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value === 'pending' ? 'pending' : 'approved')}
                className={inputCls}
              >
                <option value="approved">Đã duyệt</option>
                <option value="pending">Chờ duyệt</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Ngày sinh</label>
              <input value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Ngoại ngữ 2</label>
              <input value={secondLanguage} onChange={(e) => setSecondLanguage(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Kế hoạch Tin học</label>
              <input value={itCertPlan} onChange={(e) => setItCertPlan(e.target.value)} placeholder="VD: Đã có MOS / Dự kiến học" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Trình độ Tiếng Anh</label>
              <input value={englishLevel} onChange={(e) => setEnglishLevel(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Điểm rèn luyện</label>
              <input value={conductScore} onChange={(e) => setConductScore(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Người giám hộ</label>
              <input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>SĐT Giám hộ</label>
              <input value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Nghề nghiệp gia đình</label>
              <input
                value={familyOccupation}
                onChange={(e) => setFamilyOccupation(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Thứ tự con</label>
              <input value={birthOrder} onChange={(e) => setBirthOrder(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Khoảng cách đi lại</label>
              <input
                value={commuteDistance}
                onChange={(e) => setCommuteDistance(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Việc làm thêm</label>
              <input
                value={partTimeJob}
                onChange={(e) => setPartTimeJob(e.target.value)}
                placeholder="VD: Đã có / Chưa có"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Ban hoạt động Khoa</label>
              <input
                value={desiredClubCommittee}
                onChange={(e) => setDesiredClubCommittee(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Thể thao yêu thích</label>
              <input
                value={preferredSport}
                onChange={(e) => setPreferredSport(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Năng khiếu / Sở trường</label>
            <input value={talent} onChange={(e) => setTalent(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Địa chỉ hiện tại</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>Quê quán</label>
              <input value={hometown} onChange={(e) => setHometown(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Đơn vị thực tập</label>
              <input
                value={internshipPlace}
                onChange={(e) => setInternshipPlace(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Đề tài NCKH / Khóa luận</label>
            <input value={researchTopic} onChange={(e) => setResearchTopic(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Giới thiệu bản thân</label>
            <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Định hướng / Ghi chú</label>
            <textarea
              rows={2}
              value={careerGoal}
              onChange={(e) => setCareerGoal(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#ebe4d4] dark:border-[#20382b]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-semibold text-[#172b1f] dark:text-[#f4efe1] bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233] hover:bg-[#eae2d0] rounded-lg cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold text-white bg-[#156b45] hover:bg-[#0f5336] rounded-lg cursor-pointer"
            >
              Lưu hồ sơ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
