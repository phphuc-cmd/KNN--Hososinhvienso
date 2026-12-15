export interface SkillItem {
  id: string;
  name: string;
  level: string;
  percent: number;
}

export interface ActivityItem {
  id: string;
  type: string;
  title: string;
  role?: string;
  period?: string;
  description?: string;
}

export interface CourseProgressItem {
  id: string;
  courseCode: string;
  courseName: string;
  credits: number;
  semesterCode: string;
  semesterName: string;
  isOpenedInSemester: boolean;
  isRegistered: boolean;
  registrationStatus: 'registered' | 'open_not_registered' | 'withdrawn';
  gradeStatus: 'graded' | 'pending_grade' | 'in_progress' | 'not_taken';
  midtermScore?: number | null;
  finalScore?: number | null;
  totalScore10?: number | null;
  totalScore4?: number | null;
  letterGrade?: string;
  passed?: boolean | null;
  lecturer?: string;
  scheduleText?: string;
  classGroup?: string;
  updatedAt?: string;
}

export interface SemesterSummary {
  semesterCode: string;
  semesterName: string;
  totalOpenedCourses: number;
  registeredCoursesCount: number;
  registeredCredits: number;
  completedWithGradeCount: number;
  pendingGradeCount: number;
  passedCredits: number;
  semesterGpa4?: number | null;
  semesterGpa10?: number | null;
}

export interface AcademicProgress {
  source: 'sv.bdu.edu.vn' | 'excel_bdu' | 'manual';
  lastSyncedAt?: string;
  currentSemesterCode: string;
  currentSemesterName: string;
  curriculumTotalCredits: number;
  accumulatedCredits: number;
  gpa4?: number | null;
  gpa10?: number | null;
  academicStanding?: string;
  semesters: SemesterSummary[];
  courses: CourseProgressItem[];
}

export interface StudentRecord {
  id: string;
  mssv: string;
  fullName: string;
  avatarUrl?: string;
  coverUrl?: string;
  major: string;
  cohort: string;
  className?: string;
  gpa: number | null;
  email: string;
  phone?: string;
  socials?: Record<string, string>;
  bio?: string;
  careerGoal?: string;
  status: 'approved' | 'pending';
  skills: SkillItem[];
  activities: ActivityItem[];
  certificates: Array<{ id: string; name: string; issuer?: string; date?: string }>;
  updatedAt?: string;
  dateOfBirth?: string;
  gender?: string;
  secondLanguage?: string;
  englishLevel?: string;
  conductScore?: string;
  address?: string;
  guardianName?: string;
  guardianPhone?: string;
  birthOrder?: string;
  familyCircumstance?: string;
  familyOccupation?: string;
  commuteDistance?: string;
  partTimeJob?: string;
  desiredClubCommittee?: string;
  preferredSport?: string;
  talent?: string;
  expectedCredits?: string;
  itCertPlan?: string;
  socialWorkDays?: string;
  studentPosition?: string;
  workExperiences?: Array<unknown>;
  scholarships?: Array<unknown>;
  hometown?: string;
  hobbies?: string;
  favoriteSubjects?: string;
  researchTopic?: string;
  internshipPlace?: string;
  academicProgress?: AcademicProgress;
}

export type WorkspaceTab =
  | 'overview'
  | 'students'
  | 'personal_family'
  | 'activities'
  | 'progress'
  | 'bdu_sync'
  | 'export_html';
