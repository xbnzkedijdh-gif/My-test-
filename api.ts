import {
  User,
  Question,
  OnlineTest,
  TestCategory,
  TestAttemptResult,
  StudyLink,
  AppNotification,
  AppSettings,
  ClassCurriculum,
  StudentLoginLog
} from '../types/index.ts';
import { auth } from '../firebase.ts';
import { firestoreService } from './firestoreService.ts';

const API_BASE = '/api';

function hasLocalToken(): boolean {
  return Boolean(localStorage.getItem('medha_token'));
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('medha_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function parseJsonSafe(res: Response, fallbackError: string) {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(res.ok ? 'Invalid server response format' : fallbackError);
  }
  if (!res.ok) {
    throw new Error(data?.error || fallbackError);
  }
  return data;
}

export const api = {
  // Auth
  async register(data: { name: string; email: string; password: string; studentClass: number; board?: string; schoolName?: string; phone?: string }) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJsonSafe(res, 'Registration failed') as Promise<{ token: string; user: User }>;
  },

  async login(data: { email: string; password: string; loginAsAdmin?: boolean }) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJsonSafe(res, 'Login failed') as Promise<{ token: string; user: User }>;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword })
    });
    return parseJsonSafe(res, 'Failed to change password');
  },

  async sendOtp(phone: string): Promise<{ success: boolean; smsDelivered?: boolean; smsNote?: string; existingStudent: boolean; expiresInSeconds: number; otpPreview?: string }> {
    const res = await fetch(`${API_BASE}/auth/otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
    return parseJsonSafe(res, 'Failed to send OTP');
  },

  async verifyOtp(data: { phone: string; otp: string; name?: string; studentClass?: number; board?: string; schoolName?: string }): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJsonSafe(res, 'OTP verification failed');
  },

  async getCurrentUser() {
    if (!hasLocalToken()) return null;
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user as User;
  },

  async updateProfile(data: { avatarUrl?: string; name?: string }): Promise<{ user: User }> {
    if (auth.currentUser) {
      await firestoreService.updateUserProfile(auth.currentUser.uid, data);
      if (hasLocalToken()) {
        try {
          await fetch(`${API_BASE}/auth/profile`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
          });
        } catch {
          // ignore local mirror failure when using cloud auth
        }
      }
      const synced = await firestoreService.syncGoogleUserProfile(auth.currentUser);
      return { user: synced };
    }

    const res = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return parseJsonSafe(res, 'Failed to update profile') as Promise<{ user: User }>;
  },

  async logout() {
    try {
      if (hasLocalToken()) {
        await fetch(`${API_BASE}/auth/logout`, {
          method: 'POST',
          headers: getAuthHeaders()
        });
      }
    } catch (_) {}
    localStorage.removeItem('medha_token');
    try {
      await firestoreService.signOut();
    } catch (_) {}
  },

  // Curriculum & Categories
  async getCurriculum(): Promise<ClassCurriculum[]> {
    const res = await fetch(`${API_BASE}/curriculum`);
    return res.json();
  },

  async getCategories(): Promise<TestCategory[]> {
    try {
      const cloudCats = await firestoreService.getCategories();
      if (cloudCats.length > 0) return cloudCats;
    } catch (e) {
      console.warn('Firestore categories fallback to API:', e);
    }
    const res = await fetch(`${API_BASE}/categories`);
    return res.json();
  },

  async saveCategory(cat: Partial<TestCategory>): Promise<TestCategory> {
    if (firestoreService.isFirebaseAdmin()) {
      const saved = await firestoreService.saveCategory(cat);
      if (hasLocalToken()) {
        fetch(`${API_BASE}/categories`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(saved)
        }).catch(() => {});
      }
      return saved;
    }
    const res = await fetch(`${API_BASE}/categories`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(cat)
    });
    return res.json();
  },

  async deleteCategory(id: string): Promise<void> {
    if (firestoreService.isFirebaseAdmin()) {
      await firestoreService.deleteCategory(id);
    }
    if (hasLocalToken()) {
      await fetch(`${API_BASE}/categories/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      }).catch(() => {});
    }
  },

  // Questions
  async getQuestions(params?: { classNum?: number; subject?: string; chapter?: string; difficulty?: string; status?: string; search?: string; board?: string; forAdmin?: boolean }): Promise<Question[]> {
    try {
      const cloudQs = await firestoreService.getQuestions(params);
      if (cloudQs.length > 0) return cloudQs;
    } catch (e) {
      console.warn('Firestore questions fallback to API:', e);
    }

    const query = new URLSearchParams();
    if (params?.classNum) query.set('classNum', String(params.classNum));
    if (params?.subject) query.set('subject', params.subject);
    if (params?.chapter) query.set('chapter', params.chapter);
    if (params?.difficulty) query.set('difficulty', params.difficulty);
    if (params?.board) query.set('board', params.board);
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.forAdmin) query.set('forAdmin', 'true');

    const res = await fetch(`${API_BASE}/questions?${query.toString()}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async createQuestion(q: Partial<Question>): Promise<{ question: Question; hasDuplicates: boolean; duplicatesCount: number }> {
    if (firestoreService.isFirebaseAdmin()) {
      const saved = await firestoreService.saveQuestion(q, false);
      if (hasLocalToken()) {
        fetch(`${API_BASE}/questions`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(saved)
        }).catch(() => {});
      }
      return { question: saved, hasDuplicates: false, duplicatesCount: 0 };
    }

    const res = await fetch(`${API_BASE}/questions`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(q)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to create question');
    }
    return res.json();
  },

  async updateQuestion(id: string, updates: Partial<Question>): Promise<Question> {
    if (firestoreService.isFirebaseAdmin()) {
      const saved = await firestoreService.saveQuestion({ ...updates, id }, true);
      if (hasLocalToken()) {
        fetch(`${API_BASE}/questions/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(updates)
        }).catch(() => {});
      }
      return saved;
    }

    const res = await fetch(`${API_BASE}/questions/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates)
    });
    return res.json();
  },

  async deleteQuestion(id: string): Promise<void> {
    if (firestoreService.isFirebaseAdmin()) {
      await firestoreService.deleteQuestion(id);
    }
    if (hasLocalToken()) {
      await fetch(`${API_BASE}/questions/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      }).catch(() => {});
    }
  },

  async approveQuestion(id: string, action: 'approve' | 'reject' | 'publish'): Promise<Question> {
    if (firestoreService.isFirebaseAdmin()) {
      const nextStatus = action === 'reject' ? 'rejected' : 'published';
      const existing = (await firestoreService.getQuestions({ forAdmin: true })).find((q) => q.id === id);
      if (existing) {
        return firestoreService.saveQuestion({ ...existing, status: nextStatus }, true);
      }
    }

    const res = await fetch(`${API_BASE}/questions/${id}/approve`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ action })
    });
    return res.json();
  },

  async checkDuplicates(questionText: string, excludeId?: string): Promise<{ duplicates: Question[] }> {
    const res = await fetch(`${API_BASE}/questions/check-duplicates`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ questionText, excludeId })
    });
    return res.json();
  },

  async generateAiQuestions(data: { classNum: number; subject: string; chapter: string; difficulty: string; count: number; language?: string; board?: string }): Promise<{ questions: Question[]; count: number }> {
    const res = await fetch(`${API_BASE}/questions/ai-generate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'AI question generation failed');
    }
    const result = await res.json();
    if (firestoreService.isFirebaseAdmin() && Array.isArray(result.questions)) {
      await Promise.all(
        result.questions.map((q: Question) => firestoreService.saveQuestion(q, false).catch(() => null))
      );
    }
    return result;
  },

  async bulkImportQuestions(questions: any[]): Promise<{ success: boolean; count: number }> {
    if (firestoreService.isFirebaseAdmin()) {
      let count = 0;
      for (const q of questions.slice(0, 100)) {
        await firestoreService.saveQuestion({ ...q, status: q.status || 'published' }, false);
        count++;
      }
      return { success: true, count };
    }

    const res = await fetch(`${API_BASE}/questions/bulk-import`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ questions })
    });
    return res.json();
  },

  // Tests
  async getTests(params?: { classNum?: number; subject?: string; categoryId?: string; status?: string; search?: string; board?: string; forAdmin?: boolean }): Promise<OnlineTest[]> {
    try {
      const cloudTests = await firestoreService.getTests(params);
      if (cloudTests.length > 0) return cloudTests;
    } catch (e) {
      console.warn('Firestore tests fallback to API:', e);
    }

    const query = new URLSearchParams();
    if (params?.classNum) query.set('classNum', String(params.classNum));
    if (params?.subject) query.set('subject', params.subject);
    if (params?.categoryId) query.set('categoryId', params.categoryId);
    if (params?.board) query.set('board', params.board);
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.forAdmin) query.set('forAdmin', 'true');

    const res = await fetch(`${API_BASE}/tests?${query.toString()}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async getTestById(id: string): Promise<OnlineTest & { questions: Question[] }> {
    try {
      const cloudTest = await firestoreService.getTestById(id);
      if (cloudTest && cloudTest.questions.length > 0) return cloudTest;
    } catch (e) {
      console.warn('Firestore getTestById fallback to API:', e);
    }

    const res = await fetch(`${API_BASE}/tests/${id}`);
    if (!res.ok) throw new Error('Test not found');
    return res.json();
  },

  async createTest(data: Partial<OnlineTest>): Promise<OnlineTest> {
    if (firestoreService.isFirebaseAdmin()) {
      const saved = await firestoreService.saveTest(data, false);
      if (hasLocalToken()) {
        fetch(`${API_BASE}/tests`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(saved)
        }).catch(() => {});
      }
      return saved;
    }

    const res = await fetch(`${API_BASE}/tests`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to create test');
    }
    return res.json();
  },

  async updateTest(id: string, updates: Partial<OnlineTest>): Promise<OnlineTest> {
    if (firestoreService.isFirebaseAdmin()) {
      const saved = await firestoreService.saveTest({ ...updates, id }, true);
      if (hasLocalToken()) {
        fetch(`${API_BASE}/tests/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(updates)
        }).catch(() => {});
      }
      return saved;
    }

    const res = await fetch(`${API_BASE}/tests/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates)
    });
    return res.json();
  },

  async deleteTest(id: string): Promise<void> {
    if (firestoreService.isFirebaseAdmin()) {
      await firestoreService.deleteTest(id);
    }
    if (hasLocalToken()) {
      await fetch(`${API_BASE}/tests/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      }).catch(() => {});
    }
  },

  async submitTest(testId: string, data: { answers: { questionId: string; selectedOptionIndex: number | null }[]; timeTakenSeconds: number; studentName?: string; guestClass?: number }): Promise<TestAttemptResult> {
    let result: TestAttemptResult;
    const res = await fetch(`${API_BASE}/tests/${testId}/submit`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Test evaluation failed');
    }
    result = await res.json();

    if (auth.currentUser) {
      try {
        await firestoreService.saveAttempt(result);
      } catch (cloudErr) {
        console.warn('Could not persist attempt to Firestore:', cloudErr);
      }
    }
    return result;
  },

  // Attempts
  async getAttempts(params?: { studentId?: string; testId?: string; studentClass?: number }): Promise<TestAttemptResult[]> {
    if (auth.currentUser) {
      try {
        const cloudAttempts = await firestoreService.getAttempts(params);
        if (cloudAttempts.length > 0) return cloudAttempts;
      } catch (e) {
        console.warn('Firestore attempts fallback to API:', e);
      }
    }

    const query = new URLSearchParams();
    if (params?.studentId) query.set('studentId', params.studentId);
    if (params?.testId) query.set('testId', params.testId);
    if (params?.studentClass) query.set('studentClass', String(params.studentClass));

    const res = await fetch(`${API_BASE}/attempts?${query.toString()}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async getAttemptById(id: string): Promise<TestAttemptResult> {
    const res = await fetch(`${API_BASE}/attempts/${id}`);
    return res.json();
  },

  // Student stats
  async getStudentStats(studentId: string) {
    const res = await fetch(`${API_BASE}/students/${studentId}/stats`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async getStudents(): Promise<User[]> {
    const merged: Record<string, User> = {};
    if (firestoreService.isFirebaseAdmin()) {
      try {
        const cloudStudents = await firestoreService.getStudents();
        cloudStudents.forEach((s) => {
          merged[s.id] = s;
        });
      } catch (e) {
        console.warn('Firestore students error:', e);
      }
    }
    if (hasLocalToken()) {
      try {
        const res = await fetch(`${API_BASE}/students`, { headers: getAuthHeaders() });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            data.forEach((s: User) => {
              if (!merged[s.id]) merged[s.id] = s;
            });
          }
        }
      } catch (_) {}
    }
    return Object.values(merged);
  },

  async getStudentLoginLogs(): Promise<StudentLoginLog[]> {
    const allLogs: StudentLoginLog[] = [];
    if (firestoreService.isFirebaseAdmin()) {
      try {
        const cloudLogs = await firestoreService.getStudentLoginLogs();
        allLogs.push(...cloudLogs);
      } catch (e) {
        console.warn('Firestore loginLogs error:', e);
      }
    }
    if (hasLocalToken()) {
      try {
        const res = await fetch(`${API_BASE}/admin/student-logins`, { headers: getAuthHeaders() });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            data.forEach((l: StudentLoginLog) => {
              if (!allLogs.some((existing) => existing.id === l.id)) {
                allLogs.push(l);
              }
            });
          }
        }
      } catch (_) {}
    }
    return allLogs.sort((a, b) => new Date(b.loggedInAt).getTime() - new Date(a.loggedInAt).getTime());
  },

  async updateStudent(id: string, updates: Partial<User>): Promise<User> {
    if (firestoreService.isFirebaseAdmin()) {
      await firestoreService.updateStudent(id, updates);
    }
    if (hasLocalToken()) {
      const res = await fetch(`${API_BASE}/students/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates)
      });
      if (res.ok) return res.json();
    }
    return { id, name: updates.name || 'Student', email: '', role: 'student', isActive: updates.isActive ?? true, createdAt: new Date().toISOString() };
  },

  // Bookmarks
  async getBookmarks(): Promise<Question[]> {
    if (auth.currentUser) {
      try {
        const cloudBms = await firestoreService.getBookmarks();
        if (cloudBms.length > 0) return cloudBms;
      } catch (e) {
        console.warn('Firestore bookmarks fallback:', e);
      }
    }
    if (!hasLocalToken()) return [];
    const res = await fetch(`${API_BASE}/bookmarks`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async toggleBookmark(questionId: string): Promise<{ bookmarked: boolean }> {
    if (auth.currentUser) {
      return firestoreService.toggleBookmark(questionId);
    }
    const res = await fetch(`${API_BASE}/bookmarks/toggle`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ questionId })
    });
    return res.json();
  },

  // Links
  async getLinks(category?: string, targetClass?: number): Promise<StudyLink[]> {
    try {
      const cloudLinks = await firestoreService.getLinks(category, firestoreService.isFirebaseAdmin());
      if (cloudLinks.length > 0) return cloudLinks;
    } catch (e) {
      console.warn('Firestore links fallback to API:', e);
    }

    const query = new URLSearchParams();
    if (category) query.set('category', category);
    if (targetClass) query.set('targetClass', String(targetClass));

    const res = await fetch(`${API_BASE}/links?${query.toString()}`);
    return res.json();
  },

  async saveLink(link: Partial<StudyLink>): Promise<StudyLink> {
    if (firestoreService.isFirebaseAdmin()) {
      const saved = await firestoreService.saveLink(link);
      if (hasLocalToken()) {
        fetch(`${API_BASE}/links`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(saved)
        }).catch(() => {});
      }
      return saved;
    }

    const res = await fetch(`${API_BASE}/links`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(link)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save link');
    }
    return res.json();
  },

  async deleteLink(id: string): Promise<void> {
    if (firestoreService.isFirebaseAdmin()) {
      await firestoreService.deleteLink(id);
    }
    if (hasLocalToken()) {
      const res = await fetch(`${API_BASE}/links/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      if (!res.ok && !firestoreService.isFirebaseAdmin()) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete link');
      }
    }
  },

  // Notifications
  async getNotifications(targetClass?: number): Promise<AppNotification[]> {
    try {
      const cloudNotifs = await firestoreService.getNotifications();
      if (cloudNotifs.length > 0) return cloudNotifs;
    } catch (e) {
      console.warn('Firestore notifications fallback:', e);
    }

    const query = new URLSearchParams();
    if (targetClass) query.set('targetClass', String(targetClass));
    const res = await fetch(`${API_BASE}/notifications?${query.toString()}`);
    return res.json();
  },

  async saveNotification(n: Partial<AppNotification>): Promise<AppNotification> {
    if (firestoreService.isFirebaseAdmin()) {
      const saved = await firestoreService.saveNotification(n);
      if (hasLocalToken()) {
        fetch(`${API_BASE}/notifications`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(saved)
        }).catch(() => {});
      }
      return saved;
    }

    const res = await fetch(`${API_BASE}/notifications`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(n)
    });
    return res.json();
  },

  async deleteNotification(id: string): Promise<void> {
    if (firestoreService.isFirebaseAdmin()) {
      await firestoreService.deleteNotification(id);
    }
    if (hasLocalToken()) {
      await fetch(`${API_BASE}/notifications/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      }).catch(() => {});
    }
  },

  // Leaderboard
  async getLeaderboard(testId?: string, classNum?: number) {
    try {
      const cloudLb = await firestoreService.getLeaderboard(testId, classNum);
      if (cloudLb.length > 0) return cloudLb;
    } catch (e) {
      console.warn('Firestore leaderboard fallback:', e);
    }

    const query = new URLSearchParams();
    if (testId) query.set('testId', testId);
    if (classNum) query.set('classNum', String(classNum));
    const res = await fetch(`${API_BASE}/leaderboard?${query.toString()}`);
    return res.json();
  },

  // Settings
  async getSettings(): Promise<AppSettings> {
    try {
      const cloudSettings = await firestoreService.getSettings();
      if (cloudSettings) return cloudSettings;
    } catch (e) {
      console.warn('Firestore settings fallback:', e);
    }

    const res = await fetch(`${API_BASE}/settings`);
    return res.json();
  },

  async updateSettings(settings: Partial<AppSettings>): Promise<AppSettings> {
    if (firestoreService.isFirebaseAdmin()) {
      const saved = await firestoreService.updateSettings(settings);
      if (hasLocalToken()) {
        fetch(`${API_BASE}/settings`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(settings)
        }).catch(() => {});
      }
      return saved;
    }

    const res = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(settings)
    });
    return res.json();
  },

  // Cloud Sync helper for Admin
  async syncAllPortalDataToCloud(): Promise<{ questions: number; tests: number; links: number }> {
    const [categories, questions, tests, links, notifications, settings] = await Promise.all([
      fetch(`${API_BASE}/categories`).then((r) => r.json()).catch(() => []),
      fetch(`${API_BASE}/questions?status=all`).then((r) => r.json()).catch(() => []),
      fetch(`${API_BASE}/tests?status=all`).then((r) => r.json()).catch(() => []),
      fetch(`${API_BASE}/links`).then((r) => r.json()).catch(() => []),
      fetch(`${API_BASE}/notifications`).then((r) => r.json()).catch(() => []),
      fetch(`${API_BASE}/settings`).then((r) => r.json()).catch(() => ({
        appName: 'My Test',
        tagline: 'Bihar Board (BSEB) Class 9-12 Examination Portal',
        logoUrl: '',
        heroBannerUrl: '',
        announcementText: '',
        primaryColor: '#4f46e5',
        passingPercentage: 40,
        defaultNegativeMarking: 0.25,
        allowGuestPractice: true
      }))
    ]);

    return firestoreService.syncDataToCloud({
      categories: Array.isArray(categories) ? categories : [],
      questions: Array.isArray(questions) ? questions : [],
      tests: Array.isArray(tests) ? tests : [],
      links: Array.isArray(links) ? links : [],
      notifications: Array.isArray(notifications) ? notifications : [],
      settings
    });
  },

  // Backup & Restore
  async getBackup(): Promise<any> {
    const res = await fetch(`${API_BASE}/db/backup`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async restoreBackup(backupData: any): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/db/restore`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ backupData })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Restore failed');
    }
    return res.json();
  },

  // Offline sync
  async syncOfflineAttempts(attempts: any[]): Promise<{ success: boolean; count: number }> {
    const res = await fetch(`${API_BASE}/offline/sync`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ attempts })
    });
    return res.json();
  }
};
