import {
  User as FirebaseUser,
  signInWithPopup,
  signOut as firebaseSignOut
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  writeBatch,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import {
  db,
  auth,
  googleProvider,
  ADMIN_EMAIL,
  OperationType,
  handleFirestoreError
} from '../firebase.ts';
import {
  User,
  Question,
  OnlineTest,
  TestCategory,
  TestAttemptResult,
  StudyLink,
  AppNotification,
  AppSettings,
  StudentLoginLog
} from '../types/index.ts';

function clampStr(val: unknown, max: number): string {
  const s = typeof val === 'string' ? val : String(val ?? '');
  return s.slice(0, max);
}

function sanitizeId(id: string | undefined, prefix: string): string {
  const clean = (id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 72);
  if (clean.length > 0) return clean;
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function clampClass(c: unknown): number {
  const n = Number(c);
  if (n >= 9 && n <= 12) return n;
  return 10;
}

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof (val as any)?.toDate === 'function') return (val as any).toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function parseTargetClass(val: unknown): number | 'all' {
  if (val === 'all' || val === undefined || val === null || val === '') return 'all';
  const n = Number(val);
  return n >= 9 && n <= 12 ? n : 'all';
}

function isFirebaseAdmin(): boolean {
  const u = auth.currentUser;
  return Boolean(u && u.emailVerified && u.email?.toLowerCase() === ADMIN_EMAIL);
}

function isAlreadyFormattedFirestoreError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return err.message.startsWith('{') && err.message.includes('"operationType"');
}

const inFlightUserSync = new Map<string, Promise<User>>();

export const firestoreService = {
  isAuthenticated(): boolean {
    return Boolean(auth.currentUser);
  },

  isFirebaseAdmin,

  async signInWithGoogle(): Promise<User> {
    const cred = await signInWithPopup(auth, googleProvider);
    return this.syncGoogleUserProfile(cred.user);
  },

  async signOut(): Promise<void> {
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
  },

  async syncGoogleUserProfile(fbUser: FirebaseUser): Promise<User> {
    const uid = fbUser.uid;
    const existingSync = inFlightUserSync.get(uid);
    if (existingSync) {
      return existingSync;
    }

    const runSync = async (): Promise<User> => {
      const isAdminAccount = Boolean(
        fbUser.emailVerified && fbUser.email?.toLowerCase() === ADMIN_EMAIL
      );
      const userPath = `users/${uid}`;
      const privatePath = `users/${uid}/private/info`;

      let userSnap;
      try {
        userSnap = await getDoc(doc(db, 'users', uid));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, userPath);
      }

      let profileData: any;
      let privateData: any = {};

      if (userSnap.exists()) {
        profileData = userSnap.data();
        if (isAdminAccount && profileData.role !== 'admin') {
          try {
            await setDoc(doc(db, 'admins', uid), {
              email: clampStr(fbUser.email || ADMIN_EMAIL, 160),
              createdAt: serverTimestamp()
            });
            await updateDoc(doc(db, 'users', uid), {
              role: 'admin',
              updatedAt: serverTimestamp()
            });
            profileData.role = 'admin';
          } catch (promoteErr) {
            handleFirestoreError(promoteErr, OperationType.UPDATE, userPath);
          }
        }
        try {
          const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
          if (privSnap.exists()) {
            privateData = privSnap.data();
          }
        } catch (privErr) {
          handleFirestoreError(privErr, OperationType.GET, privatePath);
        }
      } else {
        if (isAdminAccount) {
          try {
            await setDoc(doc(db, 'admins', uid), {
              email: clampStr(fbUser.email || ADMIN_EMAIL, 160),
              createdAt: serverTimestamp()
            });
          } catch (adminErr) {
            handleFirestoreError(adminErr, OperationType.WRITE, `admins/${uid}`);
          }
        }

        const safeName = clampStr(
          fbUser.displayName?.trim() || fbUser.email?.split('@')[0] || 'Student',
          80
        );
        const initialProfile: Record<string, any> = {
          uid,
          name: safeName,
          role: isAdminAccount ? 'admin' : 'student',
          studentClass: 10,
          board: 'BIHAR_BOARD',
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        if (fbUser.photoURL && fbUser.photoURL.length <= 150000) {
          initialProfile.avatarUrl = fbUser.photoURL;
        }

        try {
          await setDoc(doc(db, 'users', uid), initialProfile);
        } catch (createUserErr) {
          handleFirestoreError(createUserErr, OperationType.CREATE, userPath);
        }

        const initialPrivate: Record<string, any> = {
          uid,
          email: clampStr(fbUser.email || `${uid}@student.mytest`, 160),
          phone: clampStr(fbUser.phoneNumber || '', 24),
          schoolName: isAdminAccount ? 'My Test Administration' : 'Bihar Board School',
          updatedAt: serverTimestamp()
        };
        try {
          await setDoc(doc(db, 'users', uid, 'private', 'info'), initialPrivate);
        } catch (createPrivErr) {
          handleFirestoreError(createPrivErr, OperationType.CREATE, privatePath);
        }

        profileData = initialProfile;
        privateData = initialPrivate;
      }

      const role = isAdminAccount
        ? 'admin'
        : fbUser.email?.toLowerCase() === 'xbnzkedijdh@gmail.com'
        ? 'student'
        : (profileData.role || 'student');
      const userObj: User = {
        id: uid,
        name: profileData.name || fbUser.displayName || 'User',
        email: privateData.email || fbUser.email || '',
        role,
        studentClass: profileData.studentClass || 10,
        board: profileData.board || 'BIHAR_BOARD',
        schoolName: privateData.schoolName || '',
        phone: privateData.phone || '',
        avatarUrl: profileData.avatarUrl || '',
        isActive: profileData.isActive !== false,
        createdAt: toIso(profileData.createdAt)
      };

      // Log student Google login in loginLogs
      if (role === 'student' && fbUser.emailVerified) {
        const logId = sanitizeId(`log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, 'log');
        try {
          await setDoc(doc(db, 'loginLogs', logId), {
            id: logId,
            studentId: uid,
            studentName: clampStr(userObj.name, 80),
            studentClass: clampClass(userObj.studentClass),
            board: 'BIHAR_BOARD',
            method: 'google',
            loggedInAt: serverTimestamp()
          });
        } catch (logErr) {
          console.warn('Could not write loginLog:', logErr);
        }
      }

      return userObj;
    };

    const promise = runSync()
      .catch((err) => {
        if (isAlreadyFormattedFirestoreError(err)) throw err;
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      })
      .finally(() => {
        inFlightUserSync.delete(uid);
      });

    inFlightUserSync.set(uid, promise);
    return promise;
  },

  async updateUserProfile(uid: string, updates: { avatarUrl?: string; name?: string }): Promise<void> {
    const path = `users/${uid}`;
    try {
      const payload: Record<string, any> = {
        updatedAt: serverTimestamp()
      };
      if (updates.avatarUrl !== undefined) {
        payload.avatarUrl = clampStr(updates.avatarUrl, 150000);
      }
      if (updates.name !== undefined && updates.name.trim()) {
        payload.name = clampStr(updates.name.trim(), 80);
      }
      await updateDoc(doc(db, 'users', uid), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async getStudents(): Promise<User[]> {
    if (!isFirebaseAdmin()) return [];
    const path = 'users';
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      const list: User[] = [];
      for (const d of snap.docs) {
        const data = d.data();
        if (data.role !== 'student') continue;
        let priv: any = {};
        try {
          const privSnap = await getDoc(doc(db, 'users', d.id, 'private', 'info'));
          if (privSnap.exists()) priv = privSnap.data();
        } catch {
          // skip private fetch failure on legacy docs
        }
        list.push({
          id: d.id,
          name: data.name || 'Student',
          email: priv.email || '',
          role: 'student',
          studentClass: data.studentClass || 10,
          board: data.board || 'BIHAR_BOARD',
          schoolName: priv.schoolName || '',
          phone: priv.phone || '',
          avatarUrl: data.avatarUrl || '',
          isActive: data.isActive !== false,
          createdAt: toIso(data.createdAt)
        });
      }
      return list;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async updateStudent(id: string, updates: Partial<User>): Promise<void> {
    if (!isFirebaseAdmin()) return;
    const path = `users/${id}`;
    try {
      const payload: Record<string, any> = { updatedAt: serverTimestamp() };
      if (updates.isActive !== undefined) payload.isActive = Boolean(updates.isActive);
      if (updates.name !== undefined) payload.name = clampStr(updates.name, 80);
      if (updates.studentClass !== undefined) payload.studentClass = clampClass(updates.studentClass);
      await updateDoc(doc(db, 'users', id), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async getStudentLoginLogs(): Promise<StudentLoginLog[]> {
    if (!isFirebaseAdmin()) return [];
    const path = 'loginLogs';
    try {
      const snap = await getDocs(query(collection(db, path), limit(100)));
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: data.id || d.id,
            studentId: data.studentId,
            studentName: data.studentName,
            studentClass: data.studentClass,
            board: data.board || 'BIHAR_BOARD',
            method: data.method || 'google',
            loggedInAt: toIso(data.loggedInAt)
          } as StudentLoginLog;
        })
        .sort((a, b) => new Date(b.loggedInAt).getTime() - new Date(a.loggedInAt).getTime());
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  // ---------------------------------------------------------------------------
  // Categories
  // ---------------------------------------------------------------------------
  async getCategories(): Promise<TestCategory[]> {
    const path = 'categories';
    try {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      return snap.docs.map((d) => d.data() as TestCategory);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async saveCategory(cat: Partial<TestCategory>): Promise<TestCategory> {
    const id = sanitizeId(cat.id, 'cat');
    const path = `categories/${id}`;
    const payload: Record<string, any> = {
      id,
      name: clampStr(cat.name || 'Category', 100),
      description: clampStr(cat.description || '', 400),
      badgeColor: clampStr(cat.badgeColor || 'indigo', 32)
    };
    if (cat.nameHi) payload.nameHi = clampStr(cat.nameHi, 120);
    try {
      await setDoc(doc(db, 'categories', id), payload);
      return payload as TestCategory;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteCategory(id: string): Promise<void> {
    const path = `categories/${id}`;
    try {
      await deleteDoc(doc(db, 'categories', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  // ---------------------------------------------------------------------------
  // Questions
  // ---------------------------------------------------------------------------
  async getQuestions(params?: {
    classNum?: number;
    subject?: string;
    chapter?: string;
    difficulty?: string;
    status?: string;
    search?: string;
    forAdmin?: boolean;
  }): Promise<Question[]> {
    const path = 'questions';
    try {
      const adminMode = Boolean(params?.forAdmin && isFirebaseAdmin());
      const qRef = adminMode
        ? query(collection(db, path), limit(300))
        : query(collection(db, path), where('status', '==', 'published'), limit(300));
      const snap = await getDocs(qRef);
      let items: Question[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...data,
          id: data.id || d.id,
          createdAt: toIso(data.createdAt),
          updatedAt: data.updatedAt ? toIso(data.updatedAt) : undefined
        } as Question;
      });

      if (params?.classNum) items = items.filter((q) => q.classNum === params.classNum);
      if (params?.subject && params.subject !== 'all') {
        items = items.filter((q) => q.subject.toLowerCase() === params.subject!.toLowerCase());
      }
      if (params?.chapter) {
        items = items.filter((q) => q.chapter.toLowerCase() === params.chapter!.toLowerCase());
      }
      if (params?.difficulty && params.difficulty !== 'all') {
        items = items.filter((q) => q.difficulty === params.difficulty);
      }
      if (params?.status && params.status !== 'all') {
        items = items.filter((q) => q.status === params.status);
      }
      if (params?.search) {
        const s = params.search.toLowerCase();
        items = items.filter(
          (q) =>
            q.questionText.toLowerCase().includes(s) ||
            (q.questionTextHi || '').toLowerCase().includes(s) ||
            q.chapter.toLowerCase().includes(s) ||
            q.subject.toLowerCase().includes(s)
        );
      }
      return items;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async saveQuestion(q: Partial<Question>, isUpdate = false): Promise<Question> {
    const id = sanitizeId(q.id, 'q');
    const path = `questions/${id}`;
    const opts = Array.isArray(q.options) && q.options.length === 4 ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'];
    const baseFields: Record<string, any> = {
      classNum: clampClass(q.classNum),
      subject: clampStr(q.subject || 'Science', 80),
      chapter: clampStr(q.chapter || 'Chapter 1', 160),
      difficulty: (['easy', 'medium', 'hard'].includes(String(q.difficulty)) ? q.difficulty : 'medium') as 'easy' | 'medium' | 'hard',
      board: 'BIHAR_BOARD',
      questionText: clampStr(q.questionText || 'Question', 2000),
      options: opts.map((o) => clampStr(o, 500)),
      correctOptionIndex: Math.min(Math.max(Number(q.correctOptionIndex) || 0, 0), 3),
      explanation: clampStr(q.explanation || '', 2000),
      marks: Math.min(Math.max(Number(q.marks) || 1, 1), 20),
      status: (['published', 'draft', 'pending_review', 'rejected'].includes(String(q.status)) ? q.status : 'published') as Question['status'],
      updatedAt: serverTimestamp()
    };
    if (q.questionTextHi !== undefined) baseFields.questionTextHi = clampStr(q.questionTextHi, 2000);
    if (q.imageUrl) baseFields.imageUrl = clampStr(q.imageUrl, 500);
    if (Array.isArray(q.optionsHi) && q.optionsHi.length === 4) {
      baseFields.optionsHi = q.optionsHi.map((o) => clampStr(o, 500));
    }
    if (q.explanationHi !== undefined) baseFields.explanationHi = clampStr(q.explanationHi, 2000);

    try {
      if (isUpdate) {
        await updateDoc(doc(db, 'questions', id), baseFields);
      } else {
        const createDoc: Record<string, any> = {
          ...baseFields,
          id,
          createdAt: serverTimestamp()
        };
        if (q.isAiGenerated !== undefined) createDoc.isAiGenerated = Boolean(q.isAiGenerated);
        await setDoc(doc(db, 'questions', id), createDoc);
      }
      const savedQuestion: Question = {
        id,
        classNum: baseFields.classNum as number,
        subject: baseFields.subject as string,
        chapter: baseFields.chapter as string,
        difficulty: baseFields.difficulty as Question['difficulty'],
        board: baseFields.board as string,
        questionText: baseFields.questionText as string,
        questionTextHi: baseFields.questionTextHi as string | undefined,
        imageUrl: baseFields.imageUrl as string | undefined,
        options: baseFields.options as [string, string, string, string],
        optionsHi: baseFields.optionsHi as [string, string, string, string] | undefined,
        correctOptionIndex: baseFields.correctOptionIndex as number,
        explanation: baseFields.explanation as string,
        explanationHi: baseFields.explanationHi as string | undefined,
        marks: baseFields.marks as number,
        status: baseFields.status as Question['status'],
        isAiGenerated: q.isAiGenerated,
        createdAt: q.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      return savedQuestion;
    } catch (err) {
      handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  },

  async deleteQuestion(id: string): Promise<void> {
    const path = `questions/${id}`;
    try {
      await deleteDoc(doc(db, 'questions', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  // ---------------------------------------------------------------------------
  // Tests
  // ---------------------------------------------------------------------------
  async getTests(params?: {
    classNum?: number;
    subject?: string;
    categoryId?: string;
    status?: string;
    search?: string;
    forAdmin?: boolean;
  }): Promise<OnlineTest[]> {
    const path = 'tests';
    try {
      const adminMode = Boolean(params?.forAdmin && isFirebaseAdmin());
      const qRef = adminMode
        ? query(collection(db, path), limit(150))
        : query(collection(db, path), where('status', '==', 'published'), limit(150));
      const snap = await getDocs(qRef);
      let items: OnlineTest[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...data,
          id: data.id || d.id,
          createdAt: toIso(data.createdAt),
          updatedAt: data.updatedAt ? toIso(data.updatedAt) : undefined
        } as OnlineTest;
      });

      if (params?.classNum) items = items.filter((t) => t.classNum === params.classNum);
      if (params?.subject && params.subject !== 'all') {
        items = items.filter((t) => t.subject.toLowerCase() === params.subject!.toLowerCase());
      }
      if (params?.categoryId && params.categoryId !== 'all') {
        items = items.filter((t) => t.categoryId === params.categoryId);
      }
      if (params?.status && params.status !== 'all') {
        items = items.filter((t) => t.status === params.status);
      }
      if (params?.search) {
        const s = params.search.toLowerCase();
        items = items.filter(
          (t) =>
            t.title.toLowerCase().includes(s) ||
            (t.titleHi || '').toLowerCase().includes(s) ||
            t.subject.toLowerCase().includes(s)
        );
      }
      return items;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async getTestById(id: string): Promise<(OnlineTest & { questions: Question[] }) | null> {
    const path = `tests/${id}`;
    try {
      const testSnap = await getDoc(doc(db, 'tests', id));
      if (!testSnap.exists()) return null;
      const tData = testSnap.data();
      const qIds: string[] = Array.isArray(tData.questionIds) ? tData.questionIds.slice(0, 200) : [];
      const qDocs = await Promise.all(
        qIds.map(async (qid) => {
          try {
            const qs = await getDoc(doc(db, 'questions', qid));
            if (!qs.exists()) return null;
            const d = qs.data();
            return {
              ...d,
              id: d.id || qs.id,
              createdAt: toIso(d.createdAt),
              updatedAt: d.updatedAt ? toIso(d.updatedAt) : undefined
            } as Question;
          } catch {
            return null;
          }
        })
      );
      const questions = qDocs.filter((q): q is Question => q !== null);
      return {
        ...tData,
        id: tData.id || testSnap.id,
        createdAt: toIso(tData.createdAt),
        updatedAt: tData.updatedAt ? toIso(tData.updatedAt) : undefined,
        questions
      } as OnlineTest & { questions: Question[] };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  },

  async saveTest(t: Partial<OnlineTest>, isUpdate = false): Promise<OnlineTest> {
    const id = sanitizeId(t.id, 'test');
    const path = `tests/${id}`;
    const qIds = Array.isArray(t.questionIds) && t.questionIds.length > 0 ? t.questionIds.slice(0, 200).map((qid) => sanitizeId(qid, 'q')) : ['q_fallback'];
    const baseFields: Record<string, any> = {
      title: clampStr(t.title || 'Online Test', 200),
      description: clampStr(t.description || '', 1000),
      categoryId: sanitizeId(t.categoryId || 'chapter_quiz', 'cat'),
      classNum: clampClass(t.classNum),
      subject: clampStr(t.subject || 'Science', 80),
      board: 'BIHAR_BOARD',
      difficulty: (['easy', 'medium', 'hard'].includes(String(t.difficulty)) ? t.difficulty : 'medium') as 'easy' | 'medium' | 'hard',
      durationMinutes: Math.min(Math.max(Number(t.durationMinutes) || 15, 1), 300),
      totalMarks: Math.min(Math.max(Number(t.totalMarks) || qIds.length, 1), 1000),
      passingPercentage: Math.min(Math.max(Number(t.passingPercentage) || 40, 1), 100),
      hasNegativeMarking: Boolean(t.hasNegativeMarking),
      negativeMarkingValue: Math.min(Math.max(Number(t.negativeMarkingValue) || 0, 0), 5),
      shuffleQuestions: Boolean(t.shuffleQuestions),
      questionIds: qIds,
      status: (['published', 'draft', 'scheduled', 'archived'].includes(String(t.status)) ? t.status : 'published') as OnlineTest['status'],
      certificateEnabled: t.certificateEnabled !== false,
      updatedAt: serverTimestamp()
    };
    if (t.titleHi !== undefined) baseFields.titleHi = clampStr(t.titleHi, 200);
    if (t.descriptionHi !== undefined) baseFields.descriptionHi = clampStr(t.descriptionHi, 1000);
    if (t.chapter !== undefined) baseFields.chapter = clampStr(t.chapter, 160);
    if (t.attemptLimit !== undefined) baseFields.attemptLimit = Math.min(Math.max(Number(t.attemptLimit) || 0, 0), 100);

    try {
      if (isUpdate) {
        await updateDoc(doc(db, 'tests', id), baseFields);
      } else {
        await setDoc(doc(db, 'tests', id), {
          ...baseFields,
          id,
          createdAt: serverTimestamp()
        });
      }
      return {
        ...t,
        ...baseFields,
        id,
        createdAt: t.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      } as OnlineTest;
    } catch (err) {
      handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  },

  async deleteTest(id: string): Promise<void> {
    const path = `tests/${id}`;
    try {
      await deleteDoc(doc(db, 'tests', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  // ---------------------------------------------------------------------------
  // Attempts & Leaderboard
  // ---------------------------------------------------------------------------
  async saveAttempt(attempt: TestAttemptResult): Promise<void> {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) return;

    const id = sanitizeId(attempt.id, 'att');
    const path = `attempts/${id}`;
    try {
      // Ensure referenced test exists in Firestore before saving relational attempt
      const testSnap = await getDoc(doc(db, 'tests', attempt.testId));
      if (!testSnap.exists()) return;

      const attemptDoc: Record<string, any> = {
        id,
        testId: sanitizeId(attempt.testId, 'test'),
        testTitle: clampStr(attempt.testTitle, 200),
        studentId: fbUser.uid,
        studentName: clampStr(attempt.studentName || fbUser.displayName || 'Student', 80),
        studentClass: clampClass(attempt.studentClass),
        board: 'BIHAR_BOARD',
        totalQuestions: Math.min(Math.max(Number(attempt.totalQuestions) || 1, 1), 200),
        attemptedQuestions: Math.min(Math.max(Number(attempt.attemptedQuestions) || 0, 0), 200),
        correctAnswers: Math.min(Math.max(Number(attempt.correctAnswers) || 0, 0), 200),
        incorrectAnswers: Math.min(Math.max(Number(attempt.incorrectAnswers) || 0, 0), 200),
        unansweredQuestions: Math.min(Math.max(Number(attempt.unansweredQuestions) || 0, 0), 200),
        totalMarks: Math.min(Math.max(Number(attempt.totalMarks) || 1, 1), 1000),
        obtainedMarks: Math.min(Math.max(Number(attempt.obtainedMarks) || 0, 0), 1000),
        percentage: Math.min(Math.max(Number(attempt.percentage) || 0, 0), 100),
        isPassed: Boolean(attempt.isPassed),
        timeTakenSeconds: Math.min(Math.max(Number(attempt.timeTakenSeconds) || 0, 0), 36000),
        completedAt: serverTimestamp(),
        answers: Array.isArray(attempt.answers) && attempt.answers.length > 0 ? attempt.answers.slice(0, 200) : [{ questionId: 'none', isCorrect: false }]
      };
      if (attempt.certificateId) {
        attemptDoc.certificateId = clampStr(attempt.certificateId, 80);
      }

      await setDoc(doc(db, 'attempts', id), attemptDoc);

      const lbDoc = {
        id,
        testId: attemptDoc.testId,
        testTitle: attemptDoc.testTitle,
        studentId: fbUser.uid,
        studentName: attemptDoc.studentName,
        studentClass: attemptDoc.studentClass,
        totalMarks: attemptDoc.totalMarks,
        obtainedMarks: attemptDoc.obtainedMarks,
        percentage: attemptDoc.percentage,
        completedAt: serverTimestamp()
      };
      await setDoc(doc(db, 'leaderboard', id), lbDoc);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async getAttempts(params?: { studentId?: string }): Promise<TestAttemptResult[]> {
    const fbUser = auth.currentUser;
    if (!fbUser) return [];
    const path = 'attempts';
    try {
      const qRef =
        isFirebaseAdmin() && !params?.studentId
          ? query(collection(db, path), limit(100))
          : query(collection(db, path), where('studentId', '==', fbUser.uid), limit(100));
      const snap = await getDocs(qRef);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            ...data,
            id: data.id || d.id,
            completedAt: toIso(data.completedAt)
          } as TestAttemptResult;
        })
        .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async getLeaderboard(testId?: string, classNum?: number): Promise<any[]> {
    const path = 'leaderboard';
    try {
      const snap = await getDocs(query(collection(db, path), limit(100)));
      const map: Record<string, { studentId: string; studentName: string; studentClass: number; totalTests: number; totalScore: number; bestPercentage: number }> = {};

      for (const d of snap.docs) {
        const entry = d.data();
        if (testId && entry.testId !== testId) continue;
        if (classNum && entry.studentClass !== classNum) continue;
        const key = entry.studentId || entry.studentName;
        if (!map[key]) {
          map[key] = {
            studentId: entry.studentId,
            studentName: entry.studentName,
            studentClass: entry.studentClass,
            totalTests: 0,
            totalScore: 0,
            bestPercentage: 0
          };
        }
        map[key].totalTests += 1;
        map[key].totalScore += Number(entry.obtainedMarks) || 0;
        if ((Number(entry.percentage) || 0) > map[key].bestPercentage) {
          map[key].bestPercentage = Number(entry.percentage) || 0;
        }
      }

      return Object.values(map).sort((a, b) => b.totalScore - a.totalScore || b.bestPercentage - a.bestPercentage);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  // ---------------------------------------------------------------------------
  // Bookmarks
  // ---------------------------------------------------------------------------
  async getBookmarks(): Promise<Question[]> {
    const fbUser = auth.currentUser;
    if (!fbUser) return [];
    const path = 'bookmarks';
    try {
      const snap = await getDocs(query(collection(db, path), where('studentId', '==', fbUser.uid), limit(100)));
      const qIds = snap.docs.map((d) => d.data().questionId as string);
      const qDocs = await Promise.all(
        qIds.map(async (qid) => {
          try {
            const qSnap = await getDoc(doc(db, 'questions', qid));
            if (!qSnap.exists()) return null;
            const d = qSnap.data();
            return { ...d, id: d.id || qSnap.id, createdAt: toIso(d.createdAt) } as Question;
          } catch {
            return null;
          }
        })
      );
      return qDocs.filter((q): q is Question => q !== null);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async toggleBookmark(questionId: string): Promise<{ bookmarked: boolean }> {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) return { bookmarked: false };
    const cleanQId = sanitizeId(questionId, 'q');
    const bmId = sanitizeId(`${fbUser.uid}_${cleanQId}`, 'bm');
    const path = `bookmarks/${bmId}`;
    try {
      const existingSnap = await getDoc(doc(db, 'bookmarks', bmId));
      if (existingSnap.exists()) {
        await deleteDoc(doc(db, 'bookmarks', bmId));
        return { bookmarked: false };
      }
      await setDoc(doc(db, 'bookmarks', bmId), {
        id: bmId,
        studentId: fbUser.uid,
        questionId: cleanQId,
        createdAt: serverTimestamp()
      });
      return { bookmarked: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  // ---------------------------------------------------------------------------
  // Study Links, Notifications & Settings
  // ---------------------------------------------------------------------------
  async getLinks(category?: string, forAdmin = false): Promise<StudyLink[]> {
    const path = 'studyLinks';
    try {
      const qRef =
        forAdmin && isFirebaseAdmin()
          ? query(collection(db, path), limit(100))
          : query(collection(db, path), where('isActive', '==', true), limit(100));
      const snap = await getDocs(qRef);
      let items: StudyLink[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...data,
          id: data.id || d.id,
          targetClass: parseTargetClass(data.targetClass)
        } as StudyLink;
      });
      if (category && category !== 'all') {
        items = items.filter((l) => l.category === category);
      }
      return items;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async saveLink(link: Partial<StudyLink>): Promise<StudyLink> {
    const id = sanitizeId(link.id, 'lnk');
    const path = `studyLinks/${id}`;
    const payload: Record<string, any> = {
      id,
      title: clampStr(link.title || 'Study Link', 160),
      category: link.category || 'website',
      url: clampStr(link.url || 'https://', 500),
      targetClass: String(link.targetClass ?? 'all').slice(0, 16),
      isActive: link.isActive !== false
    };
    if (link.titleHi) payload.titleHi = clampStr(link.titleHi, 160);
    if (link.description) payload.description = clampStr(link.description, 500);
    if (link.subject) payload.subject = clampStr(link.subject, 80);
    try {
      await setDoc(doc(db, 'studyLinks', id), payload);
      return { ...payload, targetClass: parseTargetClass(payload.targetClass) } as StudyLink;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteLink(id: string): Promise<void> {
    const path = `studyLinks/${id}`;
    try {
      await deleteDoc(doc(db, 'studyLinks', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async getNotifications(): Promise<AppNotification[]> {
    const path = 'notifications';
    try {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            ...data,
            id: data.id || d.id,
            targetClass: parseTargetClass(data.targetClass),
            createdAt: toIso(data.createdAt)
          } as AppNotification;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async saveNotification(n: Partial<AppNotification>): Promise<AppNotification> {
    const id = sanitizeId(n.id, 'notif');
    const path = `notifications/${id}`;
    const baseFields: Record<string, any> = {
      title: clampStr(n.title || 'Notice', 160),
      message: clampStr(n.message || '', 1000),
      type: n.type || 'info',
      targetClass: String(n.targetClass ?? 'all').slice(0, 16)
    };
    if (n.titleHi) baseFields.titleHi = clampStr(n.titleHi, 160);
    if (n.messageHi) baseFields.messageHi = clampStr(n.messageHi, 1000);
    if (n.linkUrl) baseFields.linkUrl = clampStr(n.linkUrl, 500);

    try {
      const existingSnap = n.id ? await getDoc(doc(db, 'notifications', id)) : null;
      if (existingSnap && existingSnap.exists()) {
        await updateDoc(doc(db, 'notifications', id), baseFields);
      } else {
        await setDoc(doc(db, 'notifications', id), {
          ...baseFields,
          id,
          createdAt: serverTimestamp()
        });
      }
      return {
        ...baseFields,
        id,
        targetClass: parseTargetClass(baseFields.targetClass),
        createdAt: n.createdAt || new Date().toISOString()
      } as AppNotification;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteNotification(id: string): Promise<void> {
    const path = `notifications/${id}`;
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async getSettings(): Promise<AppSettings | null> {
    const path = 'settings/portal';
    try {
      const snap = await getDoc(doc(db, 'settings', 'portal'));
      if (!snap.exists()) return null;
      return snap.data() as AppSettings;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  },

  async updateSettings(s: Partial<AppSettings>): Promise<AppSettings> {
    const path = 'settings/portal';
    const payload: Record<string, any> = {
      appName: clampStr(s.appName || 'My Test', 80),
      tagline: clampStr(s.tagline || 'Bihar Board (BSEB) Class 9-12 Examination Portal', 200),
      logoUrl: clampStr(s.logoUrl || '', 500),
      heroBannerUrl: clampStr(s.heroBannerUrl || '', 500),
      announcementText: clampStr(s.announcementText || '', 500),
      primaryColor: clampStr(s.primaryColor || '#4f46e5', 24),
      passingPercentage: Math.min(Math.max(Number(s.passingPercentage) || 40, 1), 100),
      defaultNegativeMarking: Math.min(Math.max(Number(s.defaultNegativeMarking) || 0, 0), 5),
      allowGuestPractice: s.allowGuestPractice !== false,
      updatedAt: serverTimestamp()
    };
    try {
      await setDoc(doc(db, 'settings', 'portal'), payload);
      return payload as AppSettings;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  // ---------------------------------------------------------------------------
  // Explicit Admin Cloud Sync (Seeds / Syncs Portal Data to Firestore)
  // ---------------------------------------------------------------------------
  async syncDataToCloud(data: {
    categories: TestCategory[];
    questions: Question[];
    tests: OnlineTest[];
    links: StudyLink[];
    notifications: AppNotification[];
    settings: AppSettings;
  }): Promise<{ questions: number; tests: number; links: number }> {
    if (!isFirebaseAdmin()) {
      throw new Error('Please connect with your Admin Google account to sync data to Cloud Firestore.');
    }

    const [existingQSnap, existingTSnap, existingNSnap] = await Promise.all([
      getDocs(query(collection(db, 'questions'), limit(300))),
      getDocs(query(collection(db, 'tests'), limit(200))),
      getDocs(query(collection(db, 'notifications'), limit(100)))
    ]);
    const existingQIds = new Set(existingQSnap.docs.map((d) => d.id));
    const existingTIds = new Set(existingTSnap.docs.map((d) => d.id));
    const existingNIds = new Set(existingNSnap.docs.map((d) => d.id));

    let batch = writeBatch(db);
    let ops = 0;
    const flushBatch = async () => {
      if (ops > 0) {
        await batch.commit();
        batch = writeBatch(db);
        ops = 0;
      }
    };
    const trackOp = async () => {
      ops++;
      if (ops >= 400) {
        await flushBatch();
      }
    };

    for (const c of data.categories.slice(0, 30)) {
      const id = sanitizeId(c.id, 'cat');
      const cDoc: Record<string, any> = {
        id,
        name: clampStr(c.name, 100),
        description: clampStr(c.description || '', 400),
        badgeColor: clampStr(c.badgeColor || 'indigo', 32)
      };
      if (c.nameHi) cDoc.nameHi = clampStr(c.nameHi, 120);
      batch.set(doc(db, 'categories', id), cDoc);
      await trackOp();
    }

    for (const q of data.questions.slice(0, 150)) {
      const id = sanitizeId(q.id, 'q');
      const opts = Array.isArray(q.options) && q.options.length === 4 ? q.options : ['A', 'B', 'C', 'D'];
      const updateFields: Record<string, any> = {
        classNum: clampClass(q.classNum),
        subject: clampStr(q.subject, 80),
        chapter: clampStr(q.chapter, 160),
        difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'medium',
        board: 'BIHAR_BOARD',
        questionText: clampStr(q.questionText, 2000),
        options: opts.map((o) => clampStr(o, 500)),
        correctOptionIndex: Math.min(Math.max(Number(q.correctOptionIndex) || 0, 0), 3),
        explanation: clampStr(q.explanation || '', 2000),
        marks: Math.min(Math.max(Number(q.marks) || 1, 1), 20),
        status: ['published', 'draft', 'pending_review', 'rejected'].includes(q.status) ? q.status : 'published',
        updatedAt: serverTimestamp()
      };
      if (q.questionTextHi) updateFields.questionTextHi = clampStr(q.questionTextHi, 2000);
      if (q.imageUrl) updateFields.imageUrl = clampStr(q.imageUrl, 500);
      if (Array.isArray(q.optionsHi) && q.optionsHi.length === 4) {
        updateFields.optionsHi = q.optionsHi.map((o) => clampStr(o, 500));
      }
      if (q.explanationHi) updateFields.explanationHi = clampStr(q.explanationHi, 2000);

      if (existingQIds.has(id)) {
        batch.update(doc(db, 'questions', id), updateFields);
      } else {
        const createDoc: Record<string, any> = {
          ...updateFields,
          id,
          createdAt: serverTimestamp()
        };
        if (q.isAiGenerated !== undefined) createDoc.isAiGenerated = Boolean(q.isAiGenerated);
        batch.set(doc(db, 'questions', id), createDoc);
      }
      await trackOp();
    }

    for (const t of data.tests.slice(0, 100)) {
      const id = sanitizeId(t.id, 'test');
      const qIds = Array.isArray(t.questionIds) && t.questionIds.length > 0 ? t.questionIds.slice(0, 200).map((qid) => sanitizeId(qid, 'q')) : ['q_fallback'];
      const updateFields: Record<string, any> = {
        title: clampStr(t.title, 200),
        description: clampStr(t.description || '', 1000),
        categoryId: sanitizeId(t.categoryId || 'chapter_quiz', 'cat'),
        classNum: clampClass(t.classNum),
        subject: clampStr(t.subject, 80),
        board: 'BIHAR_BOARD',
        difficulty: ['easy', 'medium', 'hard'].includes(t.difficulty) ? t.difficulty : 'medium',
        durationMinutes: Math.min(Math.max(Number(t.durationMinutes) || 15, 1), 300),
        totalMarks: Math.min(Math.max(Number(t.totalMarks) || qIds.length, 1), 1000),
        passingPercentage: Math.min(Math.max(Number(t.passingPercentage) || 40, 1), 100),
        hasNegativeMarking: Boolean(t.hasNegativeMarking),
        negativeMarkingValue: Math.min(Math.max(Number(t.negativeMarkingValue) || 0, 0), 5),
        shuffleQuestions: Boolean(t.shuffleQuestions),
        questionIds: qIds,
        status: ['published', 'draft', 'scheduled', 'archived'].includes(t.status) ? t.status : 'published',
        certificateEnabled: t.certificateEnabled !== false,
        updatedAt: serverTimestamp()
      };
      if (t.titleHi) updateFields.titleHi = clampStr(t.titleHi, 200);
      if (t.descriptionHi) updateFields.descriptionHi = clampStr(t.descriptionHi, 1000);
      if (t.chapter) updateFields.chapter = clampStr(t.chapter, 160);
      if (t.attemptLimit !== undefined) updateFields.attemptLimit = Math.min(Math.max(Number(t.attemptLimit) || 0, 0), 100);

      if (existingTIds.has(id)) {
        batch.update(doc(db, 'tests', id), updateFields);
      } else {
        batch.set(doc(db, 'tests', id), {
          ...updateFields,
          id,
          createdAt: serverTimestamp()
        });
      }
      await trackOp();
    }

    for (const l of data.links.slice(0, 50)) {
      const id = sanitizeId(l.id, 'lnk');
      const lDoc: Record<string, any> = {
        id,
        title: clampStr(l.title, 160),
        category: l.category || 'website',
        url: clampStr(l.url, 500),
        targetClass: String(l.targetClass ?? 'all').slice(0, 16),
        isActive: l.isActive !== false
      };
      if (l.titleHi) lDoc.titleHi = clampStr(l.titleHi, 160);
      if (l.description) lDoc.description = clampStr(l.description, 500);
      if (l.subject) lDoc.subject = clampStr(l.subject, 80);
      batch.set(doc(db, 'studyLinks', id), lDoc);
      await trackOp();
    }

    for (const n of data.notifications.slice(0, 30)) {
      const id = sanitizeId(n.id, 'notif');
      const updateFields: Record<string, any> = {
        title: clampStr(n.title, 160),
        message: clampStr(n.message, 1000),
        type: n.type || 'info',
        targetClass: String(n.targetClass ?? 'all').slice(0, 16)
      };
      if (n.titleHi) updateFields.titleHi = clampStr(n.titleHi, 160);
      if (n.messageHi) updateFields.messageHi = clampStr(n.messageHi, 1000);
      if (n.linkUrl) updateFields.linkUrl = clampStr(n.linkUrl, 500);

      if (existingNIds.has(id)) {
        batch.update(doc(db, 'notifications', id), updateFields);
      } else {
        batch.set(doc(db, 'notifications', id), {
          ...updateFields,
          id,
          createdAt: serverTimestamp()
        });
      }
      await trackOp();
    }

    batch.set(doc(db, 'settings', 'portal'), {
      appName: clampStr(data.settings.appName || 'My Test', 80),
      tagline: clampStr(data.settings.tagline || '', 200),
      logoUrl: clampStr(data.settings.logoUrl || '', 500),
      heroBannerUrl: clampStr(data.settings.heroBannerUrl || '', 500),
      announcementText: clampStr(data.settings.announcementText || '', 500),
      primaryColor: clampStr(data.settings.primaryColor || '#4f46e5', 24),
      passingPercentage: Math.min(Math.max(Number(data.settings.passingPercentage) || 40, 1), 100),
      defaultNegativeMarking: Math.min(Math.max(Number(data.settings.defaultNegativeMarking) || 0, 0), 5),
      allowGuestPractice: data.settings.allowGuestPractice !== false,
      updatedAt: serverTimestamp()
    });
    ops++;

    try {
      await flushBatch();
      return {
        questions: Math.min(data.questions.length, 150),
        tests: Math.min(data.tests.length, 100),
        links: Math.min(data.links.length, 50)
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch_sync');
    }
  }
};
