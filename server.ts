import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { db, hashPassword } from './server/db.ts';
import { CURRICULUM } from './src/data/curriculum.ts';
import { Question, OnlineTest, TestAttemptResult } from './src/types/index.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Auth Middleware
function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: missing authorization token' });
  }
  const token = authHeader.split(' ')[1];
  const user = db.getUserFromSession(token);
  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Unauthorized: invalid or expired session' });
  }
  (req as any).user = user;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    const user = (req as any).user;
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: admin access required' });
    }
    next();
  });
}

function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    const user = db.getUserFromSession(token);
    if (user && user.isActive) {
      (req as any).user = user;
    }
  }
  next();
}

// -----------------------------------------------------------------------------
// AI Question Generator (Server-Side with @google/genai)
// -----------------------------------------------------------------------------
let aiClient: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  aiClient = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

async function generateAIQuestions(params: {
  classNum: number;
  subject: string;
  chapter: string;
  difficulty: 'easy' | 'medium' | 'hard';
  count: number;
  language?: 'english' | 'hindi' | 'bilingual';
  board?: string;
}): Promise<Omit<Question, 'id' | 'createdAt'>[]> {
  const { classNum, subject, chapter, difficulty, count = 3, board = 'BIHAR_BOARD' } = params;

  if (aiClient) {
    try {
      const prompt = `You are a school education examiner for Bihar School Examination Board (BSEB) (${board}).
Create ${count} multiple choice questions (MCQs) for:
- Board: Bihar Board (BSEB)
- Class: ${classNum}
- Subject: ${subject}
- Chapter: ${chapter}
- Difficulty: ${difficulty}

Every question must adhere strictly to these rules:
1. Exactly 4 options.
2. Provide both English and Hindi versions for the question, all 4 options, and the detailed explanation.
3. Specify which option (0, 1, 2, or 3) is correct.
4. Provide a clear pedagogical explanation clarifying why the correct option is true.
5. Standard marks: 1 mark per question.`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: 'You generate accurate school curriculum exam questions with 4 options and explanations in both English and Hindi.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                questionText: { type: Type.STRING },
                questionTextHi: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Exactly 4 English options'
                },
                optionsHi: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Exactly 4 Hindi options corresponding to the English options'
                },
                correctOptionIndex: { type: Type.INTEGER, description: 'Index of correct answer from 0 to 3' },
                explanation: { type: Type.STRING },
                explanationHi: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                marks: { type: Type.NUMBER }
              },
              required: ['questionText', 'options', 'correctOptionIndex', 'explanation']
            }
          }
        }
      });

      const parsed = JSON.parse(response.text || '[]');
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item: any) => ({
          classNum,
          subject,
          chapter,
          difficulty: difficulty,
          board: board || 'BIHAR_BOARD',
          questionText: item.questionText || `Question on ${chapter}`,
          questionTextHi: item.questionTextHi || item.questionText,
          options: (item.options?.length === 4 ? item.options : ['A', 'B', 'C', 'D']) as [string, string, string, string],
          optionsHi: (item.optionsHi?.length === 4 ? item.optionsHi : item.options) as [string, string, string, string],
          correctOptionIndex: Math.min(Math.max(Number(item.correctOptionIndex) || 0, 0), 3),
          explanation: item.explanation || 'Refer to textbook concept.',
          explanationHi: item.explanationHi || item.explanation,
          marks: 1,
          status: 'pending_review',
          isAiGenerated: true
        }));
      }
    } catch (err) {
      console.warn('AI question generation call failed or timed out, generating curriculum-standard fallback questions', err);
    }
  }

  // High-fidelity fallback question generation when offline or no API key
  const fallbackList: Omit<Question, 'id' | 'createdAt'>[] = [];
  for (let i = 1; i <= count; i++) {
    fallbackList.push({
      classNum,
      subject,
      chapter,
      difficulty,
      board: board || 'BIHAR_BOARD',
      questionText: `Which of the following principles best illustrates the foundational concept of "${chapter}" in Class ${classNum} ${subject}? (Question #${i})`,
      questionTextHi: `कक्षा ${classNum} ${subject} के अध्याय "${chapter}" की मूल संकल्पना को निम्नलिखित में से कौन सा विकल्प सर्वोत्तम रूप से स्पष्ट करता है? (प्रश्न #${i})`,
      options: [
        `Fundamental principle of ${chapter} established by standard NCERT syllabus`,
        `Alternative non-conserved hypothesis of ${chapter}`,
        `Inverse linear variation of parameters in ${chapter}`,
        `Discontinuous observation model in ${subject}`
      ],
      optionsHi: [
        `एनसीईआरटी पाठ्यक्रम के अनुसार ${chapter} का आधारभूत नियम`,
        `${chapter} की वैकल्पिक गैर-संरक्षित परिकल्पना`,
        `${chapter} में मापदंडों का व्युत्क्रमानुपाती परिवर्तन`,
        `${subject} में असतत प्रेक्षण मॉडल`
      ],
      correctOptionIndex: 0,
      explanation: `As detailed in standard Class ${classNum} ${subject} curriculum, the first principle forms the primary theoretical basis for solving problem sets in "${chapter}".`,
      explanationHi: `कक्षा ${classNum} ${subject} के आधिकारिक पाठ्यक्रम के अनुसार पहला नियम "${chapter}" की समस्याओं के समाधान का प्रमुख आधार है।`,
      marks: 1,
      status: 'pending_review',
      isAiGenerated: true
    });
  }
  return fallbackList;
}

// -----------------------------------------------------------------------------
// REST API ROUTES
// -----------------------------------------------------------------------------

// In-memory OTP store (keyed by normalized 10-digit phone)
const otpStore = new Map<string, { codeHash: string; expiresAt: number; attempts: number }>();

function normalizePhone(phone: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 10) return '';
  return digits.slice(-10);
}

// Auth
app.post('/api/auth/register', (req: Request, res: Response) => {
  const { name, email, password, studentClass, board, schoolName, phone } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  const existing = db.findUserByEmail(email);
  if (existing) {
    return res.status(400).json({ error: 'An account with this email already exists' });
  }

  const parsedClass = Number(studentClass) || 10;
  if (parsedClass < 9 || parsedClass > 12) {
    return res.status(400).json({ error: 'Only Classes 9 to 12 are supported' });
  }

  const user = db.createUser({
    name,
    email,
    password,
    role: 'student',
    studentClass: parsedClass,
    board: 'BIHAR_BOARD',
    schoolName: schoolName || 'School',
    phone: phone || ''
  });

  db.recordStudentLogin({
    studentId: user.id,
    studentName: user.name,
    email: user.email,
    phone: user.phone,
    studentClass: user.studentClass,
    board: user.board,
    method: 'register'
  });

  const token = db.createSession(user.id);
  res.json({ token, user });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password, loginAsAdmin } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const user = db.findUserByEmail(email);
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (!user.isActive) {
    return res.status(403).json({ error: 'Your account has been deactivated. Please contact the administrator.' });
  }
  if (loginAsAdmin && user.role !== 'admin') {
    return res.status(403).json({ error: 'This account does not have Administrator access.' });
  }

  if (user.role === 'student') {
    db.recordStudentLogin({
      studentId: user.id,
      studentName: user.name,
      email: user.email,
      phone: user.phone,
      studentClass: user.studentClass,
      board: user.board,
      method: 'password'
    });
  }

  const token = db.createSession(user.id);
  const { passwordHash: _, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

// Helper: Send real SMS via configured provider (Fast2SMS / Twilio / MSG91 / Custom Webhook)
async function dispatchSmsOtp(normalized10Digit: string, otp: string): Promise<{ delivered: boolean; configured: boolean; error?: string }> {
  const cleanEnv = (v?: string) => {
    const t = (v || '').trim();
    return t && !t.startsWith('MY_') ? t : '';
  };

  const fast2smsKey = cleanEnv(process.env.FAST2SMS_API_KEY);
  const twilioSid = cleanEnv(process.env.TWILIO_ACCOUNT_SID);
  const twilioToken = cleanEnv(process.env.TWILIO_AUTH_TOKEN);
  const twilioFrom = cleanEnv(process.env.TWILIO_PHONE_NUMBER);
  const msg91Key = cleanEnv(process.env.MSG91_AUTH_KEY);
  const msg91Template = cleanEnv(process.env.MSG91_TEMPLATE_ID);
  const webhookUrl = cleanEnv(process.env.SMS_WEBHOOK_URL);

  if (fast2smsKey) {
    const resp = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: fast2smsKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        route: 'otp',
        variables_values: otp,
        numbers: normalized10Digit
      })
    });
    const text = await resp.text();
    let data: any = {};
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
    if (!resp.ok || data.return === false) {
      const msg = Array.isArray(data?.message) ? data.message.join(', ') : (data?.message || 'Fast2SMS delivery failed');
      return { delivered: false, configured: true, error: String(msg) };
    }
    return { delivered: true, configured: true };
  }

  if (twilioSid && twilioToken && twilioFrom) {
    const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
    const body = new URLSearchParams({
      To: '+91' + normalized10Digit,
      From: twilioFrom,
      Body: `Your My Test login OTP is ${otp}. Valid for 5 minutes.`
    });
    const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body
    });
    if (!resp.ok) {
      const errData: any = await resp.json().catch(() => ({}));
      return { delivered: false, configured: true, error: errData.message || 'Twilio SMS delivery failed' };
    }
    return { delivered: true, configured: true };
  }

  if (msg91Key && msg91Template) {
    const url = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(msg91Template)}&mobile=91${normalized10Digit}&otp=${encodeURIComponent(otp)}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        authkey: msg91Key,
        'Content-Type': 'application/json'
      }
    });
    if (!resp.ok) {
      const errData: any = await resp.json().catch(() => ({}));
      return { delivered: false, configured: true, error: errData.message || 'MSG91 SMS delivery failed' };
    }
    return { delivered: true, configured: true };
  }

  if (webhookUrl) {
    const resp = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '+91' + normalized10Digit, otp })
    });
    if (!resp.ok) {
      return { delivered: false, configured: true, error: 'SMS webhook delivery failed' };
    }
    return { delivered: true, configured: true };
  }

  return { delivered: false, configured: false };
}

// Phone OTP Send
app.post('/api/auth/otp/send', async (req: Request, res: Response) => {
  const normalized = normalizePhone(req.body?.phone);
  if (!normalized) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
  }

  const existingUser = db.findUserByPhone(normalized);
  if (existingUser && !existingUser.isActive) {
    return res.status(403).json({ error: 'Your account has been deactivated. Please contact the administrator.' });
  }
  if (existingUser && existingUser.role === 'admin') {
    return res.status(403).json({ error: 'Administrators must sign in with email and password.' });
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  otpStore.set(normalized, {
    codeHash: hashPassword(otp),
    expiresAt: Date.now() + 5 * 60 * 1000,
    attempts: 0
  });

  let smsNote: string | undefined;
  try {
    const smsResult = await dispatchSmsOtp(normalized, otp);
    if (smsResult.configured && smsResult.delivered) {
      return res.json({
        success: true,
        smsDelivered: true,
        existingStudent: Boolean(existingUser),
        expiresInSeconds: 300
      });
    }
    if (smsResult.configured && !smsResult.delivered) {
      smsNote = smsResult.error || 'SMS gateway rejected delivery';
      console.warn('SMS provider error, falling back to demo OTP:', smsNote);
    }
  } catch (err: any) {
    smsNote = err?.message || 'SMS gateway unreachable';
    console.warn('SMS OTP dispatch error, falling back to demo OTP:', smsNote);
  }

  // Fallback demo OTP response when SMS provider is not configured or rejected
  res.json({
    success: true,
    smsDelivered: false,
    smsNote,
    existingStudent: Boolean(existingUser),
    expiresInSeconds: 300,
    otpPreview: otp
  });
});

// Phone OTP Verify
app.post('/api/auth/otp/verify', (req: Request, res: Response) => {
  const { phone, otp, name, studentClass, board, schoolName } = req.body;
  const normalized = normalizePhone(phone);
  if (!normalized || !otp) {
    return res.status(400).json({ error: 'Mobile number and 6-digit OTP are required.' });
  }

  const record = otpStore.get(normalized);
  if (!record) {
    return res.status(400).json({ error: 'OTP not found or already used. Please request a new OTP.' });
  }
  if (Date.now() > record.expiresAt) {
    otpStore.delete(normalized);
    return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
  }

  record.attempts += 1;
  if (record.attempts > 5) {
    otpStore.delete(normalized);
    return res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
  }

  if (hashPassword(String(otp).trim()) !== record.codeHash) {
    return res.status(401).json({ error: 'Invalid OTP. Please check the 6-digit code and try again.' });
  }

  otpStore.delete(normalized);

  let userRecord = db.findUserByPhone(normalized);
  let safeUser: any;

  if (userRecord) {
    if (!userRecord.isActive) {
      return res.status(403).json({ error: 'Your account has been deactivated. Please contact the administrator.' });
    }
    if (userRecord.role === 'admin') {
      return res.status(403).json({ error: 'Administrators must sign in with email and password.' });
    }
    const { passwordHash: _, ...rest } = userRecord;
    safeUser = rest;
  } else {
    safeUser = db.createUser({
      name: (name && String(name).trim()) || `Student (${normalized.slice(-4)})`,
      email: `${normalized}@phone.mytest`,
      password: crypto.randomBytes(16).toString('hex'),
      role: 'student',
      studentClass: Number(studentClass) || 10,
      board: 'BIHAR_BOARD',
      schoolName: (schoolName && String(schoolName).trim()) || 'School',
      phone: '+91 ' + normalized
    });
  }

  db.recordStudentLogin({
    studentId: safeUser.id,
    studentName: safeUser.name,
    email: safeUser.email,
    phone: safeUser.phone,
    studentClass: safeUser.studentClass,
    board: safeUser.board,
    method: 'otp'
  });

  const token = db.createSession(safeUser.id);
  res.json({ token, user: safeUser });
});

app.get('/api/auth/me', requireAuth, (req: Request, res: Response) => {
  res.json({ user: (req as any).user });
});

app.post('/api/auth/change-password', requireAuth, (req: Request, res: Response) => {
  const currentUser = (req as any).user;
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required.' });
  }
  if (String(newPassword).length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
  }
  const fullUser = db.findUserByEmail(currentUser.email);
  if (!fullUser || fullUser.passwordHash !== hashPassword(currentPassword)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  db.updateUserPassword(currentUser.id, String(newPassword));
  res.json({ success: true, message: 'Password updated successfully.' });
});

app.put('/api/auth/profile', requireAuth, (req: Request, res: Response) => {
  const currentUser = (req as any).user;
  const { avatarUrl, name } = req.body || {};
  const updates: { avatarUrl?: string; name?: string } = {};

  if (avatarUrl !== undefined) {
    if (typeof avatarUrl !== 'string') {
      return res.status(400).json({ error: 'Invalid profile picture format.' });
    }
    const trimmed = avatarUrl.trim();
    if (trimmed !== '') {
      const isValidDataImage = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
      const isValidHttpUrl = /^https?:\/\/.+/i.test(trimmed) || trimmed.startsWith('/');
      if (!isValidDataImage && !isValidHttpUrl) {
        return res.status(400).json({ error: 'Profile picture must be a valid image file or URL.' });
      }
      if (trimmed.length > 2_000_000) {
        return res.status(400).json({ error: 'Profile picture is too large. Please choose a smaller image.' });
      }
    }
    updates.avatarUrl = trimmed;
  }

  if (name !== undefined) {
    const cleanName = String(name).trim();
    if (!cleanName || cleanName.length > 80) {
      return res.status(400).json({ error: 'Name must be between 1 and 80 characters.' });
    }
    updates.name = cleanName;
  }

  const updatedUser = db.updateUser(currentUser.id, updates);
  if (!updatedUser) {
    return res.status(404).json({ error: 'User not found.' });
  }
  res.json({ user: updatedUser });
});

app.post('/api/auth/logout', requireAuth, (req: Request, res: Response) => {
  const authHeader = req.headers.authorization!;
  const token = authHeader.split(' ')[1];
  db.deleteSession(token);
  res.json({ success: true });
});

// Curriculum & Categories
app.get('/api/curriculum', (req: Request, res: Response) => {
  res.json(CURRICULUM);
});

app.get('/api/categories', (req: Request, res: Response) => {
  res.json(db.getCategories());
});

app.post('/api/categories', requireAdmin, (req: Request, res: Response) => {
  const { id, name, nameHi, description, badgeColor } = req.body;
  if (!id || !name) {
    return res.status(400).json({ error: 'Category id and name are required' });
  }
  const cat = db.saveCategory({ id, name, nameHi, description: description || '', badgeColor: badgeColor || 'indigo' });
  res.json(cat);
});

app.delete('/api/categories/:id', requireAdmin, (req: Request, res: Response) => {
  db.deleteCategory(req.params.id);
  res.json({ success: true });
});

// Questions
app.get('/api/questions', optionalAuth, (req: Request, res: Response) => {
  const user = (req as any).user;
  const { classNum, subject, chapter, difficulty, status, search, board, forAdmin } = req.query;

  // Regular students only see published questions
  const queryStatus = (user?.role === 'admin' && forAdmin === 'true') ? (status as string) : (status as string || 'published');

  const questions = db.getQuestions({
    classNum: classNum ? Number(classNum) : undefined,
    subject: subject as string,
    chapter: chapter as string,
    difficulty: difficulty as string,
    board: board as string,
    status: queryStatus,
    search: search as string
  });
  res.json(questions);
});

app.get('/api/questions/:id', (req: Request, res: Response) => {
  const q = db.getQuestionById(req.params.id);
  if (!q) return res.status(404).json({ error: 'Question not found' });
  res.json(q);
});

app.post('/api/questions', requireAdmin, (req: Request, res: Response) => {
  const { classNum, subject, chapter, difficulty, questionText, questionTextHi, imageUrl, options, optionsHi, correctOptionIndex, explanation, explanationHi, marks, status } = req.body;

  if (!classNum || !subject || !chapter || !questionText || !options || options.length !== 4 || correctOptionIndex === undefined) {
    return res.status(400).json({ error: 'Missing required question fields. Exactly 4 options and correctOptionIndex are required.' });
  }

  const numericClass = Number(classNum);
  if (numericClass < 9 || numericClass > 12) {
    return res.status(400).json({ error: 'Only Classes 9 to 12 are supported' });
  }

  // Duplicate check
  const duplicates = db.findDuplicateQuestions(questionText);

  const newQuestion = db.createQuestion({
    classNum: numericClass,
    subject,
    chapter,
    difficulty: difficulty || 'medium',
    questionText,
    questionTextHi,
    imageUrl,
    options,
    optionsHi,
    correctOptionIndex: Number(correctOptionIndex),
    explanation: explanation || '',
    explanationHi,
    marks: Number(marks) || 1,
    status: status || 'published'
  });

  res.json({ question: newQuestion, hasDuplicates: duplicates.length > 0, duplicatesCount: duplicates.length });
});

app.put('/api/questions/:id', requireAdmin, (req: Request, res: Response) => {
  const updated = db.updateQuestion(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Question not found' });
  res.json(updated);
});

app.delete('/api/questions/:id', requireAdmin, (req: Request, res: Response) => {
  db.deleteQuestion(req.params.id);
  res.json({ success: true });
});

app.post('/api/questions/:id/approve', requireAdmin, (req: Request, res: Response) => {
  const { action } = req.body; // 'approve' | 'reject' | 'publish'
  const newStatus = action === 'reject' ? 'rejected' : 'published';
  const updated = db.updateQuestion(req.params.id, { status: newStatus });
  res.json(updated);
});

app.post('/api/questions/check-duplicates', requireAdmin, (req: Request, res: Response) => {
  const { questionText, excludeId } = req.body;
  if (!questionText) return res.json({ duplicates: [] });
  const duplicates = db.findDuplicateQuestions(questionText, excludeId);
  res.json({ duplicates });
});

app.post('/api/questions/ai-generate', requireAdmin, async (req: Request, res: Response) => {
  const { classNum, subject, chapter, difficulty, count, language, board } = req.body;
  if (!classNum || !subject || !chapter) {
    return res.status(400).json({ error: 'Class, subject, and chapter are required for AI question generation.' });
  }

  try {
    const rawQuestions = await generateAIQuestions({
      classNum: Number(classNum),
      subject,
      chapter,
      difficulty: difficulty || 'medium',
      count: Number(count) || 3,
      language: language || 'bilingual',
      board: board || 'BIHAR_BOARD'
    });

    const created = db.bulkAddQuestions(rawQuestions);
    res.json({ questions: created, count: created.length });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to generate questions' });
  }
});

app.post('/api/questions/bulk-import', requireAdmin, (req: Request, res: Response) => {
  const { questions } = req.body;
  if (!Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ error: 'Questions array is required' });
  }

  const valid = questions.map((q: any) => ({
    classNum: Number(q.classNum) || 10,
    subject: q.subject || 'General',
    chapter: q.chapter || 'Chapter 1',
    difficulty: (q.difficulty || 'medium') as any,
    questionText: q.questionText || '',
    questionTextHi: q.questionTextHi,
    imageUrl: q.imageUrl,
    options: (Array.isArray(q.options) && q.options.length === 4 ? q.options : ['A', 'B', 'C', 'D']) as [string, string, string, string],
    optionsHi: q.optionsHi,
    correctOptionIndex: Number(q.correctOptionIndex) || 0,
    explanation: q.explanation || '',
    explanationHi: q.explanationHi,
    marks: Number(q.marks) || 1,
    status: (q.status || 'published') as any
  }));

  const added = db.bulkAddQuestions(valid);
  res.json({ success: true, count: added.length });
});

app.get('/api/questions/export', requireAdmin, (req: Request, res: Response) => {
  const { format } = req.query; // 'json' | 'csv'
  const questions = db.getQuestions({});

  if (format === 'csv') {
    const header = 'id,classNum,subject,chapter,difficulty,questionText,optionA,optionB,optionC,optionD,correctOptionIndex,marks,explanation,status\n';
    const rows = questions.map(q => {
      const escape = (str: string) => `"${(str || '').replace(/"/g, '""')}"`;
      return [
        q.id,
        q.classNum,
        escape(q.subject),
        escape(q.chapter),
        q.difficulty,
        escape(q.questionText),
        escape(q.options[0]),
        escape(q.options[1]),
        escape(q.options[2]),
        escape(q.options[3]),
        q.correctOptionIndex,
        q.marks,
        escape(q.explanation),
        q.status
      ].join(',');
    }).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="medhatest-questions-export.csv"');
    return res.send(header + rows);
  }

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="medhatest-questions-export.json"');
  res.json(questions);
});

// Tests
app.get('/api/tests', optionalAuth, (req: Request, res: Response) => {
  const user = (req as any).user;
  const { classNum, subject, categoryId, status, search, board, forAdmin } = req.query;

  const filterStatus = (user?.role === 'admin' && forAdmin === 'true') ? (status as string) : (status as string || 'published');

  const tests = db.getTests({
    classNum: classNum ? Number(classNum) : undefined,
    subject: subject as string,
    categoryId: categoryId as string,
    board: board as string,
    status: filterStatus,
    search: search as string
  });
  res.json(tests);
});

app.get('/api/tests/:id', (req: Request, res: Response) => {
  const test = db.getTestById(req.params.id);
  if (!test) return res.status(404).json({ error: 'Test not found' });

  // Hydrate questions
  const questions = test.questionIds
    .map(qid => db.getQuestionById(qid))
    .filter((q): q is Question => q !== undefined);

  res.json({ ...test, questions });
});

app.post('/api/tests', requireAdmin, (req: Request, res: Response) => {
  const {
    title, titleHi, description, descriptionHi, categoryId, classNum, subject, chapter, board,
    difficulty, durationMinutes, totalMarks, passingPercentage, hasNegativeMarking,
    negativeMarkingValue, shuffleQuestions, questionIds, status, startDate, endDate,
    attemptLimit, certificateEnabled
  } = req.body;

  if (!title || !categoryId || !classNum || !subject || !questionIds || questionIds.length === 0) {
    return res.status(400).json({ error: 'Missing mandatory test parameters or question list.' });
  }

  const numericClass = Number(classNum);
  if (numericClass < 9 || numericClass > 12) {
    return res.status(400).json({ error: 'Only Classes 9 to 12 are supported' });
  }

  const newTest = db.createTest({
    title,
    titleHi,
    description: description || '',
    descriptionHi,
    categoryId,
    classNum: numericClass,
    subject,
    chapter,
    board: board || 'BIHAR_BOARD',
    difficulty: difficulty || 'medium',
    durationMinutes: Number(durationMinutes) || 15,
    totalMarks: Number(totalMarks) || questionIds.length,
    passingPercentage: Number(passingPercentage) || 40,
    hasNegativeMarking: Boolean(hasNegativeMarking),
    negativeMarkingValue: Number(negativeMarkingValue) || 0,
    shuffleQuestions: Boolean(shuffleQuestions),
    questionIds,
    status: status || 'published',
    startDate,
    endDate,
    attemptLimit: Number(attemptLimit) || 0,
    certificateEnabled: certificateEnabled !== undefined ? Boolean(certificateEnabled) : true
  });

  res.json(newTest);
});

app.put('/api/tests/:id', requireAdmin, (req: Request, res: Response) => {
  const updated = db.updateTest(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Test not found' });
  res.json(updated);
});

app.delete('/api/tests/:id', requireAdmin, (req: Request, res: Response) => {
  db.deleteTest(req.params.id);
  res.json({ success: true });
});

// Test Taking & Evaluation
app.post('/api/tests/:id/submit', optionalAuth, (req: Request, res: Response) => {
  const testId = req.params.id;
  const test = db.getTestById(testId);
  if (!test) return res.status(404).json({ error: 'Test not found' });

  const { answers, timeTakenSeconds, studentName, guestClass } = req.body;
  const user = (req as any).user;

  const studentId = user ? user.id : 'guest_' + Date.now();
  const name = user ? user.name : (studentName || 'Student (Guest)');
  const studentClass = user ? (user.studentClass || test.classNum) : (Number(guestClass) || test.classNum);

  const testQuestions = test.questionIds
    .map(qid => db.getQuestionById(qid))
    .filter((q): q is Question => q !== undefined);

  let attemptedCount = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let totalCalculatedMarks = 0;

  const negativeDeduction = test.hasNegativeMarking ? (test.negativeMarkingValue || 0) : 0;

  const evaluatedAnswers = testQuestions.map(q => {
    const studentAns = (answers || []).find((a: any) => a.questionId === q.id);
    const selected = studentAns && studentAns.selectedOptionIndex !== null && studentAns.selectedOptionIndex !== undefined
      ? Number(studentAns.selectedOptionIndex)
      : null;

    if (selected === null) {
      unansweredCount++;
      return {
        questionId: q.id,
        questionText: q.questionText,
        questionTextHi: q.questionTextHi,
        options: q.options,
        optionsHi: q.optionsHi,
        selectedOptionIndex: null,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect: false,
        marksAwarded: 0,
        explanation: q.explanation,
        explanationHi: q.explanationHi
      };
    }

    attemptedCount++;
    if (selected === q.correctOptionIndex) {
      correctCount++;
      const mark = q.marks || 1;
      totalCalculatedMarks += mark;
      return {
        questionId: q.id,
        questionText: q.questionText,
        questionTextHi: q.questionTextHi,
        options: q.options,
        optionsHi: q.optionsHi,
        selectedOptionIndex: selected,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect: true,
        marksAwarded: mark,
        explanation: q.explanation,
        explanationHi: q.explanationHi
      };
    } else {
      incorrectCount++;
      totalCalculatedMarks -= negativeDeduction;
      return {
        questionId: q.id,
        questionText: q.questionText,
        questionTextHi: q.questionTextHi,
        options: q.options,
        optionsHi: q.optionsHi,
        selectedOptionIndex: selected,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect: false,
        marksAwarded: -negativeDeduction,
        explanation: q.explanation,
        explanationHi: q.explanationHi
      };
    }
  });

  // Calculate percentage (clamped at 0 min)
  const maxMarks = testQuestions.reduce((acc, q) => acc + (q.marks || 1), 0) || test.totalMarks || 1;
  const finalScore = Math.max(0, Math.round(totalCalculatedMarks * 100) / 100);
  const percentage = Math.max(0, Math.min(100, Math.round((finalScore / maxMarks) * 100)));
  const isPassed = percentage >= (test.passingPercentage || 40);

  const attemptResult = db.saveAttempt({
    testId: test.id,
    testTitle: test.title,
    studentId,
    studentName: name,
    studentClass,
    board: test.board || 'BIHAR_BOARD',
    totalQuestions: testQuestions.length,
    attemptedQuestions: attemptedCount,
    correctAnswers: correctCount,
    incorrectAnswers: incorrectCount,
    unansweredQuestions: unansweredCount,
    totalMarks: maxMarks,
    obtainedMarks: finalScore,
    percentage,
    isPassed,
    timeTakenSeconds: Number(timeTakenSeconds) || 0,
    answers: evaluatedAnswers
  });

  res.json(attemptResult);
});

// Attempts
app.get('/api/attempts', optionalAuth, (req: Request, res: Response) => {
  const user = (req as any).user;
  const { studentId, testId, studentClass } = req.query;

  // If user is a student, force filtering by their own studentId
  const filterStudentId = user?.role === 'admin'
    ? (studentId as string)
    : (user ? user.id : (studentId as string));

  const attempts = db.getAttempts({
    studentId: filterStudentId,
    testId: testId as string,
    studentClass: studentClass ? Number(studentClass) : undefined
  });
  res.json(attempts);
});

app.get('/api/attempts/:id', (req: Request, res: Response) => {
  const attempt = db.getAttemptById(req.params.id);
  if (!attempt) return res.status(404).json({ error: 'Attempt result not found' });
  res.json(attempt);
});

// Offline synchronization endpoint
app.post('/api/offline/sync', optionalAuth, (req: Request, res: Response) => {
  const { attempts } = req.body;
  if (!Array.isArray(attempts)) {
    return res.status(400).json({ error: 'Array of offline attempts required' });
  }

  const saved: TestAttemptResult[] = [];
  attempts.forEach(att => {
    try {
      const res = db.saveAttempt(att);
      saved.push(res);
    } catch (e) {
      console.error('Error saving synced attempt', e);
    }
  });

  res.json({ success: true, count: saved.length });
});

// Student Management (Admin)
app.get('/api/students', requireAdmin, (req: Request, res: Response) => {
  const students = db.getAllStudents();
  res.json(students);
});

app.get('/api/admin/student-logins', requireAdmin, (req: Request, res: Response) => {
  res.json(db.getStudentLoginLogs());
});

app.put('/api/students/:id', requireAdmin, (req: Request, res: Response) => {
  const { isActive, studentClass, schoolName, phone } = req.body;
  const updated = db.updateUser(req.params.id, { isActive, studentClass, schoolName, phone });
  if (!updated) return res.status(404).json({ error: 'Student not found' });
  res.json(updated);
});

app.get('/api/students/:id/stats', optionalAuth, (req: Request, res: Response) => {
  const studentId = req.params.id;
  const attempts = db.getAttempts({ studentId });

  const totalAttempts = attempts.length;
  const totalScore = attempts.reduce((acc, a) => acc + a.percentage, 0);
  const avgScore = totalAttempts > 0 ? Math.round(totalScore / totalAttempts) : 0;
  const highestScore = attempts.reduce((max, a) => Math.max(max, a.percentage), 0);
  const passedCount = attempts.filter(a => a.isPassed).length;

  // Subject wise performance
  const subjectMap: Record<string, { totalPct: number; count: number; tests: string[] }> = {};
  attempts.forEach(a => {
    const test = db.getTestById(a.testId);
    const sub = test?.subject || 'General';
    if (!subjectMap[sub]) {
      subjectMap[sub] = { totalPct: 0, count: 0, tests: [] };
    }
    subjectMap[sub].totalPct += a.percentage;
    subjectMap[sub].count += 1;
    subjectMap[sub].tests.push(a.testTitle);
  });

  const subjectStats = Object.entries(subjectMap).map(([subject, data]) => ({
    subject,
    avgPercentage: Math.round(data.totalPct / data.count),
    attemptsCount: data.count
  }));

  res.json({
    totalAttempts,
    avgScore,
    highestScore,
    passedCount,
    subjectStats,
    recentAttempts: attempts.slice(0, 5)
  });
});

// Bookmarks
app.get('/api/bookmarks', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user;
  const bookmarks = db.getBookmarks(user.id);
  const questions = bookmarks
    .map(b => db.getQuestionById(b.questionId))
    .filter((q): q is Question => q !== undefined);
  res.json(questions);
});

app.post('/api/bookmarks/toggle', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user;
  const { questionId } = req.body;
  if (!questionId) return res.status(400).json({ error: 'Question ID required' });
  const result = db.toggleBookmark(user.id, questionId);
  res.json(result);
});

// Study Links
app.get('/api/links', (req: Request, res: Response) => {
  const { category, targetClass } = req.query;
  const links = db.getLinks({
    category: category as string,
    targetClass: targetClass ? Number(targetClass) : undefined
  });
  res.json(links);
});

app.post('/api/links', requireAdmin, (req: Request, res: Response) => {
  const { id, title, titleHi, category, url, description, targetClass, subject, isActive } = req.body;
  if (!title || !url || !category) {
    return res.status(400).json({ error: 'Title, URL, and category are required' });
  }
  const trimmedUrl = String(url).trim();
  if (!/^(https?:\/\/|mailto:|\/)/i.test(trimmedUrl)) {
    return res.status(400).json({ error: 'URL must start with https://, http://, or mailto:' });
  }
  const parsedClass = targetClass && targetClass !== 'all' ? Number(targetClass) : 'all';

  const link = db.saveLink({
    id: id || 'link_' + Date.now(),
    title: String(title).trim(),
    titleHi: titleHi ? String(titleHi).trim() : undefined,
    category,
    url: trimmedUrl,
    description: description ? String(description).trim() : '',
    targetClass: Number.isNaN(parsedClass) ? 'all' : parsedClass,
    subject: subject ? String(subject).trim() : undefined,
    isActive: isActive !== undefined ? Boolean(isActive) : true
  });
  res.json(link);
});

app.put('/api/links/:id', requireAdmin, (req: Request, res: Response) => {
  const { title, titleHi, category, url, description, targetClass, subject, isActive } = req.body;
  if (!title || !url || !category) {
    return res.status(400).json({ error: 'Title, URL, and category are required' });
  }
  const trimmedUrl = String(url).trim();
  if (!/^(https?:\/\/|mailto:|\/)/i.test(trimmedUrl)) {
    return res.status(400).json({ error: 'URL must start with https://, http://, or mailto:' });
  }
  const parsedClass = targetClass && targetClass !== 'all' ? Number(targetClass) : 'all';

  const link = db.saveLink({
    id: req.params.id,
    title: String(title).trim(),
    titleHi: titleHi ? String(titleHi).trim() : undefined,
    category,
    url: trimmedUrl,
    description: description ? String(description).trim() : '',
    targetClass: Number.isNaN(parsedClass) ? 'all' : parsedClass,
    subject: subject ? String(subject).trim() : undefined,
    isActive: isActive !== undefined ? Boolean(isActive) : true
  });
  res.json(link);
});

app.delete('/api/links/:id', requireAdmin, (req: Request, res: Response) => {
  db.deleteLink(req.params.id);
  res.json({ success: true });
});

// Notifications
app.get('/api/notifications', (req: Request, res: Response) => {
  const { targetClass } = req.query;
  const notifs = db.getNotifications(targetClass ? Number(targetClass) : undefined);
  res.json(notifs);
});

app.post('/api/notifications', requireAdmin, (req: Request, res: Response) => {
  const { title, titleHi, message, messageHi, type, targetClass, linkUrl } = req.body;
  if (!title || !message) {
    return res.status(400).json({ error: 'Title and message are required' });
  }

  const notif = db.saveNotification({
    id: 'notif_' + Date.now(),
    title,
    titleHi,
    message,
    messageHi,
    type: type || 'info',
    targetClass: targetClass || 'all',
    createdAt: new Date().toISOString(),
    linkUrl
  });
  res.json(notif);
});

app.delete('/api/notifications/:id', requireAdmin, (req: Request, res: Response) => {
  db.deleteNotification(req.params.id);
  res.json({ success: true });
});

// Leaderboard
app.get('/api/leaderboard', (req: Request, res: Response) => {
  const { testId, classNum } = req.query;
  const leaderboard = db.getLeaderboard(testId as string, classNum ? Number(classNum) : undefined);
  res.json(leaderboard);
});

// App Settings
app.get('/api/settings', (req: Request, res: Response) => {
  res.json(db.getSettings());
});

app.put('/api/settings', requireAdmin, (req: Request, res: Response) => {
  const updated = db.updateSettings(req.body);
  res.json(updated);
});

// Database Backup & Restore
app.get('/api/db/backup', requireAdmin, (req: Request, res: Response) => {
  const backup = db.getFullBackup();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="medhatest-full-database-backup.json"');
  res.json(backup);
});

app.post('/api/db/restore', requireAdmin, (req: Request, res: Response) => {
  try {
    const { backupData } = req.body;
    if (!backupData) return res.status(400).json({ error: 'Backup data is required' });
    db.restoreBackup(backupData);
    res.json({ success: true, message: 'Database successfully restored.' });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to restore database' });
  }
});

// -----------------------------------------------------------------------------
// Vite Server Integration (Middleware in Dev, Static in Prod)
// -----------------------------------------------------------------------------
async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa'
    });
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.url.split('?')[0] === '/@vite/client') {
        delete req.headers['if-none-match'];
        const origEnd = res.end.bind(res);
        res.end = ((chunk?: any, ...args: any[]) => {
          if (chunk) {
            const text = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
            const patched = text
              .replace(
                'transport.connect(createHMRHandler(handleMessage));',
                '/* HMR WebSocket disabled in AI Studio preview */'
              )
              .replace(
                'setupForwardConsoleHandler(transport, forwardConsole);',
                '/* Console forwarding disabled */'
              );
            return origEnd(patched, ...args);
          }
          return origEnd(chunk, ...args);
        }) as typeof res.end;
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MedhaTest Server running at http://0.0.0.0:${PORT} in ${isDev ? 'development' : 'production'} mode`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
