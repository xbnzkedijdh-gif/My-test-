export type { ClassCurriculum, SubjectInfo, BoardInfo } from '../data/curriculum.ts';
export { BOARDS, ALLOWED_CLASSES } from '../data/curriculum.ts';

export type UserRole = 'student' | 'admin';

export type EducationalBoard = 'BIHAR_BOARD';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studentClass?: number; // 9 to 12
  board?: string; // BIHAR_BOARD
  schoolName?: string;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type QuestionStatus = 'published' | 'draft' | 'pending_review' | 'rejected';

export interface Question {
  id: string;
  classNum: number; // 9 to 12
  subject: string;
  chapter: string;
  difficulty: DifficultyLevel;
  board?: string; // BIHAR_BOARD
  questionText: string;
  questionTextHi?: string; // Hindi translation
  imageUrl?: string;
  options: [string, string, string, string];
  optionsHi?: [string, string, string, string]; // Hindi options
  correctOptionIndex: number; // 0, 1, 2, or 3
  explanation: string;
  explanationHi?: string;
  marks: number;
  status: QuestionStatus;
  isAiGenerated?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface TestCategory {
  id: string;
  name: string;
  nameHi?: string;
  description: string;
  badgeColor?: string;
}

export interface OnlineTest {
  id: string;
  title: string;
  titleHi?: string;
  description: string;
  descriptionHi?: string;
  categoryId: string; // chapter_quiz, mock_test, daily_quiz, board_exam, etc.
  classNum: number;
  subject: string;
  chapter?: string;
  board?: string; // BIHAR_BOARD
  difficulty: DifficultyLevel;
  durationMinutes: number;
  totalMarks: number;
  passingPercentage: number;
  hasNegativeMarking: boolean;
  negativeMarkingValue: number; // e.g. 0.25, 0.33, 0.5
  shuffleQuestions: boolean;
  questionIds: string[];
  status: 'published' | 'draft' | 'scheduled' | 'archived';
  startDate?: string;
  endDate?: string;
  attemptLimit?: number; // 0 = unlimited
  certificateEnabled: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface StudentAnswer {
  questionId: string;
  selectedOptionIndex: number | null; // null if unanswered
  isMarkedForReview: boolean;
  timeSpentSeconds?: number;
}

export interface TestAttemptResult {
  id: string;
  testId: string;
  testTitle: string;
  studentId: string;
  studentName: string;
  studentClass: number;
  board?: string;
  totalQuestions: number;
  attemptedQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  unansweredQuestions: number;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  isPassed: boolean;
  timeTakenSeconds: number;
  completedAt: string;
  answers: {
    questionId: string;
    questionText: string;
    questionTextHi?: string;
    options: [string, string, string, string];
    optionsHi?: [string, string, string, string];
    selectedOptionIndex: number | null;
    correctOptionIndex: number;
    isCorrect: boolean;
    marksAwarded: number;
    explanation: string;
    explanationHi?: string;
  }[];
  certificateId?: string;
}

export interface StudyLink {
  id: string;
  title: string;
  titleHi?: string;
  category: 'website' | 'youtube' | 'notes_pdf' | 'study_material' | 'social' | 'support';
  url: string;
  description?: string;
  targetClass?: number | 'all';
  subject?: string;
  isActive: boolean;
  iconName?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  titleHi?: string;
  message: string;
  messageHi?: string;
  type: 'info' | 'exam' | 'material' | 'result';
  targetClass?: number | 'all';
  createdAt: string;
  linkUrl?: string;
}

export interface Bookmark {
  id: string;
  studentId: string;
  questionId: string;
  createdAt: string;
}

export interface AppSettings {
  appName: string;
  tagline: string;
  logoUrl: string;
  heroBannerUrl: string;
  announcementText: string;
  primaryColor: string;
  passingPercentage: number;
  defaultNegativeMarking: number;
  allowGuestPractice: boolean;
}

export interface StudentLoginLog {
  id: string;
  studentId: string;
  studentName: string;
  email?: string;
  phone?: string;
  studentClass?: number;
  board?: string;
  method: 'password' | 'otp' | 'register';
  loggedInAt: string;
}
