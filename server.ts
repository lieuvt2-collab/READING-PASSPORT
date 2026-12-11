import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const QUIZ_CACHE_FILE = path.resolve(__dirname, '.quiz-cache.json');
const ADMIN_AUTH_STORE_FILE = path.resolve(__dirname, '.admin-auth-store.json');
const LIBRARY_BOOKS_STORE_FILE = path.resolve(__dirname, '.library-books-store.json');
const LIBRARY_MEDIA_DIR = path.resolve(__dirname, '.library-media');
let adminSessionSecret =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const ADMIN_TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
const AI_PUZZLE_TIMEOUT_MS = 7000;
const RETRY_DELAY_MS = 2000;
const MAX_RETRIES = 3;

interface AdminPasswordRecord {
  salt: string;
  hash: string;
}

interface AdminAuthStore {
  primaryAdminEmail: string | null;
  adminEmails: string[];
  viewerEmails: string[];
  passwordHashes: Record<string, AdminPasswordRecord>;
  recoveryCodeHashes: Record<string, AdminPasswordRecord>;
  passwordUpdatedAt: Record<string, number>;
  sessionSecret?: string;
}

interface VerifiedAdminSession {
  email: string;
  role: 'admin' | 'viewer';
  isPrimary: boolean;
  jti: string;
}

const revokedTokenJtis = new Set<string>();
const resetAttemptsByKey = new Map<string, { count: number; resetAt: number }>();
const otpSendAttemptsByIp = new Map<string, { count: number; resetAt: number }>();
const emailResetOtps = new Map<
  string,
  { salt: string; hash: string; expiresAt: number; attempts: number; sentAt: number }
>();
const RESET_RATE_LIMIT_MAX = 5;
const RESET_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEmailTransportConfig():
  | { provider: 'resend'; apiKey: string; from: string }
  | {
      provider: 'smtp';
      host: string;
      port: number;
      secure: boolean;
      user: string;
      pass: string;
      from: string;
    }
  | null {
  const resendKey = String(process.env.RESEND_API_KEY ?? '').trim();
  if (resendKey) {
    const from =
      String(process.env.EMAIL_FROM ?? process.env.SMTP_FROM ?? '').trim() ||
      'AI Reading Passport <onboarding@resend.dev>';
    return { provider: 'resend', apiKey: resendKey, from };
  }

  const smtpUser = String(process.env.SMTP_USER ?? '').trim();
  const smtpPass = String(process.env.SMTP_PASS ?? '').trim();
  if (smtpUser && smtpPass) {
    const host = String(process.env.SMTP_HOST ?? '').trim() || 'smtp.gmail.com';
    const rawPort = Number(process.env.SMTP_PORT);
    const port = Number.isFinite(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 465;
    const secure = port === 465;
    const from =
      String(process.env.SMTP_FROM ?? process.env.EMAIL_FROM ?? '').trim() ||
      `AI Reading Passport <${smtpUser}>`;
    return { provider: 'smtp', host, port, secure, user: smtpUser, pass: smtpPass, from };
  }

  return null;
}

function isEmailDeliveryConfigured(): boolean {
  return getEmailTransportConfig() !== null;
}

async function sendAdminEmail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  const cfg = getEmailTransportConfig();
  if (!cfg) {
    return { ok: false, error: 'EMAIL_NOT_CONFIGURED' };
  }

  try {
    if (cfg.provider === 'resend') {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: cfg.from,
          to: [params.to],
          subject: params.subject,
          text: params.text,
          html: params.html,
        }),
      });
      if (!resp.ok) {
        return { ok: false, error: 'EMAIL_SEND_FAILED' };
      }
      return { ok: true };
    }

    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    await transporter.sendMail({
      from: cfg.from,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: 'EMAIL_SEND_FAILED' };
  }
}

function buildAdminOtpEmailContent(otpCode: string, recipientEmail: string): {
  subject: string;
  text: string;
  html: string;
} {
  const safeCode = escapeHtml(otpCode);
  const safeEmail = escapeHtml(recipientEmail);
  return {
    subject: '[AI Reading Passport] Mã xác nhận cài lại mật khẩu Quản trị viên',
    text: [
      'Xin chào Quản trị viên AI Reading Passport - Hộ chiếu sách thông minh,',
      '',
      `Mã xác nhận cài lại mật khẩu của tài khoản ${recipientEmail} là: ${otpCode}`,
      '',
      'Mã này có hiệu lực trong 10 phút và chỉ dùng được 1 lần.',
      'Nếu bạn không yêu cầu cài lại mật khẩu, vui lòng bỏ qua email này.',
    ].join('\n'),
    html: `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #dbeafe;border-radius:16px;background:#ffffff;color:#0f172a;">
        <p style="font-size:12px;font-weight:700;letter-spacing:0.06em;color:#1d4ed8;margin:0 0 6px;">AI READING PASSPORT · HỘ CHIẾU SÁCH THÔNG MINH</p>
        <h2 style="font-size:20px;color:#0b2d73;margin:0 0 12px;">Mã xác nhận cài lại mật khẩu Quản trị viên</h2>
        <p style="font-size:14px;line-height:1.6;margin:0 0 16px;">Bạn vừa yêu cầu cài lại mật khẩu quản trị cho tài khoản <strong>${safeEmail}</strong>. Hãy nhập mã 6 chữ số bên dưới vào trang quản trị:</p>
        <div style="text-align:center;padding:16px;border-radius:12px;background:#eff6ff;border:2px dashed #60a5fa;margin:0 0 16px;">
          <span style="font-family:monospace;font-size:32px;font-weight:800;letter-spacing:8px;color:#0b2d73;">${safeCode}</span>
        </div>
        <p style="font-size:13px;color:#475569;line-height:1.5;margin:0 0 8px;">Mã có hiệu lực trong <strong>10 phút</strong> và chỉ sử dụng 1 lần.</p>
        <p style="font-size:12px;color:#64748b;line-height:1.5;margin:0;">Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này — mật khẩu hiện tại của bạn vẫn an toàn.</p>
      </div>
    `,
  };
}

function buildRecoveryCodeEmailContent(
  recoveryCode: string,
  recipientEmail: string,
  reasonLabel: string
): { subject: string; text: string; html: string } {
  const safeCode = escapeHtml(recoveryCode);
  const safeEmail = escapeHtml(recipientEmail);
  const safeReason = escapeHtml(reasonLabel);
  return {
    subject: `[AI Reading Passport] ${reasonLabel}`,
    text: [
      'Xin chào Quản trị viên AI Reading Passport - Hộ chiếu sách thông minh,',
      '',
      `Tài khoản quản trị ${recipientEmail} vừa hoàn tất: ${reasonLabel}.`,
      `Mã khôi phục dự phòng (Recovery Code) mới của bạn là: ${recoveryCode}`,
      '',
      'Hãy lưu giữ mã này cẩn thận để phòng trường hợp quên mật khẩu.',
    ].join('\n'),
    html: `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #dbeafe;border-radius:16px;background:#ffffff;color:#0f172a;">
        <p style="font-size:12px;font-weight:700;letter-spacing:0.06em;color:#1d4ed8;margin:0 0 6px;">AI READING PASSPORT · HỘ CHIẾU SÁCH THÔNG MINH</p>
        <h2 style="font-size:19px;color:#0b2d73;margin:0 0 12px;">${safeReason}</h2>
        <p style="font-size:14px;line-height:1.6;margin:0 0 14px;">Tài khoản quản trị <strong>${safeEmail}</strong> đã được bảo vệ thành công. Dưới đây là <strong>Mã khôi phục dự phòng</strong> để bạn dùng khi quên mật khẩu:</p>
        <div style="text-align:center;padding:14px;border-radius:12px;background:#fefce8;border:2px solid #facc15;margin:0 0 16px;">
          <span style="font-family:monospace;font-size:20px;font-weight:800;letter-spacing:2px;color:#0b2d73;">${safeCode}</span>
        </div>
        <p style="font-size:12px;color:#64748b;line-height:1.5;margin:0;">Vì lý do bảo mật, hệ thống không bao giờ lưu hay gửi mật khẩu dạng văn bản rõ qua email.</p>
      </div>
    `,
  };
}

function isOtpIpRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const entry = otpSendAttemptsByIp.get(ipKey);
  if (!entry) return false;
  if (now > entry.resetAt) {
    otpSendAttemptsByIp.delete(ipKey);
    return false;
  }
  return entry.count >= RESET_RATE_LIMIT_MAX;
}

function recordOtpIpRequest(ipKey: string): void {
  const now = Date.now();
  const entry = otpSendAttemptsByIp.get(ipKey);
  if (!entry || now > entry.resetAt) {
    otpSendAttemptsByIp.set(ipKey, { count: 1, resetAt: now + RESET_RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
    otpSendAttemptsByIp.set(ipKey, entry);
  }
}

function normalizeEmail(raw: unknown): string {
  return String(raw ?? '').trim().toLowerCase().slice(0, 160);
}

function normalizeRecoveryCode(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '')
    .slice(0, 64);
}

function generateRecoveryCode(): string {
  const hex = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `RP-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

function getEnvAdminCredentials(): { email: string; password: string } | null {
  const email = normalizeEmail(process.env.ADMIN_EMAIL);
  const password = String(process.env.ADMIN_PASSWORD ?? '');
  if (email && EMAIL_REGEX.test(email) && password.length >= 6) {
    return { email, password };
  }
  return null;
}

function getEnvRecoveryCode(): string | null {
  const code = String(process.env.ADMIN_RECOVERY_CODE ?? '').trim();
  return code.length >= 6 ? code : null;
}

function isResetRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = resetAttemptsByKey.get(key);
  if (!entry) return false;
  if (now > entry.resetAt) {
    resetAttemptsByKey.delete(key);
    return false;
  }
  return entry.count >= RESET_RATE_LIMIT_MAX;
}

function recordFailedResetAttempt(key: string): void {
  const now = Date.now();
  const entry = resetAttemptsByKey.get(key);
  if (!entry || now > entry.resetAt) {
    resetAttemptsByKey.set(key, { count: 1, resetAt: now + RESET_RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
    resetAttemptsByKey.set(key, entry);
  }
}

function clearResetRateLimit(key: string): void {
  resetAttemptsByKey.delete(key);
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHmac('sha256', adminSessionSecret).update(a).digest();
  const digestB = crypto.createHmac('sha256', adminSessionSecret).update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPasswordScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPasswordScrypt(password: string, salt: string, expectedHash: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

let adminAuthStore: AdminAuthStore = {
  primaryAdminEmail: null,
  adminEmails: [],
  viewerEmails: [],
  passwordHashes: {},
  recoveryCodeHashes: {},
  passwordUpdatedAt: {},
};

function parsePasswordRecordMap(raw: unknown): Record<string, AdminPasswordRecord> {
  const out: Record<string, AdminPasswordRecord> = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, Partial<AdminPasswordRecord>>)) {
      const cleanEmail = normalizeEmail(k);
      if (
        cleanEmail &&
        v &&
        typeof v.salt === 'string' &&
        typeof v.hash === 'string' &&
        v.salt.length >= 16 &&
        v.hash.length >= 64
      ) {
        out[cleanEmail] = { salt: v.salt, hash: v.hash };
      }
    }
  }
  return out;
}

let adminAuthStoreMtimeMs = 0;

function loadAdminAuthStore() {
  try {
    if (!fs.existsSync(ADMIN_AUTH_STORE_FILE)) return;
    const stat = fs.statSync(ADMIN_AUTH_STORE_FILE);
    const raw = fs.readFileSync(ADMIN_AUTH_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AdminAuthStore>;
    const primary = parsed.primaryAdminEmail ? normalizeEmail(parsed.primaryAdminEmail) : null;
    const admins = Array.isArray(parsed.adminEmails)
      ? Array.from(new Set(parsed.adminEmails.map(normalizeEmail).filter((e) => EMAIL_REGEX.test(e))))
      : [];
    if (primary && !admins.includes(primary)) admins.unshift(primary);
    const viewers = Array.isArray(parsed.viewerEmails)
      ? Array.from(
          new Set(
            parsed.viewerEmails
              .map(normalizeEmail)
              .filter((e) => EMAIL_REGEX.test(e) && !admins.includes(e))
          )
        )
      : [];
    const passwordHashes = parsePasswordRecordMap(parsed.passwordHashes);
    const recoveryCodeHashes = parsePasswordRecordMap(parsed.recoveryCodeHashes);
    const passwordUpdatedAt: Record<string, number> = {};
    if (parsed.passwordUpdatedAt && typeof parsed.passwordUpdatedAt === 'object') {
      for (const [k, v] of Object.entries(parsed.passwordUpdatedAt)) {
        const cleanEmail = normalizeEmail(k);
        if (cleanEmail && typeof v === 'number' && Number.isFinite(v)) {
          passwordUpdatedAt[cleanEmail] = v;
        }
      }
    }
    const storedSecret =
      typeof parsed.sessionSecret === 'string' && parsed.sessionSecret.length >= 32
        ? parsed.sessionSecret
        : undefined;
    if (!process.env.ADMIN_SESSION_SECRET?.trim()) {
      if (storedSecret) {
        adminSessionSecret = storedSecret;
      }
    }
    adminAuthStore = {
      primaryAdminEmail: primary,
      adminEmails: admins,
      viewerEmails: viewers,
      passwordHashes,
      recoveryCodeHashes,
      passwordUpdatedAt,
      sessionSecret: storedSecret || adminSessionSecret,
    };
    adminAuthStoreMtimeMs = stat.mtimeMs;
  } catch {
    // Keep clean in-memory store if unreadable
  }
}

function ensureFreshAdminAuthStore() {
  try {
    if (!fs.existsSync(ADMIN_AUTH_STORE_FILE)) return;
    const stat = fs.statSync(ADMIN_AUTH_STORE_FILE);
    if (stat.mtimeMs !== adminAuthStoreMtimeMs) {
      loadAdminAuthStore();
    }
  } catch {
    // Ignore transient stat error
  }
}

function saveAdminAuthStore() {
  try {
    if (!adminAuthStore.sessionSecret) {
      adminAuthStore.sessionSecret = adminSessionSecret;
    }
    fs.writeFileSync(ADMIN_AUTH_STORE_FILE, JSON.stringify(adminAuthStore, null, 2), {
      encoding: 'utf-8',
      mode: 0o600,
    });
    const stat = fs.statSync(ADMIN_AUTH_STORE_FILE);
    adminAuthStoreMtimeMs = stat.mtimeMs;
  } catch {
    // Non-fatal persistence error; in-memory state remains active
  }
}

loadAdminAuthStore();
if (fs.existsSync(ADMIN_AUTH_STORE_FILE) && !adminAuthStore.sessionSecret) {
  adminAuthStore.sessionSecret = adminSessionSecret;
  saveAdminAuthStore();
}

function getEffectiveAdminLists(): {
  primaryAdminEmail: string | null;
  adminEmails: string[];
  viewerEmails: string[];
  configuredViaEnv: boolean;
} {
  const envAdmin = getEnvAdminCredentials();
  const primary = envAdmin?.email ?? adminAuthStore.primaryAdminEmail;
  const admins = Array.from(
    new Set([
      ...(primary ? [primary] : []),
      ...adminAuthStore.adminEmails,
    ])
  );
  const viewers = adminAuthStore.viewerEmails.filter((e) => !admins.includes(e));
  return {
    primaryAdminEmail: primary,
    adminEmails: admins,
    viewerEmails: viewers,
    configuredViaEnv: Boolean(envAdmin),
  };
}

function issueAdminToken(email: string, role: 'admin' | 'viewer'): string {
  const updatedAt = adminAuthStore.passwordUpdatedAt[email] ?? 0;
  const now = Math.max(Date.now(), updatedAt);
  const payload = {
    email,
    role,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + ADMIN_TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', adminSessionSecret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifyAdminBearer(req: Request): VerifiedAdminSession | null {
  ensureFreshAdminAuthStore();
  const header = String(req.headers.authorization ?? '');
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', adminSessionSecret)
    .update(payloadB64)
    .digest('base64url');
  if (!timingSafeEqualStrings(sigB64, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      email?: string;
      role?: string;
      jti?: string;
      iat?: number;
      exp?: number;
    };
    if (!parsed.email || !parsed.jti || !parsed.exp || Date.now() > parsed.exp) return null;
    if (revokedTokenJtis.has(parsed.jti)) return null;

    const email = normalizeEmail(parsed.email);
    const updatedAt = adminAuthStore.passwordUpdatedAt[email] ?? 0;
    if (updatedAt > 0 && (typeof parsed.iat !== 'number' || parsed.iat < updatedAt)) {
      return null;
    }

    const lists = getEffectiveAdminLists();
    const isAdmin = lists.adminEmails.includes(email);
    const isViewer = !isAdmin && lists.viewerEmails.includes(email);
    if (!isAdmin && !isViewer) return null;

    return {
      email,
      role: isAdmin ? 'admin' : 'viewer',
      isPrimary: email === lists.primaryAdminEmail,
      jti: parsed.jti,
    };
  } catch {
    return null;
  }
}

function requireAdminAuth(
  req: Request,
  res: Response,
  requiredRole: 'admin' | 'any' = 'any'
): VerifiedAdminSession | null {
  const session = verifyAdminBearer(req);
  if (!session) {
    res.status(401).json({ error: 'Phiên quản trị đã hết hạn hoặc chưa đăng nhập. Vui lòng đăng nhập lại.' });
    return null;
  }
  if (requiredRole === 'admin' && session.role !== 'admin') {
    res.status(403).json({ error: 'Tài khoản Người xem không có quyền thực hiện thao tác quản trị này.' });
    return null;
  }
  return session;
}

interface CachedQuizPiece {
  id: number;
  pieceTitle: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface CachedQuizPayload {
  bookThemeTag: string;
  secretKeyword: string;
  keywordHint: string;
  keywordExplanation: string;
  illustrationEmoji: string;
  illustrationCaption: string;
  pieces: CachedQuizPiece[];
  cachedAt: string;
}

const quizCache = new Map<string, CachedQuizPayload>();

function normalizeBookKey(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}

function loadQuizCacheFromDisk() {
  try {
    if (!fs.existsSync(QUIZ_CACHE_FILE)) return;
    const raw = fs.readFileSync(QUIZ_CACHE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, CachedQuizPayload>;
    for (const [k, v] of Object.entries(parsed)) {
      if (v && Array.isArray(v.pieces) && v.pieces.length === 4 && v.secretKeyword) {
        quizCache.set(k, v);
      }
    }
  } catch {
    // Start with empty cache if unreadable
  }
}

function saveQuizCacheToDisk() {
  try {
    const obj: Record<string, CachedQuizPayload> = {};
    for (const [k, v] of quizCache.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(QUIZ_CACHE_FILE, JSON.stringify(obj, null, 2), 'utf-8');
  } catch {
    // Non-fatal persistence error
  }
}

loadQuizCacheFromDisk();

// ==================== SERVER-SIDE BOOK WORLD LIBRARY PERSISTENCE ====================
const VALID_SHELF_IDS = new Set([
  'bac-ho',
  'to-quoc',
  'thieu-nhi',
  'tuoi-teen',
  'kinh-dien',
  'read-share-inspire',
]);

interface ServerLibraryBook {
  id: string;
  isUploaded: true;
  hasAttachedFile?: boolean;
  fileBlobKey?: string;
  fileUrl?: string;
  shelfIds: string[];
  title: string;
  author: string;
  publisher?: string;
  genre: string;
  year: string;
  pages: number;
  pagesLabel?: string;
  ageGroup: string;
  shortDesc: string;
  fullSummary: string;
  hasCustomSummary?: boolean;
  highlights: string[];
  cover: {
    gradientFrom: string;
    gradientTo: string;
    spineColor: string;
    accentColor: string;
    textColor: string;
    motif: 'lotus' | 'star' | 'castle' | 'compass' | 'classic' | 'spark';
  };
  fileName: string;
  fileType: string;
  fileSize: number;
  coverImageUrl?: string;
  uploadedBy: string;
  uploadedAt: string;
}

const SERVER_SHELF_COVERS: Record<string, ServerLibraryBook['cover']> = {
  'bac-ho': {
    gradientFrom: '#991B1B',
    gradientTo: '#5C0F0F',
    spineColor: '#450A0A',
    accentColor: '#FACC15',
    textColor: '#FFFBEB',
    motif: 'lotus',
  },
  'to-quoc': {
    gradientFrom: '#DC2626',
    gradientTo: '#1D4ED8',
    spineColor: '#7F1D1D',
    accentColor: '#FDE047',
    textColor: '#FFFBEB',
    motif: 'star',
  },
  'thieu-nhi': {
    gradientFrom: '#16A34A',
    gradientTo: '#0D9488',
    spineColor: '#14532D',
    accentColor: '#FEF08A',
    textColor: '#F0FDF4',
    motif: 'castle',
  },
  'tuoi-teen': {
    gradientFrom: '#3730A3',
    gradientTo: '#1E1B4B',
    spineColor: '#17153B',
    accentColor: '#5EEAD4',
    textColor: '#EEF2FF',
    motif: 'compass',
  },
  'kinh-dien': {
    gradientFrom: '#78350F',
    gradientTo: '#451A03',
    spineColor: '#290F02',
    accentColor: '#FACC15',
    textColor: '#FEF3C7',
    motif: 'classic',
  },
  'read-share-inspire': {
    gradientFrom: '#0284C7',
    gradientTo: '#0F766E',
    spineColor: '#0C4A6E',
    accentColor: '#FDE047',
    textColor: '#F0F9FF',
    motif: 'spark',
  },
};

const MEDIA_MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
  'text/plain': 'txt',
};

const MEDIA_EXT_TO_MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

const SAFE_MEDIA_FILENAME_REGEX = /^[a-zA-Z0-9._-]{4,120}$/;
const MAX_COVER_BYTES = 5 * 1024 * 1024;
const MAX_BOOK_FILE_BYTES = 25 * 1024 * 1024;

let libraryBooksStore: ServerLibraryBook[] = [];
let libraryBooksStoreMtimeMs = 0;

function normalizeShelfId(raw: unknown, fallback = 'thieu-nhi'): string {
  const s = String(raw ?? '').trim();
  return VALID_SHELF_IDS.has(s) ? s : fallback;
}

function sanitizePublicCoverUrl(raw: unknown): string | undefined {
  const val = String(raw ?? '').trim();
  if (!val) return undefined;
  if (val.startsWith('/api/library/media/')) {
    const fileId = val.slice('/api/library/media/'.length);
    return SAFE_MEDIA_FILENAME_REGEX.test(fileId) ? val : undefined;
  }
  if (/^https?:\/\//i.test(val) && val.length <= 2048) {
    return val;
  }
  return undefined;
}

function ensureLibraryMediaDir() {
  if (!fs.existsSync(LIBRARY_MEDIA_DIR)) {
    fs.mkdirSync(LIBRARY_MEDIA_DIR, { recursive: true });
  }
}

function saveBase64MediaFile(
  dataUrl: string,
  kind: 'cover' | 'file'
): { url: string; fileId: string; size: number; mime: string } | null {
  const match = /^data:([a-z0-9.+\/-]+);base64,([a-zA-Z0-9+/=\s]+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const ext = MEDIA_MIME_TO_EXT[mime];
  if (!ext) return null;
  if (kind === 'cover' && !mime.startsWith('image/')) return null;
  if (kind === 'file' && mime !== 'application/pdf' && mime !== 'text/plain') return null;

  const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  const maxBytes = kind === 'cover' ? MAX_COVER_BYTES : MAX_BOOK_FILE_BYTES;
  if (buffer.length === 0 || buffer.length > maxBytes) return null;

  ensureLibraryMediaDir();
  const fileId = `${kind}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const targetPath = path.resolve(LIBRARY_MEDIA_DIR, fileId);
  if (!targetPath.startsWith(LIBRARY_MEDIA_DIR + path.sep)) return null;

  fs.writeFileSync(targetPath, buffer);
  return {
    url: `/api/library/media/${fileId}`,
    fileId,
    size: buffer.length,
    mime,
  };
}

function extractMediaFileIdFromUrl(url?: string): string | null {
  if (!url || !url.startsWith('/api/library/media/')) return null;
  const id = url.slice('/api/library/media/'.length);
  return SAFE_MEDIA_FILENAME_REGEX.test(id) ? id : null;
}

function cleanupUnreferencedMedia(candidateUrls: (string | undefined)[]) {
  const referenced = new Set<string>();
  for (const b of libraryBooksStore) {
    const covId = extractMediaFileIdFromUrl(b.coverImageUrl);
    const fileId = extractMediaFileIdFromUrl(b.fileUrl);
    if (covId) referenced.add(covId);
    if (fileId) referenced.add(fileId);
  }
  for (const url of candidateUrls) {
    const id = extractMediaFileIdFromUrl(url);
    if (!id || referenced.has(id)) continue;
    try {
      const resolved = path.resolve(LIBRARY_MEDIA_DIR, id);
      if (resolved.startsWith(LIBRARY_MEDIA_DIR + path.sep) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    } catch {
      // ignore cleanup errors
    }
  }
}

function loadLibraryBooksStore() {
  try {
    if (!fs.existsSync(LIBRARY_BOOKS_STORE_FILE)) {
      libraryBooksStore = [];
      return;
    }
    const stat = fs.statSync(LIBRARY_BOOKS_STORE_FILE);
    const raw = fs.readFileSync(LIBRARY_BOOKS_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      libraryBooksStore = [];
      return;
    }
    libraryBooksStore = parsed
      .filter((item): item is ServerLibraryBook => Boolean(item && typeof item === 'object' && item.title))
      .map((item) => {
        const shelfId = normalizeShelfId(
          Array.isArray(item.shelfIds) ? item.shelfIds[0] : undefined
        );
        return {
          ...item,
          isUploaded: true as const,
          shelfIds: [shelfId],
          cover: item.cover && item.cover.gradientFrom ? item.cover : SERVER_SHELF_COVERS[shelfId],
        };
      });
    libraryBooksStoreMtimeMs = stat.mtimeMs;
  } catch {
    libraryBooksStore = [];
  }
}

function ensureFreshLibraryBooksStore() {
  try {
    if (!fs.existsSync(LIBRARY_BOOKS_STORE_FILE)) return;
    const stat = fs.statSync(LIBRARY_BOOKS_STORE_FILE);
    if (stat.mtimeMs !== libraryBooksStoreMtimeMs) {
      loadLibraryBooksStore();
    }
  } catch {
    // ignore transient stat error
  }
}

function saveLibraryBooksStore() {
  try {
    fs.writeFileSync(LIBRARY_BOOKS_STORE_FILE, JSON.stringify(libraryBooksStore, null, 2), 'utf-8');
    const stat = fs.statSync(LIBRARY_BOOKS_STORE_FILE);
    libraryBooksStoreMtimeMs = stat.mtimeMs;
  } catch {
    // non-fatal
  }
}

loadLibraryBooksStore();

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Chưa cấu hình khóa GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets trong AI Studio.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isRetryableOverloadError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('overloaded') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('500') ||
    msg.includes('DEADLINE_EXCEEDED')
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TIMEOUT:${label}`));
    }, timeoutMs);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function generateContentFastWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: unknown;
    systemInstruction?: string;
    responseMimeType?: string;
    responseSchema?: unknown;
    deadlineMs?: number;
  }
) {
  const startedAt = Date.now();
  const totalDeadline = params.deadlineMs ?? 0;

  // Attempt sequence: primary model first, fallback to flash-lite if overloaded or failing
  const modelSequence = [PRIMARY_MODEL, FALLBACK_MODEL, FALLBACK_MODEL];
  let lastError: unknown = null;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const model = modelSequence[Math.min(attempt, modelSequence.length - 1)];
    const remainingMs = totalDeadline > 0 ? totalDeadline - (Date.now() - startedAt) : 0;
    if (totalDeadline > 0 && remainingMs < 600) {
      throw new Error('TIMEOUT:DEADLINE_EXCEEDED');
    }

    const config: Record<string, unknown> = {};
    if (params.systemInstruction) config.systemInstruction = params.systemInstruction;
    if (params.responseMimeType) config.responseMimeType = params.responseMimeType;
    if (params.responseSchema) config.responseSchema = params.responseSchema;

    // Lowest-latency thinking config supported by each model
    if (model === PRIMARY_MODEL) {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    } else if (model === FALLBACK_MODEL) {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
    }

    try {
      const callPromise = ai.models.generateContent({
        model,
        contents: params.contents as never,
        config: config as never,
      });

      const response =
        totalDeadline > 0
          ? await withTimeout(callPromise, Math.max(800, remainingMs), 'AI_CALL')
          : await callPromise;
      return response;
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err ?? '');
      if (errMsg.startsWith('TIMEOUT:')) {
        throw err;
      }
      const canRetry = attempt < MAX_RETRIES - 1 && isRetryableOverloadError(err);
      if (!canRetry && model === PRIMARY_MODEL && attempt === 0) {
        // Immediately try fallback model once if primary failed for another transient reason
        continue;
      }
      if (canRetry) {
        const waitMs =
          totalDeadline > 0
            ? Math.min(RETRY_DELAY_MS, Math.max(0, totalDeadline - (Date.now() - startedAt) - 1200))
            : RETRY_DELAY_MS;
        if (waitMs > 0) {
          await delay(waitMs);
        } else if (totalDeadline > 0) {
          throw new Error('TIMEOUT:RETRY_BUDGET_EXCEEDED');
        }
      } else {
        break;
      }
    }
  }

  throw lastError ?? new Error('Không thể nhận phản hồi từ mô hình AI.');
}

function getFriendlyError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Hệ thống AI đang quá tải tạm thời. Em vui lòng thử lại sau ít phút nhé!',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Khóa Gemini API chưa hợp lệ. Vui lòng kiểm tra lại tại mục Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: 'Hệ thống AI đang bận một chút, chưa thể xử lý yêu cầu ngay. Em vui lòng thử lại sau vài giây nhé!',
  };
}

// Instant high-quality backup puzzle library (used ONLY when AI exceeds the 7-second timeout or suffers transient 503 overload)
const CURATED_BACKUP_PUZZLES: Record<string, Omit<CachedQuizPayload, 'cachedAt'>> = {
  'dế mèn phiêu lưu ký': {
    bookThemeTag: 'Phiêu lưu · Trưởng thành',
    secretKeyword: 'TRƯỞNG THÀNH',
    keywordHint: 'Quá trình Dế Mèn vượt qua tính kiêu căng để trở nên chín chắn, biết yêu thương.',
    keywordExplanation:
      'Hành trình phiêu lưu giúp Dế Mèn từ một chú dế kiêu ngạo trở thành người biết sẻ chia, dũng cảm và sống có trách nhiệm với bạn bè muôn loài.',
    illustrationEmoji: '🦗🌿✨',
    illustrationCaption: 'Chú Dế Mèn vươn mình trên đồng cỏ xanh sau những bài học lớn của tuổi trẻ.',
    pieces: [
      {
        id: 1,
        pieceTitle: 'Người bạn hàng xóm',
        question: 'Vì trò đùa dại dột nào của Dế Mèn mà Dế Choắt phải chịu kết cục đáng thương?',
        options: [
          'Trêu chọc chị Cốc rồi chui tọt vào hang sâu',
          'Đẩy Dế Choắt xuống dòng suối chảy xiết',
          'Tranh giành cỏ non với họ hàng nhà Kiến',
          'Bỏ mặc Dế Choắt giữa cơn bão lớn',
        ],
        correctIndex: 0,
        explanation: 'Dế Mèn hát trêu chị Cốc rồi trốn vào hang, khiến chị Cốc tưởng nhầm Dế Choắt và mổ chết bạn.',
      },
      {
        id: 2,
        pieceTitle: 'Bài học đường đời',
        question: 'Trước khi qua đời, Dế Choắt đã khuyên Dế Mèn điều gì thấm thía nhất?',
        options: [
          'Ở đời mà có thói hung hăng bậy bạ, có óc mà không biết nghĩ thì sớm muộn cũng mang vạ',
          'Hãy luôn đào hang thật sâu để tránh kẻ thù mạnh hơn',
          'Chỉ nên kết bạn với những loài khỏe mạnh nhất đồng cỏ',
          'Không bao giờ nên rời khỏi quê nhà đi phiêu lưu',
        ],
        correctIndex: 0,
        explanation: 'Lời trăn trối của Dế Choắt là bài học đường đời đầu tiên khiến Dế Mèn day dứt và thay đổi.',
      },
      {
        id: 3,
        pieceTitle: 'Bạn đồng hành',
        question: 'Ai là người bạn kết nghĩa đồng hành cùng Dế Mèn trên nhiều chặng đường phiêu lưu?',
        options: ['Dế Trũi', 'Bác Xiến Tóc', 'Anh Bọ Ngựa', 'Chị Nhà Trò'],
        correctIndex: 0,
        explanation: 'Dế Trũi hiền lành, gan dạ đã trở thành người anh em kết nghĩa gắn bó với Dế Mèn.',
      },
      {
        id: 4,
        pieceTitle: 'Lý tưởng cao đẹp',
        question: 'Cuối tác phẩm, Dế Mèn và bạn bè muôn loài hướng tới khát vọng lớn nào?',
        options: [
          'Muôn loài đoàn kết, hòa bình và làm anh em một nhà',
          'Tìm ra kho báu vàng bạc dưới lòng đất',
          'Xây dựng vương quốc riêng cho họ nhà Dế',
          'Chinh phục mọi loài chim trên bầu trời',
        ],
        correctIndex: 0,
        explanation: 'Tác phẩm khép lại với ước mơ muôn loài hòa bình, đoàn kết và yêu thương lẫn nhau.',
      },
    ],
  },
  'hoàng tử bé': {
    bookThemeTag: 'Triết lý · Tình bạn',
    secretKeyword: 'TRÁI TIM',
    keywordHint: 'Nơi duy nhất giúp con người nhìn thấy những điều cốt lõi vô hình trước mắt.',
    keywordExplanation:
      'Thông điệp bất hủ của Hoàng tử bé nhắc ta rằng: "Người ta chỉ nhìn thấy rõ bằng trái tim. Điều cốt lõi thì vô hình trong mắt thường."',
    illustrationEmoji: '🤴🌹🦊',
    illustrationCaption: 'Hoàng tử bé bên đóa hoa hồng kiêu hãnh và chú cáo nhỏ dưới bầu trời sao.',
    pieces: [
      {
        id: 1,
        pieceTitle: 'Hành tinh quê hương',
        question: 'Hoàng tử bé đến từ tiểu hành tinh nào?',
        options: ['Tiểu hành tinh B612', 'Tiểu hành tinh C305', 'Hành tinh Sao Hỏa', 'Tiểu hành tinh A101'],
        correctIndex: 0,
        explanation: 'Tiểu hành tinh B612 rất nhỏ bé với ba ngọn núi lửa và một đóa hoa hồng duy nhất.',
      },
      {
        id: 2,
        pieceTitle: 'Bông hoa duy nhất',
        question: 'Điều gì khiến bông hoa hồng của Hoàng tử bé trở nên đặc biệt hơn hàng ngàn bông hồng khác?',
        options: [
          'Vì cậu đã dành thời gian tưới nước, che chắn và yêu thương bông hoa ấy',
          'Vì bông hoa ấy có cánh màu vàng rực rỡ duy nhất trên đời',
          'Vì bông hoa ấy biết hát vào mỗi buổi bình minh',
          'Vì bông hoa ấy mọc trên đỉnh núi lửa cao nhất',
        ],
        correctIndex: 0,
        explanation: 'Chính thời gian và tình yêu thương ta dành cho một điều gì đó làm nó trở nên duy nhất.',
      },
      {
        id: 3,
        pieceTitle: 'Người bạn trên Trái Đất',
        question: 'Nhân vật nào đã dạy Hoàng tử bé ý nghĩa của việc "cảm hóa" và trách nhiệm?',
        options: ['Chú Cáo', 'Ông Vua', 'Người Thắp Đèn', 'Nhà Địa Lý'],
        correctIndex: 0,
        explanation: 'Chú Cáo dạy rằng bạn sẽ mãi có trách nhiệm với điều mà bạn đã cảm hóa.',
      },
      {
        id: 4,
        pieceTitle: 'Bức vẽ đầu tiên',
        question: 'Người phi công kể chuyện từng vẽ hình gì mà người lớn lại nhìn nhầm thành chiếc mũ?',
        options: [
          'Con trăn nuốt chửng một con voi',
          'Ngọn núi lửa đang ngủ yên',
          'Con cừu nằm trong chiếc hộp gỗ',
          'Đám mây bay ngang sa mạc Sahara',
        ],
        correctIndex: 0,
        explanation: 'Người lớn chỉ nhìn bên ngoài nên thấy chiếc mũ, còn trẻ thơ nhìn thấy con trăn nuốt con voi.',
      },
    ],
  },
  'totto-chan bên cửa sổ': {
    bookThemeTag: 'Giáo dục · Tuổi thơ',
    secretKeyword: 'TÔN TRỌNG',
    keywordHint: 'Cách thầy hiệu trưởng Kobayashi đối xử với mọi đứa trẻ tại ngôi trường Tomoe.',
    keywordExplanation:
      'Ngôi trường Tomoe chứng minh rằng khi trẻ em được lắng nghe, tin tưởng và tôn trọng sự khác biệt, các em sẽ lớn lên hạnh phúc và tử tế.',
    illustrationEmoji: '🚃🌸👧',
    illustrationCaption: 'Lớp học trong toa tàu cũ ngập tràn nắng sớm và tiếng cười ở trường Tomoe.',
    pieces: [
      {
        id: 1,
        pieceTitle: 'Ngôi trường kỳ diệu',
        question: 'Lớp học ở trường tiểu học Tomoe có điểm gì độc đáo nhất?',
        options: [
          'Được làm từ những toa tàu điện cũ',
          'Nằm trên một con thuyền gỗ giữa hồ',
          'Được xây hoàn toàn bằng tre và lá cọ',
          'Nằm trên đỉnh một tòa tháp đồng hồ',
        ],
        correctIndex: 0,
        explanation: 'Trường Tomoe sử dụng những toa tàu điện cũ làm lớp học đầy sáng tạo và ấm áp.',
      },
      {
        id: 2,
        pieceTitle: 'Cuộc trò chuyện 4 tiếng',
        question: 'Trong ngày đầu tiên gặp mặt, thầy hiệu trưởng Kobayashi đã làm gì khiến Totto-chan cảm động?',
        options: [
          'Kiên nhẫn lắng nghe cô bé kể chuyện suốt 4 tiếng đồng hồ',
          'Tặng cô bé một chiếc cặp sách mới tinh',
          'Cho cô bé nghỉ học cả tuần để đi chơi',
          'Đọc cho cô bé nghe hết một cuốn truyện tranh',
        ],
        correctIndex: 0,
        explanation: 'Thầy Kobayashi chăm chú lắng nghe Totto-chan suốt 4 giờ không ngắt lời, giúp em cảm thấy được yêu thương.',
      },
      {
        id: 3,
        pieceTitle: 'Bữa trưa đặc biệt',
        question: 'Thầy hiệu trưởng quy định hộp cơm trưa của học sinh trường Tomoe cần có đủ những gì?',
        options: [
          'Thức ăn của biển và thức ăn của núi',
          'Bánh ngọt và sữa tươi mỗi ngày',
          'Ba loại trái cây theo mùa',
          'Cơm nắm và trà xanh nóng',
        ],
        correctIndex: 0,
        explanation: 'Quy định "của biển và của núi" vừa giúp bữa ăn đủ chất vừa nhẹ nhàng, công bằng với mọi gia đình.',
      },
      {
        id: 4,
        pieceTitle: 'Tình bạn đẹp',
        question: 'Totto-chan đã làm điều gì đầy nỗ lực để giúp người bạn Yasuaki-chan bị bại liệt?',
        options: [
          'Mời và kiên trì giúp bạn trèo lên cây của riêng mình',
          'Tự tay đóng một chiếc xe đạp hai bánh tặng bạn',
          'Viết một bức thư dài gửi cho thị trưởng thành phố',
          'Vẽ tặng bạn một bức tranh khổng lồ trên sân trường',
        ],
        correctIndex: 0,
        explanation: 'Totto-chan đã cố gắng hết sức để đưa Yasuaki-chan lên cây, mang lại cho bạn niềm vui chưa từng có.',
      },
    ],
  },
  'sự tích quả dưa hấu': {
    bookThemeTag: 'Cổ tích · Ý chí tự lập',
    secretKeyword: 'TỰ LẬP',
    keywordHint: 'Phẩm chất đáng quý giúp Mai An Tiêm sống vững vàng và tạo nên kỳ tích trên đảo hoang.',
    keywordExplanation:
      'Câu chuyện Mai An Tiêm tôn vinh sức lao động bền bỉ, tinh thần tự lập và niềm tin vào đôi bàn tay của chính mình.',
    illustrationEmoji: '🍉🏝️🌊',
    illustrationCaption: 'Những quả dưa hấu đỏ thắm trôi theo sóng biển từ hòn đảo nắng gió của Mai An Tiêm.',
    pieces: [
      {
        id: 1,
        pieceTitle: 'Nhân vật chính',
        question: 'Ai là nhân vật chính trong câu chuyện Sự tích quả dưa hấu?',
        options: ['Mai An Tiêm', 'Sơn Tinh', 'Thạch Sanh', 'Chử Đồng Tử'],
        correctIndex: 0,
        explanation: 'Mai An Tiêm là con nuôi của Vua Hùng, nổi tiếng thông minh, khéo léo và giàu nghị lực.',
      },
      {
        id: 2,
        pieceTitle: 'Thử thách ngoài đảo',
        question: 'Nhờ đâu gia đình Mai An Tiêm phát hiện ra hạt giống quả dưa hấu trên đảo hoang?',
        options: [
          'Đàn chim lạ từ phương Tây bay tới nhả hạt xuống bãi cát',
          'Một chiếc thuyền buôn đánh rơi bao hạt giống',
          'Vua Hùng bí mật gửi người mang hạt ra đảo',
          'Gia đình đào được hũ hạt giống cổ dưới hang đá',
        ],
        correctIndex: 0,
        explanation: 'Mai An Tiêm thấy chim ăn được nên tin quả ấy ăn được, liền nhặt hạt gieo trồng cẩn thận.',
      },
      {
        id: 3,
        pieceTitle: 'Cách gửi tin về đất liền',
        question: 'Mai An Tiêm đã làm gì để đưa giống dưa quý về đất liền?',
        options: [
          'Khắc tên mình lên vỏ dưa rồi thả trôi theo dòng nước biển',
          'Đóng bè lớn chở dưa vượt bão về kinh đô',
          'Nhờ đàn chim biển gắp hạt bay về đất liền',
          'Đốt lửa khói trên đỉnh núi để gọi thuyền qua lại',
        ],
        correctIndex: 0,
        explanation: 'Những quả dưa khắc tên Mai An Tiêm trôi vào bờ khiến dân chúng và nhà vua biết đến giống quả quý.',
      },
      {
        id: 4,
        pieceTitle: 'Thông điệp dân gian',
        question: 'Bài học sâu sắc nhất mà truyện Sự tích quả dưa hấu gửi gắm là gì?',
        options: [
          'Trân trọng sức lao động, sống tự lập và không khuất phục trước khó khăn',
          'Chỉ có của cải ban tặng mới mang lại hạnh phúc lâu dài',
          'Nên tránh xa những vùng đất mới lạ đầy nguy hiểm',
          'May mắn quan trọng hơn sự chăm chỉ và sáng tạo',
        ],
        correctIndex: 0,
        explanation: 'Thành quả bền vững nhất luôn đến từ đôi tay cần cù, trí tuệ và lòng kiên trì của chính mình.',
      },
    ],
  },
};

function buildBackupPuzzle(title: string, author: string): Omit<CachedQuizPayload, 'cachedAt'> {
  const key = normalizeBookKey(title);
  for (const [knownKey, preset] of Object.entries(CURATED_BACKUP_PUZZLES)) {
    if (key === knownKey || key.includes(knownKey) || knownKey.includes(key)) {
      return preset;
    }
  }

  const safeAuthor = author && author !== 'Đang cập nhật' ? author : 'tác giả cuốn sách';
  return {
    bookThemeTag: 'Khám phá tri thức',
    secretKeyword: 'TRI THỨC',
    keywordHint: 'Kho báu quý giá nhất mà mỗi trang sách mở ra cho người đọc ham học hỏi.',
    keywordExplanation: `Mỗi trang sách trong "${title}" mang lại nguồn tri thức và cảm xúc mới, giúp người đọc trưởng thành hơn từng ngày.`,
    illustrationEmoji: '📖✨🧭',
    illustrationCaption: `Ánh sáng tri thức tỏa ra từ những trang sách "${title}".`,
    pieces: [
      {
        id: 1,
        pieceTitle: 'Tác phẩm & Tác giả',
        question: `Cuốn sách "${title}" do ai sáng tác hoặc biên soạn?`,
        options: [
          safeAuthor,
          'Một nhà thám hiểm cổ đại không rõ tên',
          'Chỉ là tập bản đồ địa lý không lời',
          'Tập tuyển chọn công thức toán cao cấp',
        ],
        correctIndex: 0,
        explanation: `Ghi nhớ đúng tên tác phẩm "${title}" và tác giả (${safeAuthor}) là bước đầu tiên của một bạn đọc tinh tế.`,
      },
      {
        id: 2,
        pieceTitle: 'Cách đọc sâu',
        question: `Khi đọc cuốn "${title}", điều gì giúp em hiểu sâu sắc nhất thông điệp của sách?`,
        options: [
          'Chú ý hành động, cảm xúc của nhân vật và suy ngẫm ý nghĩa bài học',
          'Chỉ đọc lướt trang bìa và mục lục trong vài giây',
          'Bỏ qua hoàn toàn phần diễn biến chính của cuốn sách',
          'Đọc thật nhanh mà không cần nhớ bất kỳ chi tiết nào',
        ],
        correctIndex: 0,
        explanation: 'Đọc chậm rãi, đặt mình vào câu chuyện và rút ra bài học giúp nội dung sách đọng lại rất lâu.',
      },
      {
        id: 3,
        pieceTitle: 'Giá trị kết nối',
        question: `Vì sao việc ghi lại cảm nhận và trích dẫn tâm đắc sau khi đọc "${title}" lại rất hữu ích?`,
        options: [
          'Giúp lưu giữ cảm xúc chân thực, rèn tư duy và chia sẻ cảm hứng tới bạn bè',
          'Chỉ để trang trí cho đủ dòng chữ',
          'Để quên nhanh nội dung cuốn sách vừa đọc',
          'Vì sách chỉ cần đọc một lần rồi không cần suy nghĩ nữa',
        ],
        correctIndex: 0,
        explanation: 'Viết cảm nhận là cách biến kiến thức trong sách thành trải nghiệm sống của riêng em.',
      },
      {
        id: 4,
        pieceTitle: 'Lan tỏa văn hóa đọc',
        question: `Sau khi hoàn thành cuốn "${title}", em nên làm gì để lan tỏa giá trị cuốn sách?`,
        options: [
          'Chia sẻ câu chuyện hay và bài học ý nghĩa với bạn bè, thầy cô hoặc gia đình',
          'Cất kín cuốn sách và không bao giờ nhắc tới nữa',
          'Không cần chia sẻ vì mỗi người chỉ nên giữ cho riêng mình',
          'Chỉ xem tranh minh họa mà bỏ qua nội dung chữ',
        ],
        correctIndex: 0,
        explanation: 'Niềm vui đọc sách sẽ nhân đôi khi ta cùng kể lại và trao đổi điều hay với mọi người.',
      },
    ],
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, cachedBooks: quizCache.size, libraryBooks: libraryBooksStore.length });
  });

  // ==================== ADMIN AUTHENTICATION (SERVER-SIDE EMAIL + SCRYPT PASSWORD) ====================
  app.get('/api/admin/auth/status', (_req: Request, res: Response) => {
    ensureFreshAdminAuthStore();
    const lists = getEffectiveAdminLists();
    const isFirstSetup = !lists.configuredViaEnv && !lists.primaryAdminEmail && lists.adminEmails.length === 0;
    res.json({
      isFirstSetup,
      configuredViaEnv: lists.configuredViaEnv,
      hasEnvRecoveryCode: Boolean(getEnvRecoveryCode()),
      emailDeliveryConfigured: isEmailDeliveryConfigured(),
    });
  });

  app.post('/api/admin/auth/request-email-otp', async (req: Request, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Vui lòng nhập địa chỉ email quản trị hợp lệ.' });
      return;
    }

    if (!isEmailDeliveryConfigured()) {
      res.status(503).json({
        error:
          'Chưa cấu hình máy chủ gửi email. Vui lòng thêm SMTP_USER + SMTP_PASS (Mật khẩu ứng dụng Gmail) hoặc RESEND_API_KEY trong Settings → Secrets, hoặc dùng Mã khôi phục dự phòng.',
        emailDeliveryConfigured: false,
      });
      return;
    }

    const ipKey = String(req.ip || 'unknown');
    if (isOtpIpRateLimited(ipKey)) {
      res.status(429).json({
        error: 'Bạn đã yêu cầu gửi mã quá nhiều lần. Vui lòng đợi 15 phút rồi thử lại.',
      });
      return;
    }

    const existingOtp = emailResetOtps.get(email);
    if (existingOtp && Date.now() - existingOtp.sentAt < OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - existingOtp.sentAt)) / 1000);
      res.status(429).json({
        error: `Vui lòng đợi ${waitSec} giây trước khi yêu cầu gửi lại mã mới.`,
        retryAfterSeconds: waitSec,
      });
      return;
    }

    recordOtpIpRequest(ipKey);

    const envAdmin = getEnvAdminCredentials();
    const lists = getEffectiveAdminLists();
    const isEnvLockedAdmin = Boolean(envAdmin && timingSafeEqualStrings(email, envAdmin.email));
    const isAuthorizedEmail =
      !isEnvLockedAdmin && (lists.adminEmails.includes(email) || lists.viewerEmails.includes(email));

    // Only actually send mail for authorized accounts; return generic 200 otherwise to prevent email enumeration
    if (isAuthorizedEmail) {
      const otpCode = String(crypto.randomInt(100000, 1000000));
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashPasswordScrypt(otpCode, salt);

      const content = buildAdminOtpEmailContent(otpCode, email);
      const sendResult = await sendAdminEmail({
        to: email,
        subject: content.subject,
        text: content.text,
        html: content.html,
      });

      if (!sendResult.ok) {
        res.status(502).json({
          error:
            'Không thể gửi email từ máy chủ. Vui lòng kiểm tra lại cấu hình SMTP_USER / SMTP_PASS (hoặc RESEND_API_KEY) trong Settings → Secrets.',
        });
        return;
      }

      emailResetOtps.set(email, {
        salt,
        hash,
        expiresAt: Date.now() + OTP_TTL_MS,
        attempts: 0,
        sentAt: Date.now(),
      });
    }

    res.json({
      ok: true,
      cooldownSeconds: Math.round(OTP_COOLDOWN_MS / 1000),
      message:
        'Nếu địa chỉ email thuộc danh sách quản trị, mã xác nhận 6 số đã được gửi về hộp thư của bạn (có hiệu lực 10 phút). Hãy kiểm tra cả mục Thư rác (Spam).',
    });
  });

  app.post('/api/admin/auth/login', (req: Request, res: Response) => {
    ensureFreshAdminAuthStore();
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password ?? '');
    const confirmPassword =
      req.body?.confirmPassword !== undefined ? String(req.body.confirmPassword) : undefined;

    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Vui lòng nhập địa chỉ email hợp lệ (ví dụ: giaovien@fptschools.edu.vn).' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Mật khẩu quản trị phải có từ 6 đến 128 ký tự.' });
      return;
    }

    const envAdmin = getEnvAdminCredentials();
    const lists = getEffectiveAdminLists();

    // Priority 1: Configured environment-variable Admin always takes precedence
    if (envAdmin && timingSafeEqualStrings(email, envAdmin.email)) {
      if (!timingSafeEqualStrings(password, envAdmin.password)) {
        res.status(401).json({ error: 'Email hoặc mật khẩu quản trị chưa chính xác.' });
        return;
      }
      const token = issueAdminToken(email, 'admin');
      res.json({
        token,
        email,
        role: 'admin',
        isPrimary: true,
        isFirstClaim: false,
        passwordCreated: false,
        configuredViaEnv: true,
        adminEmails: lists.adminEmails,
        viewerEmails: lists.viewerEmails,
      });
      return;
    }

    // Priority 2: First-run inline Admin bootstrap (only when no env admin and no claimed admin yet)
    const isFirstSetup = !envAdmin && !adminAuthStore.primaryAdminEmail && adminAuthStore.adminEmails.length === 0;
    if (isFirstSetup) {
      if (!confirmPassword || password !== confirmPassword) {
        res.status(400).json({ error: 'Mật khẩu xác nhận chưa khớp. Vui lòng kiểm tra lại.' });
        return;
      }
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashPasswordScrypt(password, salt);
      const recoveryCode = generateRecoveryCode();
      const recoverySalt = crypto.randomBytes(16).toString('hex');
      const recoveryHash = hashPasswordScrypt(normalizeRecoveryCode(recoveryCode), recoverySalt);

      adminAuthStore.primaryAdminEmail = email;
      adminAuthStore.adminEmails = [email];
      adminAuthStore.passwordHashes[email] = { salt, hash };
      adminAuthStore.recoveryCodeHashes[email] = { salt: recoverySalt, hash: recoveryHash };
      adminAuthStore.passwordUpdatedAt[email] = Date.now();
      saveAdminAuthStore();

      const updated = getEffectiveAdminLists();
      const token = issueAdminToken(email, 'admin');
      if (isEmailDeliveryConfigured()) {
        const mail = buildRecoveryCodeEmailContent(
          recoveryCode,
          email,
          'Thiết lập tài khoản Quản trị viên gốc'
        );
        void sendAdminEmail({ to: email, ...mail });
      }
      res.json({
        token,
        email,
        role: 'admin',
        isPrimary: true,
        isFirstClaim: true,
        passwordCreated: true,
        recoveryCode,
        configuredViaEnv: false,
        adminEmails: updated.adminEmails,
        viewerEmails: updated.viewerEmails,
      });
      return;
    }

    // Priority 3: Authorized Admin or Viewer login
    const isAdmin = lists.adminEmails.includes(email);
    const isViewer = !isAdmin && lists.viewerEmails.includes(email);
    if (!isAdmin && !isViewer) {
      res.status(401).json({ error: 'Email hoặc mật khẩu quản trị chưa chính xác.' });
      return;
    }

    const role: 'admin' | 'viewer' = isAdmin ? 'admin' : 'viewer';
    const record = adminAuthStore.passwordHashes[email];

    // Newly invited admin/viewer setting their initial password on first login
    if (!record) {
      if (confirmPassword === undefined) {
        res.status(409).json({
          needsPasswordSetup: true,
          error: 'Tài khoản mới được phân quyền — vui lòng nhập thêm Xác nhận mật khẩu để kích hoạt mật khẩu lần đầu.',
        });
        return;
      }
      if (password !== confirmPassword) {
        res.status(400).json({ error: 'Mật khẩu xác nhận chưa khớp. Vui lòng nhập lại.' });
        return;
      }
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashPasswordScrypt(password, salt);
      const recoveryCode = generateRecoveryCode();
      const recoverySalt = crypto.randomBytes(16).toString('hex');
      const recoveryHash = hashPasswordScrypt(normalizeRecoveryCode(recoveryCode), recoverySalt);

      adminAuthStore.passwordHashes[email] = { salt, hash };
      adminAuthStore.recoveryCodeHashes[email] = { salt: recoverySalt, hash: recoveryHash };
      adminAuthStore.passwordUpdatedAt[email] = Date.now();
      saveAdminAuthStore();

      const token = issueAdminToken(email, role);
      res.json({
        token,
        email,
        role,
        isPrimary: email === lists.primaryAdminEmail,
        isFirstClaim: false,
        passwordCreated: true,
        recoveryCode,
        configuredViaEnv: lists.configuredViaEnv,
        adminEmails: lists.adminEmails,
        viewerEmails: lists.viewerEmails,
      });
      return;
    }

    if (!verifyPasswordScrypt(password, record.salt, record.hash)) {
      res.status(401).json({ error: 'Email hoặc mật khẩu quản trị chưa chính xác.' });
      return;
    }

    const token = issueAdminToken(email, role);
    res.json({
      token,
      email,
      role,
      isPrimary: email === lists.primaryAdminEmail,
      isFirstClaim: false,
      passwordCreated: false,
      configuredViaEnv: lists.configuredViaEnv,
      adminEmails: lists.adminEmails,
      viewerEmails: lists.viewerEmails,
    });
  });

  app.get('/api/admin/auth/me', (req: Request, res: Response) => {
    const session = requireAdminAuth(req, res, 'any');
    if (!session) return;
    const lists = getEffectiveAdminLists();
    res.json({
      email: session.email,
      role: session.role,
      isPrimary: session.isPrimary,
      configuredViaEnv: lists.configuredViaEnv,
      adminEmails: lists.adminEmails,
      viewerEmails: lists.viewerEmails,
    });
  });

  app.post('/api/admin/auth/change-password', (req: Request, res: Response) => {
    const session = requireAdminAuth(req, res, 'any');
    if (!session) return;

    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');
    const confirmNewPassword = String(req.body?.confirmNewPassword ?? '');

    const envAdmin = getEnvAdminCredentials();
    if (envAdmin && timingSafeEqualStrings(session.email, envAdmin.email)) {
      res.status(400).json({
        error: 'Tài khoản quản trị gốc đang dùng cấu hình ADMIN_PASSWORD trong Settings > Secrets. Vui lòng đổi mật khẩu trực tiếp tại mục Secrets.',
      });
      return;
    }

    const existing = adminAuthStore.passwordHashes[session.email];
    if (!existing || !verifyPasswordScrypt(currentPassword, existing.salt, existing.hash)) {
      res.status(401).json({ error: 'Mật khẩu hiện tại chưa chính xác.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Mật khẩu mới phải có từ 6 đến 128 ký tự.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      res.status(400).json({ error: 'Mật khẩu mới và xác nhận mật khẩu chưa khớp.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    adminAuthStore.passwordHashes[session.email] = {
      salt,
      hash: hashPasswordScrypt(newPassword, salt),
    };
    adminAuthStore.passwordUpdatedAt[session.email] = Date.now();
    saveAdminAuthStore();
    const freshToken = issueAdminToken(session.email, session.role);
    res.json({ ok: true, token: freshToken });
  });

  app.post('/api/admin/auth/regenerate-recovery-code', (req: Request, res: Response) => {
    const session = requireAdminAuth(req, res, 'any');
    if (!session) return;

    const currentPassword = String(req.body?.currentPassword ?? '');
    const envAdmin = getEnvAdminCredentials();
    if (envAdmin && timingSafeEqualStrings(session.email, envAdmin.email)) {
      res.status(400).json({
        error:
          'Tài khoản quản trị gốc đang dùng ADMIN_PASSWORD trong Settings > Secrets nên không cần mã khôi phục cá nhân.',
      });
      return;
    }

    const existing = adminAuthStore.passwordHashes[session.email];
    if (!existing || !verifyPasswordScrypt(currentPassword, existing.salt, existing.hash)) {
      res.status(401).json({ error: 'Mật khẩu hiện tại chưa chính xác.' });
      return;
    }

    const recoveryCode = generateRecoveryCode();
    const recoverySalt = crypto.randomBytes(16).toString('hex');
    adminAuthStore.recoveryCodeHashes[session.email] = {
      salt: recoverySalt,
      hash: hashPasswordScrypt(normalizeRecoveryCode(recoveryCode), recoverySalt),
    };
    saveAdminAuthStore();
    res.json({ ok: true, recoveryCode });
  });

  app.post('/api/admin/auth/reset-password', async (req: Request, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    const rawRecoveryCode = String(req.body?.recoveryCode ?? '').trim();
    const newPassword = String(req.body?.newPassword ?? '');
    const confirmNewPassword = String(req.body?.confirmNewPassword ?? '');

    const clientKey = `${req.ip || 'unknown'}:${email || 'anon'}`;
    if (isResetRateLimited(clientKey)) {
      res.status(429).json({
        error: 'Bạn đã thử sai quá nhiều lần. Vui lòng đợi 15 phút rồi thử lại.',
      });
      return;
    }

    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Vui lòng nhập địa chỉ email quản trị hợp lệ.' });
      return;
    }
    if (!rawRecoveryCode || rawRecoveryCode.length < 6) {
      res.status(400).json({
        error: 'Vui lòng nhập Mã xác nhận 6 số từ email hoặc Mã khôi phục hợp lệ.',
      });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Mật khẩu mới phải có từ 6 đến 128 ký tự.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      res.status(400).json({ error: 'Mật khẩu mới và xác nhận mật khẩu chưa khớp.' });
      return;
    }

    const envAdmin = getEnvAdminCredentials();
    if (envAdmin && timingSafeEqualStrings(email, envAdmin.email)) {
      res.status(400).json({
        error:
          'Tài khoản quản trị gốc đang dùng ADMIN_PASSWORD trong Settings > Secrets. Vui lòng cập nhật mật khẩu trực tiếp trong mục Secrets.',
      });
      return;
    }

    const lists = getEffectiveAdminLists();
    const isAuthorizedEmail = lists.adminEmails.includes(email) || lists.viewerEmails.includes(email);

    // Check 1: Single-use 6-digit Email OTP
    let emailOtpMatch = false;
    const pendingOtp = emailResetOtps.get(email);
    if (isAuthorizedEmail && pendingOtp) {
      if (Date.now() > pendingOtp.expiresAt) {
        emailResetOtps.delete(email);
      } else if (/^\d{6}$/.test(rawRecoveryCode)) {
        if (verifyPasswordScrypt(rawRecoveryCode, pendingOtp.salt, pendingOtp.hash)) {
          emailOtpMatch = true;
        } else {
          pendingOtp.attempts += 1;
          if (pendingOtp.attempts >= OTP_MAX_ATTEMPTS) {
            emailResetOtps.delete(email);
          } else {
            emailResetOtps.set(email, pendingOtp);
          }
        }
      }
    }

    // Check 2: Personal backup recovery code (RP-XXXX-XXXX-XXXX)
    const normalizedInputCode = normalizeRecoveryCode(rawRecoveryCode);
    const personalRecord = adminAuthStore.recoveryCodeHashes[email];
    const personalMatch =
      !emailOtpMatch &&
      isAuthorizedEmail &&
      Boolean(personalRecord) &&
      verifyPasswordScrypt(normalizedInputCode, personalRecord.salt, personalRecord.hash);

    // Check 3: Master server-side ADMIN_RECOVERY_CODE env secret
    const envRecoveryCode = getEnvRecoveryCode();
    const envMatch =
      !emailOtpMatch &&
      !personalMatch &&
      isAuthorizedEmail &&
      Boolean(envRecoveryCode) &&
      (timingSafeEqualStrings(rawRecoveryCode, envRecoveryCode!) ||
        timingSafeEqualStrings(normalizedInputCode, normalizeRecoveryCode(envRecoveryCode!)));

    if (!emailOtpMatch && !personalMatch && !envMatch) {
      recordFailedResetAttempt(clientKey);
      res.status(401).json({
        error: 'Email, Mã xác nhận 6 số hoặc Mã khôi phục chưa chính xác (hoặc đã hết hạn).',
      });
      return;
    }

    clearResetRateLimit(clientKey);
    emailResetOtps.delete(email);

    const nextSalt = crypto.randomBytes(16).toString('hex');
    const nextRecoveryCode = generateRecoveryCode();
    const nextRecoverySalt = crypto.randomBytes(16).toString('hex');

    adminAuthStore.passwordHashes[email] = {
      salt: nextSalt,
      hash: hashPasswordScrypt(newPassword, nextSalt),
    };
    adminAuthStore.recoveryCodeHashes[email] = {
      salt: nextRecoverySalt,
      hash: hashPasswordScrypt(normalizeRecoveryCode(nextRecoveryCode), nextRecoverySalt),
    };
    adminAuthStore.passwordUpdatedAt[email] = Date.now();
    saveAdminAuthStore();

    let emailedConfirmation = false;
    if (isEmailDeliveryConfigured()) {
      const mail = buildRecoveryCodeEmailContent(
        nextRecoveryCode,
        email,
        'Cài lại mật khẩu Quản trị viên thành công'
      );
      const sent = await sendAdminEmail({ to: email, ...mail });
      emailedConfirmation = sent.ok;
    }

    res.json({
      ok: true,
      email,
      newRecoveryCode: nextRecoveryCode,
      emailedConfirmation,
    });
  });

  app.post('/api/admin/auth/reset-member-password', (req: Request, res: Response) => {
    const session = requireAdminAuth(req, res, 'admin');
    if (!session) return;

    const targetEmail = normalizeEmail(req.body?.targetEmail);
    if (!EMAIL_REGEX.test(targetEmail)) {
      res.status(400).json({ error: 'Địa chỉ email tài khoản cần đặt lại không hợp lệ.' });
      return;
    }

    const lists = getEffectiveAdminLists();
    if (targetEmail === lists.primaryAdminEmail) {
      res.status(400).json({
        error: 'Không thể đặt lại mật khẩu tài khoản Admin gốc bằng thao tác này.',
      });
      return;
    }
    if (!lists.adminEmails.includes(targetEmail) && !lists.viewerEmails.includes(targetEmail)) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản quản trị hoặc người xem này.' });
      return;
    }

    delete adminAuthStore.passwordHashes[targetEmail];
    delete adminAuthStore.recoveryCodeHashes[targetEmail];
    emailResetOtps.delete(targetEmail);
    adminAuthStore.passwordUpdatedAt[targetEmail] = Date.now();
    saveAdminAuthStore();

    if (isEmailDeliveryConfigured()) {
      const safeTarget = escapeHtml(targetEmail);
      void sendAdminEmail({
        to: targetEmail,
        subject: '[AI Reading Passport] Mật khẩu tài khoản của bạn đã được đặt lại',
        text: `Quản trị viên đã đặt lại mật khẩu cho tài khoản ${targetEmail}. Ở lần đăng nhập tới vào trang quản trị AI Reading Passport, bạn sẽ được tạo mật khẩu mới.`,
        html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #dbeafe;border-radius:16px;background:#ffffff;color:#0f172a;"><p style="font-size:12px;font-weight:700;color:#1d4ed8;margin:0 0 8px;">AI READING PASSPORT</p><h2 style="font-size:18px;color:#0b2d73;margin:0 0 12px;">Mật khẩu tài khoản đã được đặt lại</h2><p style="font-size:14px;line-height:1.6;margin:0;">Quản trị viên vừa đặt lại mật khẩu cho <strong>${safeTarget}</strong>. Ở lần đăng nhập kế tiếp, bạn hãy nhập email này và tạo mật khẩu mới nhé.</p></div>`,
      });
    }

    res.json({ ok: true, targetEmail });
  });

  app.post('/api/admin/auth/roles', (req: Request, res: Response) => {
    const session = requireAdminAuth(req, res, 'admin');
    if (!session) return;

    const lists = getEffectiveAdminLists();
    const rawAdmins: unknown[] = Array.isArray(req.body?.adminEmails)
      ? req.body.adminEmails
      : lists.adminEmails;
    const rawViewers: unknown[] = Array.isArray(req.body?.viewerEmails)
      ? req.body.viewerEmails
      : lists.viewerEmails;

    const cleanAdmins: string[] = Array.from(
      new Set<string>([
        ...(lists.primaryAdminEmail ? [lists.primaryAdminEmail] : []),
        ...rawAdmins.map((v) => normalizeEmail(v)).filter((e) => EMAIL_REGEX.test(e)),
      ])
    );
    const cleanViewers: string[] = Array.from(
      new Set<string>(
        rawViewers
          .map((v) => normalizeEmail(v))
          .filter((e) => EMAIL_REGEX.test(e) && !cleanAdmins.includes(e))
      )
    );

    adminAuthStore.adminEmails = cleanAdmins;
    adminAuthStore.viewerEmails = cleanViewers;
    saveAdminAuthStore();

    const updated = getEffectiveAdminLists();
    res.json({
      adminEmails: updated.adminEmails,
      viewerEmails: updated.viewerEmails,
    });
  });

  app.post('/api/admin/auth/logout', (req: Request, res: Response) => {
    const session = verifyAdminBearer(req);
    if (session) {
      revokedTokenJtis.add(session.jti);
    }
    res.json({ ok: true });
  });

  // 1. AI Spellcheck for Book Title & Author (fast, low-latency with fallback)
  app.post('/api/books/spellcheck', async (req: Request, res: Response) => {
    try {
      const title = String(req.body?.title ?? '').trim().slice(0, 160);
      const author = String(req.body?.author ?? '').trim().slice(0, 120);
      if (!title) {
        res.status(400).json({ error: 'Vui lòng nhập tên cuốn sách cần kiểm tra.' });
        return;
      }

      const ai = createGeminiClient();
      const response = await generateContentFastWithRetry(ai, {
        contents: `Kiểm tra chính tả và chuẩn hóa tên sách tiếng Việt (hoặc sách dịch phổ biến tại Việt Nam) và tên tác giả sau:
- Tên sách học sinh nhập: "${title}"
- Tác giả học sinh nhập: "${author || '(chưa nhập)'}"

Nếu tên sách hoặc tên tác giả bị sai chính tả, thiếu dấu, sai viết hoa tên riêng, gõ nhầm chữ hoặc sai tên tác giả của cuốn sách đó, hãy đặt hasSuggestion = true và đề xuất tên chuẩn xác nhất (kèm tên tác giả đúng nếu tác giả trống hoặc sai). Nếu đã hoàn toàn chính xác, đặt hasSuggestion = false.`,
        systemInstruction:
          'Bạn là thủ thư trường học thân thiện, chuyên sửa lỗi chính tả và chuẩn hóa tên sách & tác giả tại Việt Nam. Trả về JSON đúng schema, ngắn gọn.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hasSuggestion: { type: Type.BOOLEAN },
            suggestedTitle: { type: Type.STRING },
            suggestedAuthor: { type: Type.STRING },
            reason: { type: Type.STRING },
          },
          required: ['hasSuggestion', 'suggestedTitle', 'suggestedAuthor', 'reason'],
        },
        deadlineMs: 6500,
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      const { status, message } = getFriendlyError(error);
      res.status(status).json({ error: message });
    }
  });

  // 2. Fast Cached AI "Giải Mã Cuốn Sách" Generator (< 3s target, 0s cached, 7s timeout guard)
  app.post('/api/puzzles/ai-generate', async (req: Request, res: Response) => {
    const title = String(req.body?.title ?? '').trim().slice(0, 160);
    const author = String(req.body?.author ?? '').trim().slice(0, 120);
    const stage = Number(req.body?.stage ?? 1);
    const difficultyName = String(req.body?.difficultyName ?? 'Dễ · Khởi hành').slice(0, 60);
    const studentReflection = String(req.body?.studentReflection ?? '').trim().slice(0, 400);

    if (!title) {
      res.status(400).json({ error: 'Vui lòng cung cấp tên cuốn sách để tạo thử thách đọc hiểu.' });
      return;
    }

    const cacheKey = normalizeBookKey(title);
    const cachedHit = quizCache.get(cacheKey);
    if (cachedHit) {
      res.json({
        bookThemeTag: cachedHit.bookThemeTag,
        secretKeyword: cachedHit.secretKeyword,
        keywordHint: cachedHit.keywordHint,
        keywordExplanation: cachedHit.keywordExplanation,
        illustrationEmoji: cachedHit.illustrationEmoji,
        illustrationCaption: cachedHit.illustrationCaption,
        pieces: cachedHit.pieces,
        cached: true,
        fallbackUsed: false,
      });
      return;
    }

    try {
      const ai = createGeminiClient();
      const prompt = `Tạo trò chơi "Giải Mã Cuốn Sách" (Vượt Chướng Ngại Vật) thật ngắn gọn, chuẩn xác cho cuốn sách:
- Tên sách: "${title}"
- Tác giả: "${author || 'Chưa rõ'}"
- Cấp độ: Chặng ${stage} (${difficultyName})
- Cảm nhận học sinh: "${studentReflection || 'Vừa đọc xong sách'}"

Yêu cầu bắt buộc:
1. secretKeyword: 1 từ khóa cốt lõi liên quan mật thiết đến nội dung/nhân vật/thông điệp cuốn sách, viết HOA tiếng Việt có dấu rõ ràng, độ dài từ 5 đến 12 chữ cái (không tính dấu cách), ví dụ: "TRƯỞNG THÀNH", "LÒNG DŨNG CẢM", "HOÀNG TỬ BÉ", "TÌNH BẠN".
2. keywordHint: 1 câu gợi ý thông minh giúp đoán từ khóa (không lặp lại chữ trong từ khóa).
3. keywordExplanation: 1-2 câu giải thích ý nghĩa sâu sắc của từ khóa với cuốn sách.
4. illustrationEmoji: Đúng 2 hoặc 3 emoji biểu tượng đặc trưng nhất mô tả từ khóa và cuốn sách (ví dụ: "🦗🌿✨").
5. illustrationCaption: Đúng 1 câu mô tả ngắn đầy hình ảnh về bức tranh bí mật ẩn sau 4 mảnh ghép.
6. pieces: Đúng 4 câu hỏi trắc nghiệm ngắn gọn (id 1..4) kiểm tra mức độ đọc hiểu thực tế về cuốn sách (nhân vật, sự kiện, chi tiết đặc trưng, ý nghĩa). Mỗi câu có 4 phương án ngắn, 1 đáp án đúng (correctIndex 0-3) và explanation 1 câu.`;

      const response = await generateContentFastWithRetry(ai, {
        contents: prompt,
        systemInstruction:
          'Bạn là thủ thư sáng tạo thiết kế game Giải Mã Cuốn Sách tốc độ cao cho học sinh Việt Nam. Trả về JSON súc tích, chuẩn xác, không dài dòng.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bookThemeTag: { type: Type.STRING },
            secretKeyword: { type: Type.STRING },
            keywordHint: { type: Type.STRING },
            keywordExplanation: { type: Type.STRING },
            illustrationEmoji: { type: Type.STRING },
            illustrationCaption: { type: Type.STRING },
            pieces: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.INTEGER },
                  pieceTitle: { type: Type.STRING },
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
                required: ['id', 'pieceTitle', 'question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: [
            'bookThemeTag',
            'secretKeyword',
            'keywordHint',
            'keywordExplanation',
            'illustrationEmoji',
            'illustrationCaption',
            'pieces',
          ],
        },
        deadlineMs: AI_PUZZLE_TIMEOUT_MS,
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (!Array.isArray(parsed.pieces) || parsed.pieces.length < 4) {
        throw new Error('INCOMPLETE_PIECES');
      }

      const normalizedPieces: CachedQuizPiece[] = parsed.pieces
        .slice(0, 4)
        .map((piece: Record<string, unknown>, idx: number) => {
          const opts = Array.isArray(piece.options) ? piece.options.slice(0, 4).map(String) : [];
          while (opts.length < 4) opts.push(`Phương án ${opts.length + 1}`);
          const rawIdx = Number(piece.correctIndex ?? 0);
          const safeIdx = Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < opts.length ? rawIdx : 0;
          return {
            id: idx + 1,
            pieceTitle: String(piece.pieceTitle || `Mảnh ghép ${idx + 1}`),
            question: String(piece.question || ''),
            options: opts,
            correctIndex: safeIdx,
            explanation: String(piece.explanation || 'Rất tốt! Em đã nắm được ý chính của cuốn sách.'),
          };
        });

      const rawKeyword = String(parsed.secretKeyword || 'TRI THỨC')
        .replace(/[^\p{L}\s]/gu, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toUpperCase();

      const payload: CachedQuizPayload = {
        bookThemeTag: String(parsed.bookThemeTag || 'Giải mã cuốn sách'),
        secretKeyword: rawKeyword.length >= 4 ? rawKeyword : 'TRI THỨC',
        keywordHint: String(
          parsed.keywordHint || 'Thông điệp cốt lõi mà tác giả gửi gắm xuyên suốt cuốn sách.'
        ),
        keywordExplanation: String(
          parsed.keywordExplanation ||
            `Từ khóa này kết tinh tinh thần và bài học ý nghĩa nhất của tác phẩm "${title}".`
        ),
        illustrationEmoji: String(parsed.illustrationEmoji || '📖✨🌟').slice(0, 16),
        illustrationCaption: String(
          parsed.illustrationCaption || `Bức tranh biểu tượng cho hành trình trong "${title}".`
        ),
        pieces: normalizedPieces,
        cachedAt: new Date().toISOString(),
      };

      quizCache.set(cacheKey, payload);
      saveQuizCacheToDisk();

      res.json({
        bookThemeTag: payload.bookThemeTag,
        secretKeyword: payload.secretKeyword,
        keywordHint: payload.keywordHint,
        keywordExplanation: payload.keywordExplanation,
        illustrationEmoji: payload.illustrationEmoji,
        illustrationCaption: payload.illustrationCaption,
        pieces: payload.pieces,
        cached: false,
        fallbackUsed: false,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error ?? '');
      // On 7-second timeout or transient 503 overload, immediately serve backup puzzle so student never gets stuck!
      if (
        errMsg.startsWith('TIMEOUT:') ||
        isRetryableOverloadError(error) ||
        errMsg === 'INCOMPLETE_PIECES'
      ) {
        const backup = buildBackupPuzzle(title, author);
        res.json({
          ...backup,
          cached: false,
          fallbackUsed: true,
        });
        return;
      }

      const { status, message } = getFriendlyError(error);
      res.status(status).json({ error: message });
    }
  });

  // 3. AI Reading Comprehension Evaluation & Stamp Feedback
  app.post('/api/quiz/ai-evaluate', async (req: Request, res: Response) => {
    try {
      const title = String(req.body?.title ?? '').trim().slice(0, 160);
      const author = String(req.body?.author ?? '').trim().slice(0, 120);
      const studentName = String(req.body?.studentName ?? 'Bạn đọc').trim().slice(0, 80);
      const stageLabel = String(req.body?.stageLabel ?? 'Chặng 1').slice(0, 60);
      const passThresholdPercent = Number(req.body?.passThresholdPercent ?? 50);
      const scorePercent = Math.max(0, Math.min(100, Number(req.body?.scorePercent ?? 0)));
      const correctCount = Number(req.body?.correctCount ?? 0);
      const totalCount = Math.max(1, Number(req.body?.totalCount ?? 4));
      const keywordSolved = Boolean(req.body?.keywordSolved);
      const studentReflection = String(req.body?.studentReflection ?? '').trim().slice(0, 500);
      const favoriteQuote = String(req.body?.favoriteQuote ?? '').trim().slice(0, 300);

      const passed = keywordSolved || scorePercent >= passThresholdPercent;

      const ai = createGeminiClient();
      const response = await generateContentFastWithRetry(ai, {
        contents: `Học sinh "${studentName}" vừa hoàn thành thử thách đọc hiểu cho cuốn sách "${title}" (${author || 'chưa rõ tác giả'}) ở ${stageLabel}:
- Kết quả mảnh ghép: ${correctCount}/${totalCount} câu đúng (${scorePercent}%, ngưỡng đạt: ${passThresholdPercent}%)
- Giải mã từ khóa bí mật: ${keywordSolved ? 'Thành công' : 'Chưa giải mã'}
- Trích dẫn tâm đắc: "${favoriteQuote || 'Chưa ghi'}"
- Cảm nhận của học sinh: "${studentReflection || 'Chưa ghi'}"
- Trạng thái: ${passed ? 'ĐẠT - Đủ điều kiện đóng dấu AI Reading Passport - Hộ chiếu sách thông minh' : 'CHƯA ĐẠT - Khuyến khích đọc kỹ lại sách'}

Hãy viết nhận xét ngắn gọn, ấm áp, khích lệ đúng tinh thần giáo dục học đường Việt Nam (2–3 câu cho phần nhận xét chính và 1 gợi ý đọc tiếp ngắn gọn).`,
        systemInstruction:
          'Bạn là cố vấn đọc sách AI của chương trình AI Reading Passport - Hộ chiếu sách thông minh. Giọng văn tích cực, gần gũi, trân trọng cảm nhận của học sinh. Trả về đúng JSON schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            feedbackTitle: { type: Type.STRING },
            encouragement: { type: Type.STRING },
            readingTip: { type: Type.STRING },
            stampTitle: { type: Type.STRING },
          },
          required: ['feedbackTitle', 'encouragement', 'readingTip', 'stampTitle'],
        },
        deadlineMs: 7000,
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        passed,
        scorePercent,
        feedbackTitle: String(
          parsed.feedbackTitle ||
            (passed ? 'Chúc mừng em đã giải mã thành công!' : 'Em hãy đọc kỹ thêm một chút nhé!')
        ),
        encouragement: String(
          parsed.encouragement ||
            (passed
              ? 'Em đã nắm bắt rất tốt nội dung và tinh thần của cuốn sách. Con dấu đọc sách chính thức đã được lưu vào Hộ chiếu của em.'
              : 'Em đã có khởi đầu đáng khen. Hãy lật lại vài trang quan trọng để hiểu sâu hơn các chi tiết và thử chinh phục lại nhé!')
        ),
        readingTip: String(
          parsed.readingTip || 'Hãy ghi lại 1 câu nói khiến em nhớ nhất mỗi khi gấp sách lại.'
        ),
        stampTitle: String(parsed.stampTitle || (passed ? 'ĐÃ XÁC NHẬN ĐỌC HIỂU' : 'CẦN RÈN LUYỆN THÊM')),
      });
    } catch (error) {
      const { status, message } = getFriendlyError(error);
      res.status(status).json({ error: message });
    }
  });

  // 4. Smart AI Reading Companion Chat (Sidebar 3D Robot)
  app.post('/api/ai/reading-companion', async (req: Request, res: Response) => {
    try {
      const message = String(req.body?.message ?? '').trim().slice(0, 1000);
      if (!message) {
        res.status(400).json({ error: 'Em hãy nhập câu hỏi cho Robot AI nhé!' });
        return;
      }

      const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
      const student = req.body?.studentContext ?? {};
      const studentName = String(student.fullName ?? 'bạn đọc nhỏ').slice(0, 80);
      const className = String(student.className ?? '').slice(0, 30);
      const favoriteGenre = String(student.favoriteGenre ?? '').slice(0, 120);
      const totalBooks = Number(student.totalBooks ?? 0);
      const stageLabel = String(student.stageLabel ?? 'Chặng 1').slice(0, 80);

      const contents = [
        ...rawHistory
          .filter(
            (m: Record<string, unknown>) =>
              (m.role === 'user' || m.role === 'model') && typeof m.text === 'string' && m.text.trim()
          )
          .map((m: Record<string, unknown>) => ({
            role: m.role as 'user' | 'model',
            parts: [{ text: String(m.text).slice(0, 1200) }],
          })),
        { role: 'user' as const, parts: [{ text: message }] },
      ];

      const ai = createGeminiClient();
      const response = await generateContentFastWithRetry(ai, {
        contents,
        systemInstruction: `Bạn là "Robot AI Thông Minh" — người bạn đồng hành đọc sách thân thiện trong website AI Reading Passport - Hộ chiếu sách thông minh.
Thông tin bạn đọc đang trò chuyện:
- Học sinh: ${studentName}${className ? ` (Lớp ${className})` : ''}
- Sở thích đọc: ${favoriteGenre || 'Khám phá nhiều thể loại'}
- Tiến độ hiện tại: ${totalBooks} cuốn sách đã check-in (${stageLabel})

Website có 6 Tủ sách chính trong Book World:
1. Tủ sách Bác Hồ
2. Tủ sách Tổ Quốc Trong Tim
3. Tác phẩm Dành cho Thiếu nhi
4. Tác phẩm Dành cho Tuổi Teen
5. Tác phẩm Kinh Điển
6. READ – SHARE – INSPIRE (cộng đồng chia sẻ cảm nhận sách)

Nguyên tắc trả lời:
- Trả lời bằng tiếng Việt trong sáng, ấm áp, gần gũi với học sinh, xưng "mình" hoặc "Robot AI" và gọi học sinh là "bạn" hoặc bằng tên riêng.
- Độ dài vừa phải (3–6 câu hoặc danh sách ngắn gọn 3–4 gạch đầu dòng dễ đọc), không lan man.
- Gợi ý sách phù hợp lứa tuổi, giúp tóm tắt nội dung hấp dẫn (không tiết lộ hết cái kết), hỗ trợ giải thích ý nghĩa sách, gợi ý cách viết cảm nhận hoặc tìm trích dẫn hay để Check-in AI Reading Passport - Hộ chiếu sách thông minh.`,
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Robot AI chưa kịp suy nghĩ xong, em hãy thử gửi lại nhé!' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      const { status, message } = getFriendlyError(error);
      res.status(status).json({ error: message });
    }
  });

  // 5. AI PDF Book / Catalog Extractor (Admin-only protected route)
  app.post('/api/ai/parse-book-catalog-pdf', async (req: Request, res: Response) => {
    const adminSession = requireAdminAuth(req, res, 'admin');
    if (!adminSession) return;
    try {
      const rawBase64 = String(req.body?.pdfBase64 ?? '').trim();
      const fileName = String(req.body?.fileName ?? 'danh_muc_sach.pdf').slice(0, 180);
      const shelfTitle = String(req.body?.shelfTitle ?? 'Thư viện sách').slice(0, 120);

      if (!rawBase64) {
        res.status(400).json({ error: 'Vui lòng chọn tệp PDF cần trích xuất danh mục sách.' });
        return;
      }

      const cleanBase64 = rawBase64.includes(',') ? rawBase64.split(',').pop() || '' : rawBase64;
      if (cleanBase64.length > 24 * 1024 * 1024) {
        res.status(413).json({
          error: 'Tệp PDF quá lớn để AI trích xuất tự động (tối đa ~18MB). Bạn vẫn có thể tải trực tiếp dưới dạng 1 tệp sách PDF.',
        });
        return;
      }

      const ai = createGeminiClient();
      const response = await generateContentFastWithRetry(ai, {
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: cleanBase64,
                },
              },
              {
                text: `Hãy đọc kỹ tệp PDF đính kèm ("${fileName}") dành cho "${shelfTitle}".
Nếu đây là DANH MỤC nhiều cuốn sách (ví dụ 01, 02, 03...), hãy trích xuất ĐẦY ĐỦ TẤT CẢ các đầu sách có trong tệp theo đúng thứ tự.
Nếu đây là 1 cuốn sách hoặc tài liệu đơn lẻ, hãy trích xuất thông tin của đúng 1 cuốn sách đó.

Với mỗi cuốn sách, trả về chính xác:
- title: Tên sách (bỏ số thứ tự 01., 02. ở đầu nếu có)
- author: Tên tác giả (nếu không ghi rõ thì ghi "Nhiều tác giả" hoặc "Đang cập nhật")
- publisher: Nhà xuất bản (ví dụ "NXB Kim Đồng", "NXB Trẻ", "Hồng Đức" — để chuỗi rỗng nếu không có)
- year: Năm xuất bản (chuỗi năm, ví dụ "2023")
- pages: Số trang (chuỗi, giữ nguyên dấu * nếu có như "192*", hoặc số trang ước tính nếu không ghi)
- genre: Thể loại ngắn gọn bằng tiếng Việt phù hợp với nội dung sách
- summary: Giữ NGUYÊN VĂN nội dung tóm tắt / giới thiệu có trong tệp PDF (không tự ý rút gọn hay viết lại khác đi; chỉ viết mô tả 2–3 câu nếu tệp gốc hoàn toàn không có phần tóm tắt).`,
              },
            ],
          },
        ],
        systemInstruction:
          'Bạn là thủ thư số chuyên đọc và số hóa danh mục sách PDF tiếng Việt cho thư viện trường học. Luôn trích xuất đầy đủ, chính xác từng đầu sách và trả về đúng JSON schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            books: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  author: { type: Type.STRING },
                  publisher: { type: Type.STRING },
                  year: { type: Type.STRING },
                  pages: { type: Type.STRING },
                  genre: { type: Type.STRING },
                  summary: { type: Type.STRING },
                },
                required: ['title', 'author', 'publisher', 'year', 'pages', 'genre', 'summary'],
              },
            },
          },
          required: ['books'],
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const rawBooks = Array.isArray(parsed.books) ? parsed.books : [];
      const books = rawBooks
        .map((item: Record<string, unknown>) => ({
          title: String(item.title ?? '').replace(/^\d+\.\s*/, '').trim(),
          author: String(item.author ?? '').trim() || 'Đang cập nhật',
          publisher: String(item.publisher ?? '').trim(),
          year: String(item.year ?? '').trim() || String(new Date().getFullYear()),
          pages: String(item.pages ?? '').trim(),
          genre: String(item.genre ?? '').trim() || 'Tài liệu thư viện',
          summary: String(item.summary ?? '').trim(),
        }))
        .filter((b: { title: string }) => b.title.length > 0);

      if (books.length === 0) {
        res.status(422).json({
          error: 'Chưa nhận diện được đầu sách nào trong tệp PDF này. Bạn có thể tải tệp lên theo chế độ 1 tệp PDF trực tiếp.',
        });
        return;
      }

      res.json({ books });
    } catch (error) {
      const { status, message } = getFriendlyError(error);
      res.status(status).json({ error: message });
    }
  });

  // ==================== BOOK WORLD LIBRARY API (SERVER-PERSISTED BOOKS & MEDIA) ====================
  app.get('/api/library/books', (_req: Request, res: Response) => {
    ensureFreshLibraryBooksStore();
    res.json({ books: libraryBooksStore });
  });

  app.get('/api/library/media/:fileId', (req: Request, res: Response) => {
    const fileId = String(req.params.fileId ?? '');
    if (!SAFE_MEDIA_FILENAME_REGEX.test(fileId)) {
      res.status(400).json({ error: 'Tên tệp không hợp lệ.' });
      return;
    }
    const ext = path.extname(fileId).toLowerCase();
    const contentType = MEDIA_EXT_TO_MIME[ext];
    if (!contentType) {
      res.status(403).json({ error: 'Định dạng tệp không được hỗ trợ.' });
      return;
    }
    const resolved = path.resolve(LIBRARY_MEDIA_DIR, fileId);
    if (!resolved.startsWith(LIBRARY_MEDIA_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Không tìm thấy tệp phương tiện.' });
      return;
    }
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  app.post('/api/library/books/bulk', (req: Request, res: Response) => {
    const session = requireAdminAuth(req, res, 'admin');
    if (!session) return;
    ensureFreshLibraryBooksStore();

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (rawItems.length === 0 || rawItems.length > 500) {
      res.status(400).json({ error: 'Danh sách đầu sách gửi lên phải có từ 1 đến 500 cuốn.' });
      return;
    }

    const defaultShelfId = normalizeShelfId(req.body?.defaultShelfId);
    const overwriteExisting = req.body?.overwriteExisting !== false;
    const overrideShelf = req.body?.overrideShelf !== false;
    const sourceFileName = String(req.body?.fileName ?? '').trim().slice(0, 200);
    const sourceFileType = String(req.body?.fileType ?? 'catalog/excel').trim().slice(0, 100);
    const uploadedBy =
      String(req.body?.uploadedBy ?? '').trim().slice(0, 120) || `Admin (${session.email})`;

    let sharedFileUrl: string | undefined;
    let sharedFileSize = 0;
    let sharedFileMime = sourceFileType;
    if (typeof req.body?.sharedFileDataUrl === 'string' && req.body.sharedFileDataUrl.startsWith('data:')) {
      const savedShared = saveBase64MediaFile(req.body.sharedFileDataUrl, 'file');
      if (!savedShared) {
        res.status(400).json({ error: 'Tệp sách PDF đính kèm không hợp lệ hoặc vượt quá 25MB.' });
        return;
      }
      sharedFileUrl = savedShared.url;
      sharedFileSize = savedShared.size;
      sharedFileMime = savedShared.mime;
    }

    const existing = [...libraryBooksStore];
    const existingIndexById = new Map<string, number>();
    const existingIndexByKey = new Map<string, number>();
    const existingIndexByTitle = new Map<string, number>();
    existing.forEach((b, idx) => {
      existingIndexById.set(b.id, idx);
      const tKey = b.title.trim().toLowerCase();
      existingIndexByKey.set(`${tKey}::${b.author.trim().toLowerCase()}`, idx);
      if (!existingIndexByTitle.has(tKey)) existingIndexByTitle.set(tKey, idx);
    });

    const newEntries: ServerLibraryBook[] = [];
    const seenInBatch = new Set<string>();
    const obsoleteMediaUrls: (string | undefined)[] = [];
    const baseTime = Date.now();
    let updated = 0;
    let skippedDuplicates = 0;
    let coversImported = 0;

    for (let idx = 0; idx < rawItems.length; idx += 1) {
      const item = rawItems[idx] as Record<string, unknown>;
      const title = String(item?.title ?? '').trim().slice(0, 300);
      if (!title) continue;
      const author = String(item?.author ?? '').trim().slice(0, 200) || 'Nhiều tác giả';
      const titleKey = title.toLowerCase();
      const dedupKey = `${titleKey}::${author.toLowerCase()}`;
      if (seenInBatch.has(dedupKey)) {
        skippedDuplicates += 1;
        continue;
      }
      seenInBatch.add(dedupKey);

      const itemShelf = item?.shelfId ? normalizeShelfId(item.shelfId, defaultShelfId) : defaultShelfId;
      const shelfId = overrideShelf ? defaultShelfId : itemShelf;
      const publisher = String(item?.publisher ?? '').trim().slice(0, 200) || undefined;
      const year = String(item?.year ?? '').trim().slice(0, 20) || String(new Date().getFullYear());
      const pagesRaw = String(item?.pages ?? '').trim().slice(0, 40);
      const parsedPages = parseInt(pagesRaw, 10);
      const pages = Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : 160;
      const genre = String(item?.genre ?? '').trim().slice(0, 120) || 'Danh mục thư viện';
      const rawSummary = String(item?.summary ?? '').trim().slice(0, 25000);
      const hasCustomSummary = rawSummary.length > 0;
      const summary =
        rawSummary ||
        `Đầu sách "${title}" của tác giả ${author}${publisher ? ` (${publisher})` : ''}.`;

      let resolvedCoverUrl: string | undefined;
      if (typeof item?.coverDataUrl === 'string' && item.coverDataUrl.startsWith('data:')) {
        const savedCover = saveBase64MediaFile(item.coverDataUrl, 'cover');
        if (savedCover) {
          resolvedCoverUrl = savedCover.url;
          coversImported += 1;
        }
      } else {
        const cleanUrl = sanitizePublicCoverUrl(item?.coverImageUrl);
        if (cleanUrl) {
          resolvedCoverUrl = cleanUrl;
          coversImported += 1;
        }
      }

      let resolvedFileUrl = sharedFileUrl;
      let resolvedFileSize = sharedFileSize;
      let resolvedFileMime = sharedFileMime;
      let resolvedFileName = String(item?.fileName ?? sourceFileName).trim().slice(0, 200);
      if (typeof item?.fileDataUrl === 'string' && item.fileDataUrl.startsWith('data:')) {
        const savedFile = saveBase64MediaFile(item.fileDataUrl, 'file');
        if (savedFile) {
          resolvedFileUrl = savedFile.url;
          resolvedFileSize = savedFile.size;
          resolvedFileMime = savedFile.mime;
        }
      }

      const itemId = typeof item?.id === 'string' && item.id.trim().length > 0 ? item.id.trim().slice(0, 120) : '';
      const existingIdx =
        (itemId ? existingIndexById.get(itemId) : undefined) ??
        existingIndexByKey.get(dedupKey) ??
        (overwriteExisting ? existingIndexByTitle.get(titleKey) : undefined);

      if (existingIdx !== undefined) {
        if (!overwriteExisting) {
          skippedDuplicates += 1;
          continue;
        }
        const prev = existing[existingIdx];
        if (resolvedCoverUrl && prev.coverImageUrl && prev.coverImageUrl !== resolvedCoverUrl) {
          obsoleteMediaUrls.push(prev.coverImageUrl);
        }
        if (resolvedFileUrl && prev.fileUrl && prev.fileUrl !== resolvedFileUrl) {
          obsoleteMediaUrls.push(prev.fileUrl);
        }
        existing[existingIdx] = {
          ...prev,
          shelfIds: [shelfId],
          title,
          author: String(item?.author ?? '').trim().slice(0, 200) || prev.author,
          publisher: publisher ?? prev.publisher,
          genre: String(item?.genre ?? '').trim().slice(0, 120) || prev.genre,
          year: String(item?.year ?? '').trim().slice(0, 20) || prev.year,
          pages: pagesRaw ? pages : prev.pages,
          pagesLabel: pagesRaw || prev.pagesLabel,
          shortDesc: hasCustomSummary ? rawSummary : prev.shortDesc,
          fullSummary: hasCustomSummary ? rawSummary : prev.fullSummary,
          hasCustomSummary: hasCustomSummary || prev.hasCustomSummary,
          cover: SERVER_SHELF_COVERS[shelfId],
          coverImageUrl: resolvedCoverUrl ?? prev.coverImageUrl,
          hasAttachedFile: Boolean(resolvedFileUrl || prev.hasAttachedFile),
          fileUrl: resolvedFileUrl ?? prev.fileUrl,
          fileName: resolvedFileName || prev.fileName,
          fileType: resolvedFileUrl ? resolvedFileMime : prev.fileType,
          fileSize: resolvedFileUrl ? resolvedFileSize : prev.fileSize,
          uploadedBy,
          uploadedAt: new Date().toISOString(),
        };
        updated += 1;
        continue;
      }

      const hasAttachedFile = Boolean(resolvedFileUrl);
      const id = itemId || `lib-${baseTime}-${idx}-${crypto.randomBytes(3).toString('hex')}`;
      newEntries.push({
        id,
        isUploaded: true,
        hasAttachedFile,
        fileUrl: resolvedFileUrl,
        shelfIds: [shelfId],
        title,
        author,
        publisher,
        genre,
        year,
        pages,
        pagesLabel: pagesRaw || undefined,
        ageGroup: 'Dành cho học sinh',
        shortDesc: summary,
        fullSummary: summary,
        hasCustomSummary,
        highlights: [
          ...(publisher ? [`Nhà xuất bản: ${publisher} (${year})`] : [`Năm xuất bản: ${year}`]),
          `Số trang: ${pagesRaw || pages} trang`,
          ...(resolvedFileName ? [`Nguồn tệp: ${resolvedFileName}`] : []),
        ],
        cover: SERVER_SHELF_COVERS[shelfId],
        coverImageUrl: resolvedCoverUrl,
        fileName: resolvedFileName,
        fileType: resolvedFileMime || 'catalog/excel',
        fileSize: resolvedFileSize,
        uploadedBy,
        uploadedAt: new Date().toISOString(),
      });
    }

    libraryBooksStore = [...newEntries, ...existing];
    saveLibraryBooksStore();
    cleanupUnreferencedMedia(obsoleteMediaUrls);

    res.json({
      books: libraryBooksStore,
      added: newEntries.length,
      updated,
      skippedDuplicates,
      coversImported,
    });
  });

  app.patch('/api/library/books/:id', (req: Request, res: Response) => {
    const session = requireAdminAuth(req, res, 'admin');
    if (!session) return;
    ensureFreshLibraryBooksStore();

    const bookId = String(req.params.id ?? '').trim();
    const idx = libraryBooksStore.findIndex((b) => b.id === bookId);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy đầu sách cần cập nhật.' });
      return;
    }

    const current = libraryBooksStore[idx];
    const obsoleteMediaUrls: (string | undefined)[] = [];
    let nextShelfIds = current.shelfIds;
    let nextCover = current.cover;
    let nextCoverImageUrl = current.coverImageUrl;

    if (req.body?.shelfId !== undefined) {
      const requestedShelf = String(req.body.shelfId).trim();
      if (!VALID_SHELF_IDS.has(requestedShelf)) {
        res.status(400).json({ error: 'Danh mục tủ sách không hợp lệ.' });
        return;
      }
      nextShelfIds = [requestedShelf];
      nextCover = SERVER_SHELF_COVERS[requestedShelf];
    }

    if (typeof req.body?.coverDataUrl === 'string' && req.body.coverDataUrl.startsWith('data:')) {
      const savedCover = saveBase64MediaFile(req.body.coverDataUrl, 'cover');
      if (!savedCover) {
        res.status(400).json({ error: 'Ảnh bìa không hợp lệ hoặc vượt quá 5MB (chỉ hỗ trợ PNG/JPG/WebP/GIF).' });
        return;
      }
      if (current.coverImageUrl) obsoleteMediaUrls.push(current.coverImageUrl);
      nextCoverImageUrl = savedCover.url;
    }

    libraryBooksStore[idx] = {
      ...current,
      shelfIds: nextShelfIds,
      cover: nextCover,
      coverImageUrl: nextCoverImageUrl,
    };
    saveLibraryBooksStore();
    cleanupUnreferencedMedia(obsoleteMediaUrls);
    res.json({ books: libraryBooksStore });
  });

  app.delete('/api/library/books/:id', (req: Request, res: Response) => {
    const session = requireAdminAuth(req, res, 'admin');
    if (!session) return;
    ensureFreshLibraryBooksStore();

    const bookId = String(req.params.id ?? '').trim();
    const target = libraryBooksStore.find((b) => b.id === bookId);
    if (!target) {
      res.json({ books: libraryBooksStore });
      return;
    }

    libraryBooksStore = libraryBooksStore.filter((b) => b.id !== bookId);
    saveLibraryBooksStore();
    cleanupUnreferencedMedia([target.coverImageUrl, target.fileUrl]);
    res.json({ books: libraryBooksStore });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reading Passport server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
