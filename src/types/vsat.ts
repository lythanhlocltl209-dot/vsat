export interface TfItem {
  label?: string;
  text: string;
}

export interface McqOption {
  key: string;
  text: string;
}

export interface MatchCol1Item {
  id: string;
  text: string;
}

export interface MatchCol2Item {
  key: string;
  text: string;
}

export interface BaseQuestion {
  number?: number;
  tag?: string;
  context?: string;
  stem: string;
  image?: string;
  explanation?: string;
}

export interface TfQuestion extends BaseQuestion {
  type: 'tf';
  items: TfItem[];
  answer: boolean[];
}

export interface McqQuestion extends BaseQuestion {
  type: 'mcq';
  options: McqOption[];
  answer: string;
}

export interface MatchQuestion extends BaseQuestion {
  type: 'match';
  col1: MatchCol1Item[];
  col2: MatchCol2Item[];
  answer: Record<string, string>;
}

export interface ShortQuestion extends BaseQuestion {
  type: 'short';
  answer: string | number;
}

export type VsatQuestion = TfQuestion | McqQuestion | MatchQuestion | ShortQuestion;

export type VsatPartFilter = 'all' | 'tf' | 'mcq' | 'match' | 'short';
export type SourceFilter = 'all' | 'builtin' | 'custom';
export type StatusFilter = 'all' | 'unattempted' | 'attempted';
export type ReviewFilter = 'all' | 'incorrect' | 'correct';
export type ThemeMode = 'system' | 'light' | 'dark';
export type AdminTab = 'overview' | 'exams' | 'attempts' | 'settings';
export type ToastTone = 'info' | 'success' | 'warn' | 'error';

export interface ToastMessage {
  text: string;
  tone: ToastTone;
}

export interface RawVsatExam {
  title?: string;
  subtitle?: string;
  tag?: string;
  durationMinutes?: number;
  questions: VsatQuestion[];
}

export interface VsatExam {
  id: string;
  num: string;
  isCustom: boolean;
  title: string;
  subtitle: string;
  tag: string;
  durationMinutes: number;
  questionCount: number;
  maxScore: number;
  questions: VsatQuestion[];
  dePage?: number;
  lgPage?: number;
  hidden?: boolean;
  hasOverride?: boolean;
}

export interface ExamOverride {
  title?: string;
  subtitle?: string;
  tag?: string;
  durationMinutes?: number;
  questions?: VsatQuestion[];
  hidden?: boolean;
}

export interface AppSettings {
  brandTitle: string;
  brandSub: string;
  heroTitle: string;
  heroDesc: string;
  driveFolderUrl: string;
  driveDeId: string;
  driveLoiGiaiId: string;
  defaultDurationMinutes: number;
  allowStudentJsonImport: boolean;
  allowStudentPdfLinks: boolean;
  theme: ThemeMode;
}

export interface AdminAuthConfig {
  pinHash: string;
  salt: string;
  isDefaultPin: boolean;
  updatedAt: string;
}

export type QuestionUserAnswer =
  | Record<string, boolean>
  | Record<string, string>
  | string
  | undefined;

export type UserAnswers = Record<string, QuestionUserAnswer>;

export interface ActiveExamState {
  examId: string;
  answers: UserAnswers;
  remainingSec: number;
  paused: boolean;
}

export interface AttemptRecord {
  id: string;
  examId: string;
  examTitle: string;
  score: number;
  maxScore: number;
  fullCorrectQs: number;
  totalQ: number;
  elapsedSec: number;
  submittedAt: string;
  submittedTs?: number;
  converted10?: number;
  joke?: string;
  answers: UserAnswers;
}

export type GradeStatus = 'correct' | 'partial' | 'wrong' | 'blank';

export interface TfSubResult {
  label: string;
  user: boolean | null;
  correct: boolean;
  ok: boolean;
}

export interface MatchSubResult {
  user: string;
  correct: string;
  ok: boolean;
}

export interface TfGradeDetail {
  num: number;
  type: 'tf';
  earned: number;
  maxPts: number;
  status: GradeStatus;
  rightSubs: number;
  subRes: TfSubResult[];
}

export interface McqGradeDetail {
  num: number;
  type: 'mcq';
  earned: number;
  maxPts: number;
  status: GradeStatus;
  user: string;
  correct: string;
}

export interface MatchGradeDetail {
  num: number;
  type: 'match';
  earned: number;
  maxPts: number;
  status: GradeStatus;
  rightSubs: number;
  subRes: Record<string, MatchSubResult>;
}

export interface ShortGradeDetail {
  num: number;
  type: 'short';
  earned: number;
  maxPts: number;
  status: GradeStatus;
  user: string;
  correct: string;
}

export type QuestionGradeDetail =
  | TfGradeDetail
  | McqGradeDetail
  | MatchGradeDetail
  | ShortGradeDetail;

export interface GradeResult {
  totalPts: number;
  maxScore: number;
  p1Pts: number;
  p2Pts: number;
  p3Pts: number;
  p4Pts: number;
  p1Max: number;
  p2Max: number;
  p3Max: number;
  p4Max: number;
  fullCorrectQs: number;
  details: QuestionGradeDetail[];
}

export interface PdfExportOptions {
  studentName: string;
  studentClass: string;
  scope: 'all' | 'incorrect';
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  customExams: VsatExam[];
  examOverrides: Record<string, ExamOverride>;
  attempts: AttemptRecord[];
  settings: AppSettings;
}
