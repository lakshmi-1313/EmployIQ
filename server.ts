import 'dotenv/config';
import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import nodemailer from 'nodemailer';
import multer from 'multer';
import JSZip from 'jszip';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 15 * 1024 * 1024,
      fieldSize: 20 * 1024 * 1024,
    }
  });

  app.use(express.json({ limit: '15mb' }));

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  // Initialize SQLite Database
  const sqlitePath = path.resolve(__dirname, 'nsep.db');
  const sqliteDb = new DatabaseSync(sqlitePath);
  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT UNIQUE,
      name TEXT NOT NULL,
      full_name TEXT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      role TEXT DEFAULT 'candidate',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS user_progress (
      user_id TEXT PRIMARY KEY,
      email TEXT DEFAULT '',
      progress_data TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS user_roadmaps (
      user_id TEXT NOT NULL,
      role_key TEXT NOT NULL,
      target_role TEXT NOT NULL,
      detected_role TEXT NOT NULL,
      skills_json TEXT DEFAULT '[]',
      skill_gaps_json TEXT DEFAULT '[]',
      tracks_json TEXT NOT NULL,
      roadmaps_json TEXT NOT NULL,
      source TEXT DEFAULT 'gemini',
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, role_key)
    );
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      company TEXT NOT NULL,
      domain TEXT NOT NULL,
      location TEXT NOT NULL,
      work_mode TEXT NOT NULL,
      min_lpa REAL NOT NULL,
      max_lpa REAL NOT NULL,
      required_skills_json TEXT NOT NULL,
      preferred_skills_json TEXT NOT NULL,
      description TEXT NOT NULL,
      source TEXT DEFAULT 'seed',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      job_id TEXT DEFAULT '',
      role TEXT NOT NULL,
      company TEXT NOT NULL,
      location TEXT DEFAULT '',
      work_mode TEXT DEFAULT 'Hybrid',
      ctc_band TEXT DEFAULT '',
      salary_min REAL DEFAULT 0,
      salary_max REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Saved',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_applications_user_role_company
      ON applications(user_id, LOWER(role), LOWER(company));
  `);

  try {
    const cols = sqliteDb.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
    const colNames = new Set(cols.map((c) => c.name));
    if (!colNames.has('user_id')) {
      sqliteDb.exec('ALTER TABLE users ADD COLUMN user_id TEXT');
      sqliteDb.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_user_id ON users(user_id)');
    }
    if (!colNames.has('full_name')) {
      sqliteDb.exec('ALTER TABLE users ADD COLUMN full_name TEXT');
    }
    if (!colNames.has('role')) {
      sqliteDb.exec("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'candidate'");
    }
    sqliteDb.exec("UPDATE users SET user_id = 'USR-' || id WHERE user_id IS NULL OR user_id = ''");
    sqliteDb.exec("UPDATE users SET full_name = name WHERE full_name IS NULL OR full_name = ''");
  } catch (migrationErr: any) {
    console.warn('SQLite users column check note:', migrationErr?.message || migrationErr);
  }
  console.log('Connected to SQLite database (nsep.db)');

  const JWT_SECRET =
    process.env.JWT_SECRET ||
    process.env.SESSION_SECRET ||
    crypto.randomBytes(32).toString('hex');
  if (!process.env.JWT_SECRET && !process.env.SESSION_SECRET) {
    console.warn('JWT_SECRET not set in environment; using a temporary in-memory key for this run.');
  }
  const BCRYPT_ROUNDS = 10;

  function isBcryptHash(hash: string): boolean {
    return typeof hash === 'string' && /^\$2[aby]\$\d{2}\$/.test(hash);
  }

  function hashPasswordPbkdf2(password: string, salt: string): string {
    return crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex');
  }

  function verifyPasswordPbkdf2(password: string, salt: string, storedHash: string): boolean {
    if (!salt || !storedHash) return false;
    const computed = hashPasswordPbkdf2(password, salt);
    const bufA = Buffer.from(computed, 'hex');
    const bufB = Buffer.from(storedHash, 'hex');
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  async function verifyUserPassword(
    password: string,
    row: { id: number; password_hash: string; salt?: string | null }
  ): Promise<boolean> {
    if (!row?.password_hash) return false;
    if (isBcryptHash(row.password_hash)) {
      return bcrypt.compare(password, row.password_hash);
    }
    const legacyOk = verifyPasswordPbkdf2(password, row.salt || '', row.password_hash);
    if (legacyOk) {
      try {
        const upgradedHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
        sqliteDb.prepare('UPDATE users SET password_hash = ?, salt = ? WHERE id = ?').run(upgradedHash, '', row.id);
      } catch (upgradeErr: any) {
        console.warn('Password hash upgrade notice:', upgradeErr?.message || upgradeErr);
      }
    }
    return legacyOk;
  }

  // Seed default Admin account if it does not already exist
  try {
    const adminEmail = 'admin@employiq.ai';
    const existingAdmin = sqliteDb.prepare('SELECT id, role FROM users WHERE LOWER(email) = ?').get(adminEmail) as
      | { id: number; role?: string }
      | undefined;
    if (!existingAdmin) {
      const adminSeedPass = process.env.ADMIN_SEED_PASSWORD || 'Admin@123';
      const adminHash = await bcrypt.hash(adminSeedPass, BCRYPT_ROUNDS);
      const adminUserId = 'ADM-0001';
      sqliteDb
        .prepare(
          'INSERT INTO users (user_id, name, full_name, email, password_hash, salt, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .run(
          adminUserId,
          'EmployIQ Administrator',
          'EmployIQ Administrator',
          adminEmail,
          adminHash,
          '',
          'admin',
          new Date().toISOString()
        );
      console.log('Seeded default EmployIQ administrator account (admin@employiq.ai)');
    } else if (existingAdmin.role !== 'admin') {
      sqliteDb.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(existingAdmin.id);
    }
  } catch (seedErr: any) {
    console.warn('Admin account seed notice:', seedErr?.message || seedErr);
  }

  function signAuthToken(payload: { user_id: string; email: string; role: string }): string {
    return jwt.sign(
      {
        user_id: payload.user_id,
        email: payload.email,
        role: payload.role,
      },
      JWT_SECRET,
      { algorithm: 'HS256', expiresIn: '7d' }
    );
  }

  function extractTokenFromRequest(req: express.Request): string | null {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const bearer = authHeader.slice(7).trim();
      if (bearer) return bearer;
    }
    const cookieHeader = req.headers.cookie;
    if (typeof cookieHeader === 'string' && cookieHeader.length > 0) {
      const pairs = cookieHeader.split(';');
      for (const pair of pairs) {
        const idx = pair.indexOf('=');
        if (idx === -1) continue;
        const k = pair.slice(0, idx).trim();
        if (k === 'employiq_session') {
          try {
            return decodeURIComponent(pair.slice(idx + 1).trim());
          } catch {
            return pair.slice(idx + 1).trim();
          }
        }
      }
    }
    return null;
  }

  function verifyAuthToken(
    reqOrHeader: express.Request | unknown
  ): { user_id: string; email: string; role: string } | null {
    let token: string | null = null;
    if (typeof reqOrHeader === 'string') {
      if (reqOrHeader.startsWith('Bearer ')) token = reqOrHeader.slice(7).trim();
    } else if (reqOrHeader && typeof reqOrHeader === 'object' && 'headers' in reqOrHeader) {
      token = extractTokenFromRequest(reqOrHeader as express.Request);
    }
    if (!token) return null;
    try {
      const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload;
      if (!decoded || typeof decoded !== 'object') return null;
      return {
        user_id: String(decoded.user_id || ''),
        email: String(decoded.email || ''),
        role: String(decoded.role || 'candidate'),
      };
    } catch {
      return null;
    }
  }

  function isHttpsRequest(req: express.Request): boolean {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
    return req.secure || forwardedProto === 'https';
  }

  function buildSessionCookieOptions(req: express.Request, maxAge?: number): express.CookieOptions {
    const secure = isHttpsRequest(req);
    const opts: Record<string, any> = {
      httpOnly: true,
      path: '/',
      secure,
      sameSite: secure ? 'none' : 'lax',
    };
    if (secure) {
      opts.partitioned = true;
    }
    if (typeof maxAge === 'number') {
      opts.maxAge = maxAge;
    }
    return opts as express.CookieOptions;
  }

  function setSessionCookie(req: express.Request, res: express.Response, token: string) {
    res.cookie('employiq_session', token, buildSessionCookieOptions(req, 7 * 24 * 60 * 60 * 1000));
  }

  function clearSessionCookie(req: express.Request, res: express.Response) {
    res.clearCookie('employiq_session', buildSessionCookieOptions(req));
  }

  function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
    const claim = verifyAuthToken(req);
    if (!claim || (!claim.user_id && !claim.email)) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    (req as any).authUser = claim;
    next();
  }

  // Health and configuration check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      gemini_configured: Boolean(process.env.GEMINI_API_KEY),
      storage_mode: 'sqlite',
    });
  });

  // In-memory rate limiting store for welcome email dispatch (10-minute window)
  const ipRateLimits = new Map<string, { count: number; resetAt: number }>();
  const recipientRateLimits = new Map<string, number>();

  function escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Text Sanitization Helper: Strips raw Markdown heading hashes, backticks, asterisks, and formatting artifacts
  function cleanMarkdownText(text: unknown): string {
    if (typeof text !== 'string') return '';
    return text
      // 1. Remove code fence blocks
      .replace(/^```[a-zA-Z0-9_-]*\s*$/gm, '')
      .replace(/```/g, '')
      // 2. Remove inline code backticks
      .replace(/`([^`\n]+)`/g, '$1')
      .replace(/`/g, '')
      // 3. Strip Markdown heading hashes at start of line: #### 2. Title -> 2. Title
      .replace(/^#{1,6}\s*(.+)$/gm, '$1')
      // 4. Strip bold / italic asterisks: **text** -> text, *text* -> text
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*\n]+)\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/_([^_\n]+)_/g, '$1')
      // 5. Convert bullet points (* or - or + at start of line) to clean bullet symbol
      .replace(/^[\s]*[\*\-+]\s+/gm, '• ')
      // 6. Clean stray asterisks or hashes
      .replace(/\*{1,}/g, '')
      .replace(/#{1,}/g, '')
      // 7. Normalize multi-spaces & blank lines
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function cleanQuestionText(text: unknown): string {
    if (typeof text !== 'string') return '';
    return cleanMarkdownText(text)
      .replace(/^["']|["']$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Welcome Email dispatch endpoint (Real Nodemailer SMTP Integration with Fallback)
  app.post('/api/send-welcome-email', async (req, res) => {
    const defaultSubject = 'Welcome to EmployIQ – Thank you for registering!';
    const rawEmail = req.body?.email;
    const rawName = req.body?.name;
    const rawUserId = req.body?.userId;

    // 1. Input Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!rawEmail || typeof rawEmail !== 'string' || rawEmail.length > 254 || !emailRegex.test(rawEmail.trim())) {
      console.warn(`[NSEP 2.0 Mail Service] Rejected dispatch: Invalid email format (${String(rawEmail).slice(0, 50)})`);
      return res.json({
        success: false,
        recipient: String(rawEmail || ''),
        subject: defaultSubject,
        messageId: '',
        dispatchedAt: new Date().toISOString(),
        note: 'Invalid email address',
      });
    }

    const cleanEmail = rawEmail.trim().toLowerCase();
    const cleanName = (typeof rawName === 'string' && rawName.trim().length > 0)
      ? rawName.trim().slice(0, 100)
      : 'Candidate';
    const cleanUserId = (typeof rawUserId === 'string' && rawUserId.trim().length > 0)
      ? rawUserId.trim().slice(0, 50)
      : `USR-${Date.now().toString().slice(-4)}`;

    // 2. In-Memory Rate Limiting (5 requests per IP / 10 mins; 1 request per recipient / 10 mins)
    const now = Date.now();
    const windowMs = 10 * 60 * 1000;
    const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';

    const ipEntry = ipRateLimits.get(clientIp);
    if (ipEntry && ipEntry.resetAt > now) {
      if (ipEntry.count >= 5) {
        console.warn(`[NSEP 2.0 Mail Service] Rate limit exceeded for IP: ${clientIp}`);
        return res.json({
          success: false,
          recipient: cleanEmail,
          subject: defaultSubject,
          messageId: `RATELIMIT-${Date.now()}`,
          dispatchedAt: new Date().toISOString(),
          note: 'Rate limit exceeded for this IP. Please try again later.',
        });
      }
      ipEntry.count += 1;
    } else {
      ipRateLimits.set(clientIp, { count: 1, resetAt: now + windowMs });
    }

    const recipientNextAllowed = recipientRateLimits.get(cleanEmail);
    if (recipientNextAllowed && recipientNextAllowed > now) {
      console.warn(`[NSEP 2.0 Mail Service] Rate limit: Email already dispatched to ${cleanEmail} within 10 minutes.`);
      return res.json({
        success: false,
        recipient: cleanEmail,
        subject: defaultSubject,
        messageId: `RATELIMIT-${Date.now()}`,
        dispatchedAt: new Date().toISOString(),
        note: 'A welcome email was already recently dispatched to this email address.',
      });
    }
    recipientRateLimits.set(cleanEmail, now + windowMs);

    // Periodic cleanup of rate limit maps to prevent memory accumulation
    if (ipRateLimits.size > 1000) {
      for (const [key, val] of ipRateLimits.entries()) {
        if (val.resetAt <= now) ipRateLimits.delete(key);
      }
    }
    if (recipientRateLimits.size > 1000) {
      for (const [key, resetTime] of recipientRateLimits.entries()) {
        if (resetTime <= now) recipientRateLimits.delete(key);
      }
    }

    // 3. SMTP Configuration & Credentials Check
    const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
    const smtpPort = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465;
    const smtpSecure = process.env.SMTP_SECURE !== undefined ? process.env.SMTP_SECURE === 'true' : smtpPort === 465;
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const mailFrom = process.env.MAIL_FROM?.trim() || (smtpUser ? `EmployIQ <${smtpUser}>` : 'EmployIQ <no-reply@employiq.org>');

    // Graceful Fallback if SMTP secrets are not configured in environment
    if (!smtpUser || !smtpPass) {
      console.log(`[NSEP 2.0 Mail Service] SMTP credentials not configured (fallback mode). Registration confirmed for: ${cleanEmail} (${cleanName}, ID: ${cleanUserId})`);
      return res.json({
        success: false,
        recipient: cleanEmail,
        subject: defaultSubject,
        messageId: `NSEP-FALLBACK-${Date.now()}`,
        dispatchedAt: new Date().toISOString(),
        note: 'SMTP credentials not configured. Registration logged to server console in fallback mode.',
      });
    }

    // 4. Content Formatting (Both HTML and Plain-Text Versions)
    const escapedName = escapeHtml(cleanName);
    const escapedUserId = escapeHtml(cleanUserId);

    const plainTextContent = `Dear ${cleanName},

Thank you for registering with EmployIQ. Your account has been created successfully and your registration is confirmed.

Every great career begins with a single step, and by joining today you have taken an important one. EmployIQ is here to help you discover the right roles, close skill gaps, and prepare with confidence. Your potential is real and meaningful opportunities are waiting.

What you can do next:
- Complete your Candidate Profile to activate personalized career matching
- Explore algorithmic job recommendations and required skill benchmarks
- Build and track your 12-Week placement preparation roadmap
- Practise simulated mock interviews and comprehensive aptitude assessments

Candidate Reference ID: ${cleanUserId}

Warm regards,
Team EmployIQ
Directorate of Workforce Analytics & Employment Intelligence

---
You received this email because this address was used to register on EmployIQ. If this was not you, please ignore this message.`;

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to EmployIQ</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);" cellspacing="0" cellpadding="0">
          <!-- Header Banner -->
          <tr>
            <td style="background-color: #2563eb; padding: 28px 32px; text-align: left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <div style="display: inline-block; background-color: #1d4ed8; color: #ffffff; font-weight: 800; font-size: 18px; width: 36px; height: 36px; line-height: 36px; text-align: center; border-radius: 8px; margin-bottom: 8px;">E</div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 800; letter-spacing: -0.02em;">EmployIQ</h1>
                    <p style="margin: 4px 0 0; color: #bfdbfe; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em;">AI-Assisted Employment Intelligence</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body Content -->
          <tr>
            <td style="padding: 32px 32px 24px;">
              <h2 style="margin: 0 0 16px; color: #0f172a; font-size: 18px; font-weight: 700;">Welcome, ${escapedName}!</h2>
              <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #334155;">
                Thank you for registering with <strong>EmployIQ</strong>. Your account has been created successfully and your registration is confirmed.
              </p>
              <div style="background-color: #eff6ff; border-left: 4px solid #2563eb; padding: 14px 16px; border-radius: 0 8px 8px 0; margin-bottom: 24px;">
                <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #1e40af; font-weight: 500;">
                  Every great career begins with a single step, and by joining today you have taken an important one. EmployIQ is here to help you discover the right roles, close skill gaps, and prepare with confidence. Your potential is real and meaningful opportunities are waiting.
                </p>
              </div>
              <h3 style="margin: 0 0 12px; font-size: 13px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.05em;">What You Can Do Next:</h3>
              <ul style="margin: 0 0 24px; padding-left: 20px; font-size: 13px; line-height: 1.8; color: #475569;">
                <li><strong>Complete your Candidate Profile:</strong> Enter your skills and projects to calculate your 0–100 Readiness Score.</li>
                <li><strong>Explore Job Recommendations:</strong> Review explainable matches with transparent skill-gap diagnostics.</li>
                <li><strong>12-Week Preparation Roadmap:</strong> Follow structured milestones from foundations to system design.</li>
                <li><strong>Practise Assessments:</strong> Prepare with simulated mock interviews and the 275+ aptitude question bank.</li>
              </ul>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 12px 16px; font-size: 12px; color: #64748b;">
                    Candidate Reference ID: <strong style="color: #0f172a; font-family: monospace;">${escapedUserId}</strong>
                  </td>
                </tr>
              </table>
              <p style="margin: 0; font-size: 13px; color: #475569;">
                Warm regards,<br>
                <strong style="color: #0f172a;">Team EmployIQ</strong><br>
                <span style="font-size: 12px; color: #64748b;">Directorate of Workforce Analytics &amp; Employment Intelligence</span>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 32px; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #94a3b8; line-height: 1.5;">
                You received this email because this address was used to register on EmployIQ.<br>
                If this was not you, please ignore this message.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    // 5. Asynchronous SMTP Transmission with Short Timeout (~8 seconds)
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 8000,
      });

      const sendPromise = transporter.sendMail({
        from: mailFrom,
        to: cleanEmail,
        subject: defaultSubject,
        text: plainTextContent,
        html: htmlContent,
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('SMTP transmission timed out after 8 seconds')), 8000)
      );

      const info = (await Promise.race([sendPromise, timeoutPromise])) as any;
      console.log(`[NSEP 2.0 Mail Service] Welcome email successfully sent to: ${cleanEmail} (Message ID: ${info.messageId})`);

      return res.json({
        success: true,
        recipient: cleanEmail,
        subject: defaultSubject,
        messageId: info.messageId,
        dispatchedAt: new Date().toISOString(),
        note: `Welcome email sent to ${cleanEmail}`,
      });
    } catch (mailError: any) {
      console.warn(`[NSEP 2.0 Mail Service] Failed to send welcome email via SMTP: ${mailError?.message || mailError}`);
      return res.json({
        success: false,
        recipient: cleanEmail,
        subject: defaultSubject,
        messageId: `NSEP-ERR-${Date.now()}`,
        dispatchedAt: new Date().toISOString(),
        note: `Failed to deliver email via SMTP: ${mailError?.message || 'Network timeout'}. Registration remains intact.`,
      });
    }
  });

  async function generateWithModelFallback(params: {
    contents: any;
    systemInstruction?: string;
    temperature?: number;
    responseMimeType?: string;
    models?: string[];
  }): Promise<{ text: string; modelUsed: string }> {
    const modelsToTry = params.models || ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-lite'];
    let lastError: any = null;

    for (const modelName of modelsToTry) {
      try {
        const config: Record<string, any> = {
          httpOptions: { timeout: 30000 },
        };
        if (params.systemInstruction !== undefined) {
          config.systemInstruction = params.systemInstruction;
        }
        if (params.temperature !== undefined) {
          config.temperature = params.temperature;
        }
        if (params.responseMimeType !== undefined) {
          config.responseMimeType = params.responseMimeType;
        }

        const response = await ai.models.generateContent({
          model: modelName,
          contents: params.contents,
          config,
        });

        if (response?.text) {
          return { text: response.text, modelUsed: modelName };
        }
        throw new Error(`Empty response text from ${modelName}`);
      } catch (err: any) {
        lastError = err;
        console.warn(`[Gemini Fallback] Model ${modelName} failed (${err?.status || err?.message || err}); trying next backup model.`);
      }
    }

    throw lastError || new Error('All Gemini fallback models failed.');
  }

  // Executive AI Career Assistant endpoint
  app.post('/api/gemini/career', async (req, res) => {
    try {
      const { prompt, systemInstruction } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.json({
          fallback: true,
          note: 'Mode: Deterministic offline rules (Configure GEMINI_API_KEY in Secrets for live AI)',
          text: `EXECUTIVE CAREER READINESS RECOMMENDATIONS

1. Immediate Priority Targets:
- Focus skill development on top-tier requirements identified in your target role gap analysis.
- Ensure foundational competencies (data structures, system design, modern version control workflows) are backed by verifiable public repositories.

2. Portfolio Enhancement:
- Deploy at least one end-to-end production application demonstrating database persistence, secure authentication, and deployment automation.
- Maintain documentation covering system architecture, API schemas, and deployment instructions.

3. Tactical Milestones:
- Milestone 1: Close top 2 critical skill gaps over the next 14 days.
- Milestone 2: Conduct 3 simulated technical mock interviews in the target discipline.
- Milestone 3: Submit tailored applications with verified keyword matching.`,
        });
      }

      const { text, modelUsed } = await generateWithModelFallback({
        contents: prompt,
        systemInstruction:
          systemInstruction ||
          'You are the Senior Executive Career Advisory Engine for EmployIQ. Provide authoritative, objective, structured, and constructive advice. Strictly avoid emojis or casual filler. Structure answers with clean plain-text headings and high-density, actionable recommendations.',
      });

      res.json({
        fallback: false,
        note: `Model: ${modelUsed} (Online Server-side)`,
        text: cleanMarkdownText(text || 'No response generated.'),
      });
    } catch (error: any) {
      console.warn('Gemini API call failed, using deterministic fallback:', error?.message);
      res.json({
        fallback: true,
        note: `Notice: Gemini fallback mode (${error?.message || 'Network timeout'})`,
        text: cleanMarkdownText(`EXECUTIVE CAREER READINESS RECOMMENDATIONS

1. Core Architecture Priorities:
• Reinforce foundational competencies in system architecture, data models, and API integrity.
• Focus on closing verified gaps in containerization and production test suites.

2. Targeted Execution:
• Complete a reference portfolio microservice with documented throughput benchmarks.
• Align resume bullet points with quantifiable business impact metrics.`),
      });
    }
  });

  function extractOutreachJdKeywords(jobDescription: string, profileSkills: string[] = []): string[] {
    const jd = (jobDescription || '').trim();
    if (!jd) return profileSkills.slice(0, 5);

    const curatedTerms = [
      'React', 'TypeScript', 'JavaScript', 'Python', 'Java', 'Node.js', 'Express', 'Next.js',
      'FastAPI', 'Django', 'Spring Boot', 'REST APIs', 'REST API', 'GraphQL', 'SQL', 'PostgreSQL',
      'MySQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Git',
      'CI/CD', 'Microservices', 'Distributed Systems', 'Automated Testing', 'Unit Testing',
      'Agile', 'Scrum', 'System Design', 'Data Structures', 'Machine Learning', 'Tailwind CSS'
    ];

    const matched: string[] = [];
    const seen = new Set<string>();
    const jdLower = jd.toLowerCase();

    for (const term of curatedTerms) {
      const escaped = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`(?:^|[^a-z0-9+#.])${escaped}(?:$|[^a-z0-9+#.])`, 'i').test(jdLower)) {
        if (!seen.has(term.toLowerCase())) {
          seen.add(term.toLowerCase());
          matched.push(term);
        }
      }
    }

    const stopWords = new Set([
      'seeking', 'skilled', 'proficient', 'candidate', 'design', 'robust', 'collaborate',
      'optimize', 'application', 'performance', 'experience', 'working', 'ability', 'strong',
      'building', 'using', 'required', 'qualifications', 'responsibilities', 'years', 'with',
      'that', 'this', 'from', 'have', 'your', 'will', 'about', 'their', 'which', 'team', 'role'
    ]);

    const tokens = jd.replace(/[^a-zA-Z0-9+#.\s/-]/g, ' ').split(/\s+/);
    for (const rawTok of tokens) {
      const tok = rawTok.replace(/^[.,/]+|[.,/]+$/g, '');
      const lower = tok.toLowerCase();
      if (tok.length >= 3 && !stopWords.has(lower) && !seen.has(lower) && /[a-zA-Z]/.test(tok)) {
        seen.add(lower);
        matched.push(tok);
      }
      if (matched.length >= 8) break;
    }

    return matched.slice(0, 8);
  }

  function buildOfflineOutreachTemplate(opts: {
    type?: string;
    tone?: string;
    role?: string;
    company?: string;
    jobDescription?: string;
    profile?: any;
  }): string {
    const outType = opts.type || 'Cover Letter';
    const outTone = opts.tone || 'Formal & Executive';
    const role = opts.role || 'Software Engineer';
    const company = opts.company || 'Target Organization';
    const profile = opts.profile || {};

    const candidateName = profile?.name && !String(profile.name).toLowerCase().includes('not present')
      ? profile.name
      : 'Candidate';
    const location = profile?.location && !String(profile.location).toLowerCase().includes('not present')
      ? profile.location
      : 'India';
    const education = profile?.education && !String(profile.education).toLowerCase().includes('not present')
      ? profile.education
      : 'B.Tech in Computer Science';
    const profileSkills: string[] = Array.isArray(profile?.skills) ? profile.skills : [];
    const topSkills = profileSkills.slice(0, 5).join(', ') || 'full-stack software engineering';
    const projects: string[] = Array.isArray(profile?.projects) && profile.projects.length > 0
      ? profile.projects
      : ['scalable production web services', 'high-reliability REST API and database architectures'];
    const primaryProject = projects[0];
    const secondaryProject = projects[1] || `modular automated testing and API optimization workflows`;

    const jdKeywords = extractOutreachJdKeywords(opts.jobDescription || '', profileSkills);
    const jdPhrase = jdKeywords.length > 0 ? jdKeywords.slice(0, 5).join(', ') : topSkills;
    const leadKeyword = jdKeywords[0] || profileSkills[0] || 'software systems';
    const secondKeyword = jdKeywords[1] || profileSkills[1] || 'system scalability';
    const today = new Date().toISOString().slice(0, 10);

    if (outTone === 'Impact & Results-Driven') {
      if (outType === 'Cold Email to Recruiter') {
        return `Subject: ${role} Candidate (${leadKeyword} / ${secondKeyword}) – Ready to Ship at ${company}

Hello ${company} Engineering Talent Team,

High-throughput systems demand clean architecture, zero-regression testing, and rapid execution—the exact engineering standard brought through verified delivery in ${topSkills} aligned directly with ${jdPhrase}.

Core Technical Deliverables:
• Architected and shipped ${primaryProject}, eliminating performance bottlenecks and hardening service reliability end-to-end.
• Engineered production workflows integrating ${jdPhrase} with strict version control, modular APIs, and ${secondaryProject}.
• Grounded in ${education} alongside verifiable implementation velocity across ${topSkills}.

Let us schedule a 15-minute technical intro this week to evaluate how these deliverables accelerate ${company}'s ${role} roadmap.

Best regards,
${candidateName}
${location}`;
      }

      if (outType === 'LinkedIn Message') {
        return `Hi [Hiring Lead / Recruiter],

${company}'s ${role} mandate around ${jdPhrase} aligns directly with my recent engineering deliverables. Across ${primaryProject}, I architected production-grade workflows leveraging ${topSkills} to boost reliability and latency efficiency.

Key highlights:
• Engineered end-to-end ${leadKeyword} and ${secondKeyword} components
• Validated skills (${education}): ${topSkills}

Open to a quick 10-minute chat this week regarding ${company}'s immediate roadmap?

Best,
${candidateName}`;
      }

      if (outType === 'Follow-up Email after Interview') {
        return `Subject: Engineering Follow-up: ${role} Architecture & Next Steps – ${candidateName}

Dear ${company} Interview Panel,

Thank you for the deep-dive technical conversation regarding the ${role} position. Discussing ${company}'s architecture challenges reinforced exactly how my execution across ${jdPhrase} can drive immediate delivery.

Summary of Relevant Impact:
• Engineered ${primaryProject} utilizing ${topSkills} with strong focus on maintainability and reliability.
• Applied disciplined system optimization and ${secondKeyword} best practices directly matching ${company}'s target stack.

I am ready to contribute from day one and look forward to next steps on the hiring timeline.

Best regards,
${candidateName}
${location}`;
      }

      return `${candidateName}
${location}
Date: ${today}

Hiring Lead & Engineering Team
${company}

RE: Impact-Focused Application – ${role}

Engineering Leadership at ${company},

Shipping resilient software requires combining deep fundamentals in ${education} with relentless execution across ${jdPhrase}—capabilities proven directly through building ${primaryProject}.

Key Technical Deliverables & Capabilities:
• Architected & Engineered ${primaryProject}: Delivered modular application components, clean service contracts, and optimized data flows using ${topSkills}.
• Optimized Core Stack Alignment: Applied hands-on proficiency in ${jdPhrase} to ensure fault-tolerant execution, automated verification, and scalable throughput.
• Accelerated Delivery & Reliability: Built ${secondaryProject} with disciplined Git workflows, structured debugging, and measurable quality benchmarks.

Rather than ramping up from scratch, I am equipped to own production tickets, strengthen ${leadKeyword} pipelines, and contribute measurable engineering velocity to ${company} immediately. Let us connect for a technical interview this week to discuss how my execution maps to your ${role} objectives.

Decisively yours,

${candidateName}`;
    }

    if (outTone === 'Conversational & Referral') {
      if (outType === 'Cold Email to Recruiter') {
        return `Subject: Excited about the ${role} role at ${company} – ${candidateName}

Hi ${company} Team,

I've been following what ${company} is building in the engineering space, and when I saw your ${role} opening calling for ${jdPhrase}, I couldn't pass up reaching out directly.

I'm wrapping up my background in ${education} and have spent most of my recent energy building with ${topSkills}. One project I'm especially proud of is ${primaryProject}—it taught me a ton about writing maintainable code, collaborating across fast-moving sprints, and making tools like ${leadKeyword} and ${secondKeyword} work smoothly together.

If you're open to it, I'd love to grab 10–15 minutes for a quick intro chat to hear more about your team's stack and share how I might help. Thanks so much for your time!

Cheers,
${candidateName}
${location}`;
      }

      if (outType === 'LinkedIn Message') {
        return `Hey [Name], hope your week is going great!

I've really admired the engineering work coming out of ${company} lately, and the ${role} role caught my eye right away—especially the focus on ${jdPhrase}. I've been building hands-on with ${topSkills} (most recently on ${primaryProject}), and I'd love to connect for a quick, casual chat about what your team is working on!

Thanks a bunch,
${candidateName}`;
      }

      if (outType === 'Follow-up Email after Interview') {
        return `Subject: Great chatting today! – ${role} at ${company}

Hi Team,

Thanks again for such an engaging conversation today about the ${role} role at ${company}! I genuinely enjoyed trading notes on ${jdPhrase} and hearing how your engineers collaborate day to day.

Chatting through your upcoming roadmap got me even more excited about bringing my experience with ${topSkills} and projects like ${primaryProject} to the team. Please feel free to reach out if there's anything else I can share on my end—I'd love to keep the conversation going!

Warmly,
${candidateName}
${location}`;
      }

      return `${candidateName}
${location}
Date: ${today}

Hiring Team at ${company}

RE: ${role} Opening – Excited to Connect!

Hi there ${company} Team,

I've been keeping a close eye on the engineering work ${company} has been shipping lately, and the ${role} opportunity immediately stood out to me. Seeing how heavily your team leans into ${jdPhrase} genuinely resonated with the exact kind of software I love building.

Through my ${education} journey, I've focused on turning core fundamentals into real, working products using ${topSkills}. Most recently, I built ${primaryProject}, which gave me hands-on momentum working through real-world edge cases, collaborating iteratively, and getting comfortable with tools like ${leadKeyword} and ${secondKeyword}.

Beyond the tech stack, I'm the kind of teammate who enjoys pairing through tricky bugs, learning directly from senior builders, and contributing openly to product momentum. I'd love the chance to hop on a brief introductory chat to hear what your team is tackling next and share more about my work. Thanks so much for reading!

Warmly,

${candidateName}`;
    }

    // Default: "Formal & Executive"
    if (outType === 'Cold Email to Recruiter') {
      return `Subject: Formal Application: ${role} Position – ${candidateName}

Dear Hiring Committee at ${company},

This correspondence serves as a formal inquiry regarding the ${role} position at ${company}. Having completed academic preparation in ${education}, the candidate brings verified proficiency in ${topSkills}, aligned systematically with your organization's specified requirements in ${jdPhrase}.

Throughout prior engineering initiatives, strict adherence to enterprise coding standards, documentation rigor, and modular architecture has remained paramount. Notably, in delivering ${primaryProject}, disciplined testing and database integrity protocols were consistently enforced.

Your time and consideration of these credentials are sincerely appreciated. The candidate welcomes the opportunity to participate in a formal evaluation with the ${company} hiring team.

Sincerely,
${candidateName}
${location}`;
    }

    if (outType === 'LinkedIn Message') {
      return `Dear Hiring Representative,

I am writing to formally express interest in the ${role} opening at ${company}. With academic credentials in ${education} and verified proficiency across ${topSkills}, my background aligns directly with your technical requirements in ${jdPhrase}, as demonstrated in ${primaryProject}. I would welcome the opportunity to connect and share my credentials for your review.

Sincerely,
${candidateName}`;
    }

    if (outType === 'Follow-up Email after Interview') {
      return `Subject: Formal Appreciation & Follow-Up: ${role} Interview – ${candidateName}

Dear Hiring Committee at ${company},

Please accept this note of appreciation for the opportunity to interview for the ${role} position at ${company}. The discussion regarding your enterprise architecture and key competencies in ${jdPhrase} reinforced strong alignment with the candidate's engineering background.

Combining rigorous foundations from ${education} with verified capabilities in ${topSkills} and ${primaryProject}, the candidate remains committed to upholding ${company}'s operational standards and delivery excellence. Please advise if any supplementary documentation is required.

Sincerely,
${candidateName}
${location}`;
    }

    return `${candidateName}
${location}
Date: ${today}

Hiring Committee
${company}

Subject: Formal Application for the Position of ${role}

Dear Hiring Committee,

Please accept this letter and the accompanying credentials as a formal application for the ${role} position at ${company}. Equipped with formal academic training in ${education} and verified technical proficiency across ${topSkills}, this candidacy offers rigorous alignment with your stated enterprise requirements in ${jdPhrase}.

Throughout sustained academic and systems preparation, consistent emphasis has been placed upon architectural soundness, maintainability, and adherence to established engineering processes. In executing ${primaryProject}, strict compliance with modular design principles, systematic verification involving ${leadKeyword} and ${secondKeyword}, and disciplined database integrity was maintained throughout the development lifecycle.

The candidate is committed to contributing technical rigor, process reliability, and principled engineering execution in support of ${company}'s strategic initiatives. Thank you for your time and formal consideration of this application. An interview to further review qualifications and alignment with your team's mandate would be sincerely welcomed.

Sincerely,

${candidateName}`;
  }

  // Cover Letter & Recruiter Outreach Generator endpoint
  app.post('/api/gemini/cover-letter', async (req, res) => {
    try {
      const {
        type,
        outreachFormat,
        tone,
        role,
        targetRole,
        company,
        companyName,
        jobDescription,
        profile
      } = req.body || {};

      const resolvedType = outreachFormat || type || 'Cover Letter';
      const resolvedTone = tone || 'Formal & Executive';
      const resolvedRole = targetRole || role || 'Software Engineer';
      const resolvedCompany = companyName || company || 'Target Organization';
      const profileSkills: string[] = Array.isArray(profile?.skills) ? profile.skills : [];
      const topSkills = profileSkills.slice(0, 8).join(', ') || 'software engineering';
      const sampleProject = profile?.projects?.[0] || 'production systems';
      const candidateName = profile?.name || 'Candidate';
      const education = profile?.education || 'B.Tech in Computer Science';
      const jdKeywords = extractOutreachJdKeywords(jobDescription || '', profileSkills);

      if (!process.env.GEMINI_API_KEY) {
        return res.json({
          success: true,
          fallback: true,
          source: 'template',
          note: 'Mode: Deterministic offline template (Configure GEMINI_API_KEY for live AI generation)',
          text: buildOfflineOutreachTemplate({
            type: resolvedType,
            tone: resolvedTone,
            role: resolvedRole,
            company: resolvedCompany,
            jobDescription,
            profile,
          }),
        });
      }

      let personaInstructions = '';
      if (resolvedTone === 'Impact & Results-Driven') {
        personaInstructions = `SELECTED TONE PERSONA: "Impact & Results-Driven"
- Start immediately with a bold, high-agency opening hook. STRICTLY FORBID generic openings such as "Please accept this letter", "I am writing to apply", or "I hope this finds you well".
- Use active engineering power verbs (e.g., Architected, Engineered, Optimized, Delivered, Automated).
- Include a clean bulleted list (using "• " prefix) of 2 to 3 concrete technical deliverables, architecture highlights, or quantifiable outcomes grounded ONLY in the candidate's provided projects and skills.
- End with a decisive, confident call-to-action.`;
      } else if (resolvedTone === 'Conversational & Referral') {
        personaInstructions = `SELECTED TONE PERSONA: "Conversational & Referral"
- Write in a warm, natural, authentic human voice using natural contractions (e.g., I'm, I've, it's, I'd).
- Express genuine enthusiasm for ${resolvedCompany}'s engineering stack, technical direction, and product mission.
- Strictly avoid stiff corporate clichés ("Please accept this letter", "esteemed organization", "formal submission").
- Close with an approachable, friendly invitation for a brief 10–15 minute introductory chat.`;
      } else {
        personaInstructions = `SELECTED TONE PERSONA: "Formal & Executive"
- Use traditional formal business headers (for Cover Letters) and formal salutations ("Dear Hiring Committee,").
- Maintain formal third-person objectivity or dignified executive formality throughout with ZERO contractions (never use I'm, I've, don't, etc.).
- Use structured, polished paragraphs emphasizing academic rigor, architectural reliability, maintainability, and enterprise process adherence.`;
      }

      const prompt = `Generate a tailored ${resolvedType} with the communication tone "${resolvedTone}".
Target Role: ${resolvedRole}
Company: ${resolvedCompany}
Location: ${profile?.location || 'Not specified'}
Current Date: ${new Date().toISOString().slice(0, 10)}

Pasted Job Description / Requirements:
${jobDescription || 'Standard engineering requirements for the target role'}

High-Priority Technical & Domain Keywords from Job Description to Integrate Naturally:
${jdKeywords.length > 0 ? jdKeywords.join(', ') : topSkills}

Candidate Verified Profile:
- Name: ${candidateName}
- Education: ${education}${profile?.field && !String(profile.field).includes('not present') ? ` (${profile.field})` : ''}
- Technical Skills: ${topSkills}
- Key Projects: ${Array.isArray(profile?.projects) && profile.projects.length > 0 ? profile.projects.join('; ') : sampleProject}
- Experience Level: ${profile?.experience || 'Entry / Freshman'}

${personaInstructions}

STRICT CONTENT & FORMATTING RULES:
1. Naturally weave high-priority keywords from the Job Description (${jdKeywords.join(', ') || topSkills}) alongside the candidate's verified profile skills to maximize ATS keyword alignment, WITHOUT fabricating any degrees, employers, metrics, or projects not grounded in the profile.
2. Output PLAIN CLEAN TEXT only. Do NOT use markdown headings (#, ##, ###), bold asterisks (**), or backticks (\`\`\`). Use simple "• " bullets where bullets are appropriate.
3. Never include bracketed placeholders like [Insert Date] or [Company Address] unless it is a LinkedIn greeting ([Recruiter Name]).`;

      const { text, modelUsed } = await generateWithModelFallback({
        contents: prompt,
        models: ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'],
        temperature: 0.7,
        systemInstruction:
          'You are the Senior Recruiter Outreach & Cover Letter Synthesis Engine for EmployIQ. Generate distinct, persona-faithful, ATS-aligned job search communications grounded strictly in candidate profile facts. Zero emojis and zero markdown formatting artifacts.',
      });

      res.json({
        success: true,
        fallback: false,
        source: 'gemini',
        note: `Model: ${modelUsed} (Online Server-side)`,
        text: cleanMarkdownText(text || 'Document synthesis completed.'),
      });
    } catch (error: any) {
      console.warn('Gemini Cover Letter call failed, using template fallback:', error?.message);
      const {
        type,
        outreachFormat,
        tone,
        role,
        targetRole,
        company,
        companyName,
        jobDescription,
        profile
      } = req.body || {};

      res.json({
        success: true,
        fallback: true,
        source: 'template',
        note: `Notice: Fallback template mode (${error?.message || 'Network timeout'})`,
        text: cleanMarkdownText(
          buildOfflineOutreachTemplate({
            type: outreachFormat || type,
            tone: tone || 'Formal & Executive',
            role: targetRole || role,
            company: companyName || company,
            jobDescription,
            profile,
          })
        ),
      });
    }
  });

  // Helper function to dynamically generate and shuffle an offline pool of 18 interview questions
  function generateDeterministicInterviewPool(role: string) {
    const isData = /data|analyst|ml|machine|ai/i.test(role);
    const isDevOps = /devops|cloud|infrastructure|sre/i.test(role);

    const techCore = [
      {
        category: 'Technical Core',
        round: 'Technical Round 1',
        question: isData
          ? 'Explain the difference between row-oriented and columnar database storage (e.g., PostgreSQL vs Parquet/ClickHouse). When is columnar optimal?'
          : isDevOps
          ? 'Explain the fundamental differences between Docker container isolation (namespaces/cgroups) and traditional hypervisor virtualization.'
          : 'Explain how memory management and garbage collection function in runtime environments like V8 or the JVM. What strategies prevent memory leaks?',
        expectedKeyPoints: ['Memory partition / heap allocation', 'Mark-and-sweep GC', 'Dereferencing event listeners', 'Resource deallocation']
      },
      {
        category: 'Technical Core',
        round: 'Technical Round 1',
        question: 'Compare optimistic locking versus pessimistic locking in transactional databases. What are the concurrency and contention trade-offs?',
        expectedKeyPoints: ['Version numbering check at commit', 'SELECT FOR UPDATE row-level locking', 'Deadlock possibilities', 'Read-heavy vs high-contention writes']
      },
      {
        category: 'Technical Core',
        round: 'Technical Round 1',
        question: isData
          ? 'How do database indexes (B-Tree vs GiST vs Hash) work in SQL engines, and how do you evaluate an EXPLAIN ANALYZE query execution plan?'
          : 'Describe React Reconciliation and Fiber tree diffing. What performance implications do stable component keys introduce?',
        expectedKeyPoints: ['Virtual DOM diffing in O(n)', 'Fiber work-loop and reconciliation', 'Key identity preservation', 'Render tree optimization']
      },
      {
        category: 'Technical Core',
        round: 'Technical Round 1',
        question: 'Explain idempotency in RESTful APIs. How would you design an idempotent payment processing endpoint?',
        expectedKeyPoints: ['Idempotency-Key UUID header', 'Redis distributed lock with TTL', 'ACID atomic transaction boundary', 'Replaying cached responses']
      },
      {
        category: 'Technical Core',
        round: 'Technical Round 1',
        question: 'What are the 4 standard ACID properties in relational databases, and how does write-ahead logging (WAL) guarantee durability?',
        expectedKeyPoints: ['Atomicity, Consistency, Isolation, Durability', 'WAL sequential disk write before page flush', 'Crash recovery checkpointing', 'Transaction rollback logs']
      },
      {
        category: 'Technical Core',
        round: 'Technical Round 1',
        question: 'How do you structure microservices communication: REST vs gRPC vs asynchronous event queues (Kafka / RabbitMQ)?',
        expectedKeyPoints: ['Protobuf binary serialization', 'HTTP/2 multiplexing in gRPC', 'Event-driven decoupling in Kafka', 'Backpressure management']
      },
      {
        category: 'Technical Core',
        round: 'Technical Round 1',
        question: 'Explain database transaction isolation levels (Read Committed vs Repeatable Read vs Serializable) and the anomalies they prevent.',
        expectedKeyPoints: ['Dirty reads', 'Non-repeatable reads', 'Phantom reads', 'Snapshot isolation trade-offs']
      }
    ];

    const practicalScenarios = [
      {
        category: 'Practical Coding / System Design',
        round: 'Technical Round 2 (System Scenario)',
        question: 'How do you design a database schema and concurrency control system to prevent race conditions during high-volume concurrent seat reservations?',
        expectedKeyPoints: ['Pessimistic row-level lock (SELECT FOR UPDATE)', 'Redis distributed lock with TTL', 'Temporary seat hold with automatic expiration', 'Atomic commit on payment webhook']
      },
      {
        category: 'Practical Coding / System Design',
        round: 'Technical Round 2 (System Scenario)',
        question: 'Design an end-to-end distributed rate limiter capable of enforcing a tier limit (e.g., 100 requests/minute) across 20 server instances.',
        expectedKeyPoints: ['Sliding window counter algorithm', 'Redis atomic Lua script (EVAL)', 'Local memory token cache', 'HTTP 429 response with Retry-After header']
      },
      {
        category: 'Practical Coding / System Design',
        round: 'Technical Round 2 (System Scenario)',
        question: 'How would you diagnose and resolve a severe production latency spike where p99 latency jumped from 80ms to 4500ms?',
        expectedKeyPoints: ['APM distributed tracing (Jaeger/Datadog)', 'Database connection pool starvation', 'GC pause inspection', 'Circuit breaker trip isolation']
      },
      {
        category: 'Practical Coding / System Design',
        round: 'Technical Round 2 (System Scenario)',
        question: 'Describe how you would architect a resilient background task processing pipeline ensuring at-least-once message delivery without duplicates.',
        expectedKeyPoints: ['Message broker with consumer ACK', 'Idempotency key table validation', 'Dead Letter Queue (DLQ)', 'Exponential backoff with jitter']
      }
    ];

    const behavioralHr = [
      {
        category: 'Behavioral & HR',
        round: 'STAR Behavioral Round',
        question: 'Describe a situation where you had a strong technical disagreement with a team member or lead regarding system architecture. How did you resolve it?',
        expectedKeyPoints: ['Situation: specific architectural disagreement', 'Task: delivery without team friction', 'Action: data-driven benchmarks / prototype spikes', 'Result: consensus reached and successful outcome']
      },
      {
        category: 'Behavioral & HR',
        round: 'STAR Behavioral Round',
        question: 'Tell me about a time when a critical production bug occurred under your watch. How did you handle the immediate incident and post-mortem?',
        expectedKeyPoints: ['Immediate mitigation over blaming', 'Clear status communication to stakeholders', 'Root Cause Analysis (5 Whys)', 'Preventative automated tests added']
      },
      {
        category: 'Behavioral & HR',
        round: 'STAR Behavioral Round',
        question: 'Give an example of a project where requirements changed significantly halfway through development. How did you adapt your approach?',
        expectedKeyPoints: ['Agile backlog re-prioritization', 'Modular decoupling of unaffected components', 'Stakeholder alignment on trade-offs', 'Timely milestone delivery']
      },
      {
        category: 'Behavioral & HR',
        round: 'STAR Behavioral Round',
        question: 'Describe a scenario where you had to quickly learn and adopt a new technology or framework under tight deadline constraints.',
        expectedKeyPoints: ['Structured learning approach', 'Building a rapid proof of concept', 'Knowledge transfer to team', 'Production deployment validation']
      },
      {
        category: 'Behavioral & HR',
        round: 'STAR Behavioral Round',
        question: 'Tell me about a time you mentored a junior colleague or helped unblock a struggling peer on your team.',
        expectedKeyPoints: ['Empathetic active listening', 'Pair programming without taking over', 'Encouraging independent debugging skills', 'Long-term competency growth']
      }
    ];

    const generalHr = [
      {
        category: 'General HR & Cultural Fit',
        round: 'HR & Cultural Alignment',
        question: 'Where do you see your engineering career evolving over the next 2 to 3 years, and what specific technical milestones are you targeting?',
        expectedKeyPoints: ['Deepening systems engineering mastery', 'Taking architectural ownership of core services', 'Mentoring junior developers', 'Contributing to engineering culture']
      },
      {
        category: 'General HR & Cultural Fit',
        round: 'HR & Cultural Alignment',
        question: 'Why are you specifically interested in this role and organization, and how do your technical competencies align with our core mission?',
        expectedKeyPoints: ['Knowledge of company technology domain', 'Alignment of personal values with engineering rigor', 'Proven track record in relevant technologies', 'Desire for impactful technical problem-solving']
      }
    ];

    // Shuffle helper to ensure random question order on every run
    const shuffle = <T>(arr: T[]): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const combined = [
      ...shuffle(techCore),
      ...shuffle(practicalScenarios),
      ...shuffle(behavioralHr),
      ...shuffle(generalHr)
    ];

    return combined.map((q, idx) => ({
      id: idx + 1,
      ...q
    }));
  }

  // Mock Interview Question Generator endpoint (Generates randomized pool of 15-20 role-specific questions)
  const handleMockInterviewGenerate = async (req: express.Request, res: express.Response) => {
    try {
      const targetRole = req.body?.role || 'Full Stack Software Engineer';
      const candidateSkills = Array.isArray(req.body?.candidateSkills)
        ? req.body.candidateSkills.join(', ')
        : (req.body?.candidateSkills || '');

      const systemPrompt = `You are an expert technical interviewer and talent evaluator conducting mock interviews for standard industry roles (e.g., Software Engineer, Full Stack Developer, Data Analyst, Machine Learning Engineer, DevOps Engineer, Cloud Architect).

Based on the candidate's target role, generate a comprehensive pool of EXACTLY 15 to 20 interview questions.

STRICT QUESTION DISTRIBUTION REQUIREMENTS:
- Technical Core (6–8 Questions): Deep-dive technical concepts, language runtime/data structures, system design basics, and problem-solving scenarios relevant to the candidate's target role (e.g., Java OOP, React lifecycle, REST APIs, SQL indexing).
- Practical Coding / System Design Scenarios (3–4 Questions): Real-world debugging, architecture, or algorithm logic questions.
- Behavioral & HR (4–5 Questions): Situation-based questions testing team collaboration, conflict resolution, project challenges, and adaptability (using STAR method context).
- General HR & Cultural Fit (2–3 Questions): Career goals, strengths, weaknesses, and scenario-based workplace questions.

VARIATION RULE:
- Dynamically randomize question choices on every generation request using a low-to-medium temperature (0.7) so the candidate gets fresh, non-repetitive questions on every single run.

RETURN FORMAT:
Strictly return a valid JSON object matching the existing interface:
{
  "totalQuestions": 20,
  "questions": [
    {
      "id": 1,
      "category": "Technical Core",
      "round": "Technical Round 1",
      "question": "Question text here...",
      "expectedKeyPoints": ["Point 1", "Point 2"]
    }
  ]
}`;

      const userPrompt = `Target Role: ${targetRole}
${candidateSkills ? `Candidate Tech Stack & Skills: ${candidateSkills}` : ''}
Generate a rich, randomized pool of 15 to 20 interview questions adhering strictly to the category distribution and JSON schema.`;

      if (!process.env.GEMINI_API_KEY) {
        const fallbackQuestions = generateDeterministicInterviewPool(targetRole);
        return res.json({
          success: true,
          totalQuestions: fallbackQuestions.length,
          questions: fallbackQuestions,
          source: 'offline_pool',
          note: 'Mode: Deterministic offline question pool (Configure GEMINI_API_KEY for live AI generation)'
        });
      }

      const { text: rawText, modelUsed } = await generateWithModelFallback({
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        systemInstruction: systemPrompt,
        temperature: 0.7,
        responseMimeType: 'application/json',
      });

      const cleanJson = (rawText || '{}').replace(/```json\s*|\s*```/g, '').trim();
      let parsed: any = {};
      try {
        parsed = JSON.parse(cleanJson);
      } catch {
        parsed = {};
      }

      const questionsList = Array.isArray(parsed.questions) ? parsed.questions : [];
      if (questionsList.length >= 10) {
        return res.json({
          success: true,
          totalQuestions: questionsList.length,
          questions: questionsList.map((q: any, idx: number) => ({
            id: q.id || idx + 1,
            category: cleanMarkdownText(q.category || 'Technical Core'),
            round: cleanMarkdownText(q.round || 'Technical Round 1'),
            question: cleanQuestionText(q.question || ''),
            expectedKeyPoints: Array.isArray(q.expectedKeyPoints)
              ? q.expectedKeyPoints.map((pt: any) => cleanMarkdownText(String(pt)))
              : []
          })),
          source: 'gemini',
          note: `Model: ${modelUsed} (Online Server-side)`
        });
      }

      // If parsing yielded incomplete questions, merge with deterministic pool
      const fallbackQuestions = generateDeterministicInterviewPool(targetRole);
      return res.json({
        success: true,
        totalQuestions: fallbackQuestions.length,
        questions: fallbackQuestions,
        source: 'fallback_pool'
      });
    } catch (err: any) {
      console.warn('Gemini mock interview generation failed, using fallback:', err?.message);
      const fallbackQuestions = generateDeterministicInterviewPool(req.body?.role || 'Full Stack Software Engineer');
      return res.json({
        success: true,
        totalQuestions: fallbackQuestions.length,
        questions: fallbackQuestions,
        source: 'fallback_pool',
        note: `Notice: Fallback question pool (${err?.message || 'Network timeout'})`
      });
    }
  };

  app.post('/api/gemini/mock-interview', handleMockInterviewGenerate);
  app.post('/api/interview/generate', handleMockInterviewGenerate);
  app.post('/api/mock-interview/generate', handleMockInterviewGenerate);

  const NOT_PRESENT_FALLBACK = "Info not present, please enter manually";
  const DEGREE_STANDARD_REGEX = /(?:^|[\s(|•·\-/])(B\.?\s?Tech|B\.?\s?E|M\.?\s?Tech|M\.?\s?E|B\.?\s?Sc|M\.?\s?Sc|B\.?\s?C\.?\s?A|M\.?\s?C\.?\s?A|B\.?\s?B\.?\s?A|M\.?\s?B\.?\s?A|B\.?\s?Com|M\.?\s?Com|Ph\.?\s?D|B\.S\.|M\.S\.|Bachelor|Master|Diploma|Associate\s+Degree)(?=$|[\s.,;:|•·()[\]\-/])/i;
  const DISALLOWED_DEGREE_NOISE_REGEX = /\b(?:git|python|docker|sql|javascript|typescript|react|linux|aws|java|html|css|bash)\b|c\+\+|tools:|skills:|systems:|platforms:|academic\s*project|project\s*\||raspberry|arduino|embedded|toastmasters|mentoring|leadership|\b(aug|sep|oct|nov|dec|jan|feb|mar|apr|may|jun|jul)\s*20/i;

  function sanitizeDegree(val: unknown): string {
    if (typeof val !== 'string' || !val.trim() || val.toLowerCase().includes('not present') || val.toLowerCase().includes('enter manually')) {
      return NOT_PRESENT_FALLBACK;
    }
    let clean = val
      .replace(/[^\x20-\x7E\n]/g, '')
      .replace(/^(?:Degree|Qualification)\s*[:\-]\s*/i, '')
      .replace(/\s*\(\s*(?:19|20)\d{2}\s*[-–]\s*(?:(?:19|20)\d{2}|present|current|ongoing|now)\s*\)/gi, '')
      .replace(/\s*\|\s*.*$/, '')
      .trim();
    if (DISALLOWED_DEGREE_NOISE_REGEX.test(clean)) {
      return NOT_PRESENT_FALLBACK;
    }
    if (!DEGREE_STANDARD_REGEX.test(clean)) {
      return NOT_PRESENT_FALLBACK;
    }
    return clean;
  }

  function sanitizeName(val: unknown): string {
    if (typeof val !== 'string' || !val.trim() || val.toLowerCase().includes('not present') || val.toLowerCase().includes('enter manually')) {
      return NOT_PRESENT_FALLBACK;
    }
    const clean = val.replace(/[^\x20-\x7E\n]/g, '').replace(/\s+/g, ' ').trim();
    if (/academic|project|raspberry|toastmasters|curriculum|resume|vitae|page|email|phone|http|www\.|@|\d{3,}|\s*\|\s*/i.test(clean)) {
      return NOT_PRESENT_FALLBACK;
    }
    return clean.length >= 2 && clean.length <= 60 ? clean : NOT_PRESENT_FALLBACK;
  }

  function sanitizeMajor(val: unknown): string {
    if (typeof val !== 'string' || !val.trim() || val.toLowerCase().includes('not present') || val.toLowerCase().includes('enter manually')) {
      return NOT_PRESENT_FALLBACK;
    }
    const clean = val.replace(/[^\x20-\x7E\n]/g, '').trim();
    if (/academic|project|raspberry|\b20[12][0-9]\b|\s*\|\s*/i.test(clean)) {
      return NOT_PRESENT_FALLBACK;
    }
    return clean;
  }

  function sanitizeGpa(val: unknown): string {
    if (typeof val !== 'string' || !val.trim() || val.toLowerCase().includes('not present') || val.toLowerCase().includes('enter manually')) {
      return NOT_PRESENT_FALLBACK;
    }
    const clean = val.replace(/[^\x20-\x7E\n]/g, '').trim();
    if (/[0-9]+(?:\.[0-9]+)?(?:\s*\/\s*(?:10(?:\.0)?|4(?:\.0)?|100))?%?/.test(clean) && !/project|raspberry/i.test(clean)) {
      return clean;
    }
    return NOT_PRESENT_FALLBACK;
  }

  function sanitizeGradYear(val: unknown): string {
    if (typeof val !== 'string' || !val.trim() || val.toLowerCase().includes('not present') || val.toLowerCase().includes('enter manually')) {
      return NOT_PRESENT_FALLBACK;
    }
    const clean = val.replace(/[^\x20-\x7E\n]/g, '').trim();
    if (/\b(?:present|presemt|current|currently|pursuing|ongoing|till\s*date|now)\b/i.test(clean)) {
      return new Date().getFullYear().toString();
    }
    const allYears = clean.match(/\b(19\d{2}|20\d{2})\b/g);
    if (allYears && allYears.length > 0) {
      return allYears[allYears.length - 1];
    }
    return NOT_PRESENT_FALLBACK;
  }

  function sanitizeLocation(val: unknown): string {
    if (typeof val !== 'string' || !val.trim() || val.toLowerCase().includes('not present') || val.toLowerCase().includes('enter manually')) {
      return NOT_PRESENT_FALLBACK;
    }
    const clean = val.replace(/[^\x20-\x7E\n]/g, '').trim();
    if (/project|academic|raspberry|\s*\|\s*/i.test(clean)) {
      return NOT_PRESENT_FALLBACK;
    }
    return clean.length >= 2 && clean.length <= 70 ? clean : NOT_PRESENT_FALLBACK;
  }

  // Helper for deterministic resume fallback parsing
  function parseResumeDeterministic(rawText: string) {
    const sanitize = (s: unknown) => (typeof s === 'string' ? s.replace(/[^\x20-\x7E\n]/g, '').trim() : '');
    const clean = sanitize(rawText);
    if (!clean || clean.length < 10) {
      return {
        candidateName: NOT_PRESENT_FALLBACK,
        fullName: NOT_PRESENT_FALLBACK,
        identifiedDegree: NOT_PRESENT_FALLBACK,
        degree: NOT_PRESENT_FALLBACK,
        majorSpecialization: NOT_PRESENT_FALLBACK,
        major: NOT_PRESENT_FALLBACK,
        cumulativeGpa: NOT_PRESENT_FALLBACK,
        gpa: NOT_PRESENT_FALLBACK,
        graduationYear: NOT_PRESENT_FALLBACK,
        locationBase: NOT_PRESENT_FALLBACK,
        location: NOT_PRESENT_FALLBACK,
        extractedSkills: [] as string[],
        skills: [] as string[],
        identifiedProjects: [] as string[],
        projects: [] as string[],
        certifications: [] as string[],
        experienceTier: 'Entry / Freshman' as 'Entry / Freshman' | 'Intermediate' | 'Experienced'
      };
    }

    let fullName = '';
    const nameLabelMatch = clean.match(/(?:Name|Full Name|Candidate Name)\s*[:\-]\s*([^\r\n,;:|]{2,50}?)(?=\s*(?:Education|Skills|Projects|Experience|Email|Phone|Degree|\r?\n|$))/i);
    if (nameLabelMatch && nameLabelMatch[1]) {
      const candidateName = sanitize(nameLabelMatch[1]);
      if (!/resume|curriculum|vitae|page|phone|email|obj|endobj/i.test(candidateName)) {
        fullName = candidateName;
      }
    } else {
      const lines = clean.split(/[\r\n]+/).map((l) => sanitize(l)).filter((l) => l.length > 0);
      for (let i = 0; i < Math.min(lines.length, 8); i++) {
        const rawLine = lines[i].split(/[|•·]|\s+-\s+/)[0].trim();
        // Match Title Case or ALL CAPS names (1 to 4 words, optional single-letter initials like "Lakshmi K S" or "A. R. Rao")
        if (
          /^(?:[A-Z][a-zA-Z.'-]+|[A-Z]{2,})(?:\s+(?:[A-Z][a-zA-Z.'-]*|[A-Z]{1,}\.?)){0,3}$/.test(rawLine) &&
          rawLine.length >= 2 &&
          rawLine.length <= 45 &&
          !/^(?:resume|curriculum|vitae|profile|summary|objective|education|experience|skills|projects|certifications|contact|portfolio|github|linkedin|email|phone|mobile|address|page|engineer|developer|software|student|fresher|analyst|architect|intern)$/i.test(rawLine) &&
          !/resume|curriculum|vitae|http|www\.|@|\d/i.test(rawLine)
        ) {
          fullName = rawLine;
          break;
        }
      }
    }

    let degree = '';
    const degreePatterns = [
      /(?:^|[\s(|•·\-:])((?:Bachelor(?:\s+of\s+[A-Za-z\s.&]+)?|Master(?:\s+of\s+[A-Za-z\s.&]+)?|B\.?\s?Tech\.?|B\.?\s?E\.?|M\.?\s?Tech\.?|M\.?\s?E\.?|B\.?\s?Sc\.?|M\.?\s?Sc\.?|B\.?\s?C\.?\s?A\.?|M\.?\s?C\.?\s?A\.?|B\.?\s?B\.?\s?A\.?|M\.?\s?B\.?\s?A\.?|B\.?\s?Com\.?|M\.?\s?Com\.?|Ph\.?\s?D\.?|B\.S\.|M\.S\.|Diploma|Associate\s+Degree)(?=$|[\s,;:|•·()[\]\-/])(?:(?:\s+(?:in|of)\s+|\s+)[A-Za-z0-9&+\s-]{2,55}?)?)(?=\s*(?:[,;|•·()[\]]|\s-\s|CGPA|GPA|Percentage|20[12][0-9]|Skills|Projects|Experience|Email|Phone|Graduation|Location|\.\s|\r?\n|$))/i,
      /(?:Degree|Qualification)\s*[:\-]\s*([^\r\n,;|]{3,55})/i
    ];
    for (const pat of degreePatterns) {
      const degMatch = clean.match(pat);
      if (degMatch && degMatch[1]) {
        const candidateDeg = sanitizeDegree(degMatch[1]);
        if (candidateDeg !== NOT_PRESENT_FALLBACK) {
          degree = candidateDeg;
          break;
        }
      }
    }

    let major = '';
    const majorMatch =
      clean.match(/(?:in|specialization|major|branch|stream|field\s*of\s*study)\s*[:\-]?\s*(Computer Science(?:\s*(?:&|and)\s*Engineering)?|Information Technology|Information Science(?:\s*(?:&|and)\s*Engineering)?|Software Engineering|Data Science|Artificial Intelligence(?:\s*(?:&|and)\s*Machine Learning)?|Machine Learning|Electrical(?:\s*(?:&|and)\s*Electronics)? Engineering|Electronics(?:\s*(?:&|and)\s*Communication)?(?: Engineering)?|Mechanical Engineering|Civil Engineering|Cybersecurity|Cloud Computing|CSE|ECE|AIML)/i) ||
      clean.match(/\b(Computer Science(?:\s*(?:&|and)\s*Engineering)?|Information Technology|Information Science|Software Engineering|Data Science|Artificial Intelligence|Machine Learning|Electrical Engineering|Electronics(?:\s*(?:&|and)\s*Communication)?|Mechanical Engineering|Civil Engineering)\b/i);
    if (majorMatch && majorMatch[1]) {
      major = sanitize(majorMatch[1]);
    }

    let gpa = '';
    const gpaMatch =
      clean.match(/(?:CGPA|GPA|Percentage|Aggregate|Marks)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?(?:\s*\/\s*(?:10(?:\.0)?|4(?:\.0)?|100))?%?)/i) ||
      clean.match(/\b([0-9]\.[0-9]{1,2})\s*(?:\/|\s*out of\s*)(?:10(?:\.0)?|4(?:\.0)?)\b/i);
    if (gpaMatch && gpaMatch[1]) {
      gpa = sanitize(gpaMatch[1]);
    }

    let graduationYear = '';
    const currentYear = new Date().getFullYear().toString();
    const presentGradMatch =
      clean.match(/(?:Graduation Year|Class of|Batch of|Year of Passing|Passing Year|Expected Graduation)\s*[:\-]?\s*(?:[^\n,;]{0,20}\b(?:present|presemt|current|currently|pursuing|ongoing|till\s*date|now)\b)/i) ||
      clean.match(/(?:b\.?\s?tech|b\.?\s?e\.?|bachelor|master|m\.?\s?tech|b\.?\s?sc|m\.?\s?sc|bca|mca|diploma)[^\n]{0,80}\b(?:20[12][0-9]\s*[-–]\s*(?:present|presemt|current|ongoing|till\s*date|now))\b/i) ||
      clean.match(/\b(?:20[12][0-9]\s*[-–]\s*(?:present|presemt|current|ongoing|till\s*date|now))\b/i);

    if (presentGradMatch) {
      graduationYear = currentYear;
    } else {
      const gradMatch =
        clean.match(/(?:Graduation Year|Class of|Batch of|Year of Passing|Passing Year|Expected)\s*[:\-]?\s*(20[12][0-9])/i) ||
        clean.match(/\b(20[12][0-9])\s*(?:Batch|Graduation|Passout)\b/i) ||
        clean.match(/(?:b\.?\s?tech|b\.?\s?e\.?|bachelor|master|m\.?\s?tech|b\.?\s?sc|m\.?\s?sc|bca|mca)[^\n]{0,100}\b(20[12][0-9])\b/i);
      if (gradMatch && gradMatch[1]) {
        graduationYear = sanitize(gradMatch[1]);
      }
    }

    let location = '';
    const locMatch =
      clean.match(/\b(Bengaluru|Bangalore|Hyderabad|Pune|Mumbai|Delhi|New Delhi|Noida|Gurugram|Gurgaon|Chennai|Kolkata|Ahmedabad|Jaipur|Kochi|Trivandrum|Thiruvananthapuram|Chandigarh|Coimbatore|Indore|Mysuru|Mysore|Visakhapatnam|Bhubaneswar|Nagpur|Lucknow|Surat|Vadodara|Vellore|Manipal|Pilani|San Francisco|San Jose|New York|Seattle|Austin|Boston|Chicago|Los Angeles|London|Toronto|Singapore|Dubai|Berlin)\b/i) ||
      clean.match(/(?:Location|Address|City|Based in)\s*[:\-]\s*([A-Za-z\s,]{3,45})/i) ||
      clean.match(/\b([A-Z][a-zA-Z\s]{2,25},\s*(?:India|USA|UK|Canada|CA|TX|NY|WA|MA|Karnataka|Maharashtra|Tamil Nadu|Telangana|Delhi|Kerala|Gujarat|Rajasthan|West Bengal|Punjab))\b/);
    if (locMatch && locMatch[1]) {
      location = sanitize(locMatch[1]);
    }

    // Projects extraction
    let matchedProjects: string[] = [];
    const projectSectionMatch = clean.match(/(?:^|\n)\s*(?:ACADEMIC\s+|KEY\s+|PERSONAL\s+|TECHNICAL\s+|SELECTED\s+)?PROJECTS\s*(?:[:\-]|(?=\r?\n))[\s\S]*?(?=(?:\n\s*(?:WORK EXPERIENCE|EXPERIENCE|EDUCATION|CERTIFICATIONS|LICENSES|SKILLS|TECHNICAL SKILLS|ACHIEVEMENTS|INTERESTS|DECLARATION)\b|$))/i);
    if (projectSectionMatch) {
      const projText = projectSectionMatch[0];
      const projLines = projText
        .split(/[\r\n]+/)
        .map((l) => sanitize(
          l.replace(/^(?:PROJECTS|ACADEMIC PROJECTS|KEY PROJECTS|PERSONAL PROJECTS|TECHNICAL PROJECTS|SELECTED PROJECTS)\s*[:\-]?\s*/i, '')
           .replace(/^[-•*#\d.)]+\s*/, '')
        ))
        .filter((l) => l.length > 8);
      if (projLines.length > 0) {
        matchedProjects = projLines.slice(0, 6);
      }
    }

    // Certifications extraction
    let matchedCerts: string[] = [];
    const certSectionMatch = clean.match(/(?:^|\n)\s*(?:CERTIFICATIONS|LICENSES|ACCREDITATIONS|CERTIFICATES|COURSES)\s*(?:[:\-]|(?=\r?\n))[\s\S]*?(?=(?:\n\s*(?:PROJECTS|ACADEMIC PROJECTS|KEY PROJECTS|WORK EXPERIENCE|EXPERIENCE|EDUCATION|SKILLS|TECHNICAL SKILLS|ACHIEVEMENTS|INTERESTS|DECLARATION)\b|$))/i);
    if (certSectionMatch) {
      const certText = certSectionMatch[0];
      const certLines = certText
        .split(/[\r\n]+/)
        .map((l) => sanitize(
          l.replace(/^(?:CERTIFICATIONS|LICENSES|ACCREDITATIONS|CERTIFICATES|COURSES)\s*[:\-]?\s*/i, '')
           .replace(/^[-•*#\d.)]+\s*/, '')
        ))
        .filter((l) => l.length > 6);
      if (certLines.length > 0) {
        matchedCerts = certLines.slice(0, 6);
      }
    }

    const KNOWN_SKILLS = [
      'python', 'javascript', 'typescript', 'java', 'c++', 'c#', 'golang', 'rust',
      'php', 'ruby', 'swift', 'kotlin', 'scala', 'sql', 'html', 'css', 'bash', 'shell',
      'react', 'react.js', 'next.js', 'angular', 'vue', 'vue.js', 'svelte', 'tailwind', 'tailwind css', 'bootstrap',
      'redux', 'webpack', 'vite', 'node.js', 'nodejs', 'express', 'express.js', 'django', 'fastapi', 'flask',
      'spring', 'spring boot', 'graphql', 'rest api', 'restful api', 'microservices', 'postgresql', 'postgres',
      'mysql', 'mongodb', 'redis', 'cassandra', 'dynamodb', 'sqlite', 'firebase', 'supabase', 'aws', 'azure', 'gcp',
      'docker', 'kubernetes', 'terraform', 'git', 'github', 'gitlab', 'ci/cd', 'jenkins', 'linux', 'machine learning',
      'deep learning', 'tensorflow', 'pytorch', 'pandas', 'numpy', 'scikit-learn', 'kafka', 'tableau', 'power bi',
      'figma', 'jira', 'postman', 'jest', 'cypress', 'selenium', 'agile', 'scrum'
    ];
    const matchedSkills: string[] = [];
    const lower = clean.toLowerCase();
    for (const s of KNOWN_SKILLS) {
      const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|[^a-zA-Z0-9+#.-])${escaped}(?:$|[^a-zA-Z0-9+#.-])`, 'i');
      if (regex.test(lower)) {
        matchedSkills.push(s);
      }
    }
    if (/\b(?:C\s+programming|C\s+language)\b/i.test(clean) && !matchedSkills.includes('c')) {
      matchedSkills.push('c');
    }
    if (/\b(?:Golang|Go\s+language)\b/i.test(clean) && !matchedSkills.includes('golang')) {
      matchedSkills.push('golang');
    }

    let experienceTier: 'Entry / Freshman' | 'Intermediate' | 'Experienced' = 'Entry / Freshman';
    const expYearsMatch = clean.match(/\b([0-9]+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:work\s*)?experience\b/i);
    if (expYearsMatch && expYearsMatch[1]) {
      const yrs = parseInt(expYearsMatch[1], 10);
      if (yrs >= 2) experienceTier = 'Experienced';
      else if (yrs >= 1) experienceTier = 'Intermediate';
    } else if (/\b(senior|lead|principal|staff engineer|architect)\b/i.test(lower)) {
      experienceTier = 'Experienced';
    } else if (/\b(intern|internship|junior|associate|software developer|full stack developer)\b/i.test(lower)) {
      experienceTier = 'Intermediate';
    }

    const finalName = sanitizeName(fullName);
    const finalDegree = sanitizeDegree(degree);
    const finalMajor = sanitizeMajor(major);
    const finalGpa = sanitizeGpa(gpa);
    const finalGradYear = sanitizeGradYear(graduationYear);
    const finalLocation = sanitizeLocation(location);

    return {
      candidateName: finalName,
      fullName: finalName,
      identifiedDegree: finalDegree,
      degree: finalDegree,
      majorSpecialization: finalMajor,
      major: finalMajor,
      cumulativeGpa: finalGpa,
      gpa: finalGpa,
      graduationYear: finalGradYear,
      locationBase: finalLocation,
      location: finalLocation,
      extractedSkills: matchedSkills,
      skills: matchedSkills,
      identifiedProjects: matchedProjects,
      projects: matchedProjects,
      certifications: matchedCerts,
      experienceTier
    };
  }

  // Node PDF buffer text extraction utility using pdf-parse
  async function pdfParse(buffer: Buffer): Promise<{ text: string }> {
    try {
      const pdfModule: any = await import('pdf-parse');
      if (pdfModule.PDFParse) {
        const parser = new pdfModule.PDFParse({ data: buffer });
        const res = await parser.getText();
        const rawTxt = typeof res?.text === 'string' ? res.text : (typeof res === 'string' ? res : '');
        const txt = rawTxt.replace(/^\s*--\s*\d+\s+of\s+\d+\s*--\s*$/gm, '').trim();
        return { text: txt };
      }
      const pdfFn = typeof pdfModule === 'function' ? pdfModule : (pdfModule.default || pdfModule);
      if (typeof pdfFn === 'function') {
        const data = await pdfFn(buffer);
        return { text: typeof data?.text === 'string' ? data.text : '' };
      }
    } catch (err: any) {
      console.warn('PDF parsing error via pdf-parse:', err?.message || err);
    }
    return { text: '' };
  }

  // Node DOCX buffer text extraction utility using JSZip
  async function docxParse(buffer: Buffer): Promise<string> {
    try {
      const zip = await JSZip.loadAsync(buffer);
      const targetFiles = Object.keys(zip.files)
        .filter((name) => /^word\/(header\d*|document|footer\d*)\.xml$/i.test(name))
        .sort((a, b) => {
          const order = (n: string) => (n.includes('header') ? 0 : n.includes('document') ? 1 : 2);
          return order(a) - order(b);
        });

      const chunks: string[] = [];
      for (const fname of targetFiles) {
        const xml = await zip.files[fname].async('string');
        const text = xml
          .replace(/<w:tab\b[^>]*\/?>/gi, ' ')
          .replace(/<w:br\b[^>]*\/?>/gi, '\n')
          .replace(/<\/w:p>/gi, '\n')
          .replace(/<\/w:tr>/gi, '\n')
          .replace(/<\/w:tc>/gi, ' | ')
          .replace(/<[^>]+>/g, '')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)));
        if (text.trim()) chunks.push(text.trim());
      }
      return chunks.join('\n');
    } catch (err: any) {
      console.warn('DOCX parsing error via JSZip:', err?.message || err);
      return '';
    }
  }

  function normalizeResumeText(text: string): string {
    return text
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '')
      .replace(/[ \t]+/g, ' ')
      .replace(/[\u2022\u2023\u25E6\u2043\u2219\u25AA\u25B8]/g, '- ')
      .replace(/\r\n|\r/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  async function extractRawTextFromRequest(req: express.Request): Promise<{
    cleanText: string;
    buffer: Buffer | null;
    mimeType: string;
    ext: string;
  }> {
    const uploadedFile = (req as any).file || ((req as any).files && (req as any).files[0]);
    let buffer: Buffer | null = uploadedFile?.buffer || null;
    if (!buffer && req.body?.fileBase64 && typeof req.body.fileBase64 === 'string') {
      try {
        buffer = Buffer.from(req.body.fileBase64, 'base64');
      } catch {
        buffer = null;
      }
    }

    const fileName = String(uploadedFile?.originalname || req.body?.fileName || '').toLowerCase();
    const ext = fileName.includes('.') ? fileName.split('.').pop() || '' : '';
    const mimeType = String(uploadedFile?.mimetype || req.body?.mimeType || '').toLowerCase();

    let rawText = '';

    if (buffer && buffer.length > 0) {
      const isPdf = ext === 'pdf' || mimeType.includes('pdf') || buffer.slice(0, 5).toString('ascii') === '%PDF-';
      const isDocx = ext === 'docx' || mimeType.includes('wordprocessingml') || (buffer[0] === 0x50 && buffer[1] === 0x4b);
      const isText = ext === 'txt' || ext === 'md' || ext === 'csv' || ext === 'rtf' || mimeType.startsWith('text/');

      if (isPdf) {
        const parsed = await pdfParse(buffer);
        rawText = parsed.text || '';
      } else if (isDocx) {
        rawText = await docxParse(buffer);
      } else if (isText) {
        rawText = buffer.toString('utf8');
      } else if (!mimeType.startsWith('image/')) {
        // Attempt UTF-8 decode or pdfParse fallback
        const utf8Attempt = buffer.toString('utf8');
        if (/[a-zA-Z]{3,}/.test(utf8Attempt) && !utf8Attempt.startsWith('%PDF')) {
          rawText = utf8Attempt;
        }
      }
    }

    // Always allow client-extracted rawText fallback if server text extraction was empty/short
    const clientRawText = typeof req.body?.rawText === 'string' ? req.body.rawText : '';
    const serverClean = normalizeResumeText(rawText);
    const clientClean = normalizeResumeText(clientRawText);

    const cleanText = serverClean.length >= 30
      ? serverClean
      : (clientClean.length >= 20 ? clientClean : serverClean || clientClean);

    const resolvedMime =
      mimeType ||
      (ext === 'pdf'
        ? 'application/pdf'
        : ext === 'png'
        ? 'image/png'
        : ext === 'jpg' || ext === 'jpeg'
        ? 'image/jpeg'
        : ext === 'webp'
        ? 'image/webp'
        : 'application/octet-stream');

    return { cleanText, buffer, mimeType: resolvedMime, ext };
  }

  // Resume Intelligence & ATS Structured Extraction endpoint
  const handleResumeParse = async (req: express.Request, res: express.Response) => {
    let extractedContext: { cleanText: string; buffer: Buffer | null; mimeType: string; ext: string } = {
      cleanText: '',
      buffer: null,
      mimeType: '',
      ext: ''
    };

    try {
      extractedContext = await extractRawTextFromRequest(req);
      const { cleanText, buffer, mimeType, ext } = extractedContext;

      const isVisualOrPdfBinary = Boolean(
        buffer &&
        buffer.length > 0 &&
        (mimeType === 'application/pdf' || ext === 'pdf' || mimeType.startsWith('image/'))
      );

      // If neither readable text nor a valid PDF/image buffer for multimodal Gemini exists, return 400
      if (cleanText.length < 20 && (!isVisualOrPdfBinary || !process.env.GEMINI_API_KEY)) {
        return res.status(400).json({
          success: false,
          error: 'Could not extract legible text from this document. If this is a scanned PDF, ensure text is selectable or paste details manually.'
        });
      }

      if (!process.env.GEMINI_API_KEY) {
        const aux = parseResumeDeterministic(cleanText);
        let validDegree = aux.identifiedDegree;
        if (!DEGREE_STANDARD_REGEX.test(validDegree) || DISALLOWED_DEGREE_NOISE_REGEX.test(validDegree)) {
          validDegree = NOT_PRESENT_FALLBACK;
        }
        return res.json({
          success: true,
          data: {
            candidateName: aux.candidateName,
            fullName: aux.candidateName,
            identifiedDegree: validDegree,
            degree: validDegree,
            majorSpecialization: aux.majorSpecialization,
            major: aux.majorSpecialization,
            cumulativeGpa: aux.cumulativeGpa,
            gpa: aux.cumulativeGpa,
            graduationYear: aux.graduationYear,
            locationBase: aux.locationBase,
            location: aux.locationBase,
            extractedSkills: aux.extractedSkills || [],
            skills: aux.extractedSkills || [],
            identifiedProjects: aux.identifiedProjects || [],
            projects: aux.identifiedProjects || [],
            certifications: aux.certifications || [],
            experienceTier: aux.experienceTier
          },
          rawText: cleanText
        });
      }

      const extractionInstructions = `
You are a high-precision ATS Resume Extractor. Extract all genuinely present details from the attached resume document or resume text into structured JSON.

STRICT FIELD RULES:
1. "candidateName": Extract the candidate's full name. If not present, return "${NOT_PRESENT_FALLBACK}".
2. "identifiedDegree": MUST contain ONLY formal academic degree names (e.g., "B.Tech", "B.E.", "Bachelor of Technology", "M.Tech", "M.S.", "B.Sc", "BCA", "MCA", "MBA", "Diploma"). NEVER put tools, skills, dates, or project names here. If absent, return "${NOT_PRESENT_FALLBACK}".
3. "majorSpecialization": Extract the major / field of study / branch (e.g., "Computer Science & Engineering", "Data Science"). If absent, return "${NOT_PRESENT_FALLBACK}".
4. "cumulativeGpa": Extract CGPA, GPA, or percentage (e.g., "8.7 / 10", "85%"). If absent, return "${NOT_PRESENT_FALLBACK}".
5. "graduationYear": Extract the 4-digit graduation year. If the resume says "Present", "Current", "Pursuing", or "Ongoing" (e.g., "2022 - Present"), return "${new Date().getFullYear()}". If absent, return "${NOT_PRESENT_FALLBACK}".
6. "locationBase": Extract city/state/country if listed. If absent, return "${NOT_PRESENT_FALLBACK}".
7. "extractedSkills": Array of ALL technical skills, programming languages, frameworks, databases, cloud platforms, and tools found anywhere in the resume (skills section, projects, or experience). Return [] only if none exist.
8. "identifiedProjects": Array of project titles/summaries found in the resume. Return [] if none.
9. "certifications": Array of certifications, courses, or credentials found in the resume. Return [] if none.
10. "experienceTier": One of "Entry / Freshman", "Intermediate", or "Experienced" based on internships/work history.
11. "plainTextSummary": Brief clean plain-text transcription of the resume content (max 3000 chars) if read from an attached PDF/image.
`;

      const parts: any[] = [];
      if (cleanText.length < 150 && isVisualOrPdfBinary && buffer) {
        parts.push({
          inlineData: {
            mimeType: mimeType === 'application/octet-stream' ? 'application/pdf' : mimeType,
            data: buffer.toString('base64')
          }
        });
      }
      parts.push({
        text: cleanText.length >= 20
          ? `${extractionInstructions}\n\nRESUME TEXT:\n${cleanText}`
          : `${extractionInstructions}\n\nExtract the resume details from the attached document.`
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Gemini resume parsing timeout')), 15000)
      );

      const generatePromise = ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [{ role: 'user', parts }],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              candidateName: { type: Type.STRING },
              identifiedDegree: { type: Type.STRING },
              majorSpecialization: { type: Type.STRING },
              cumulativeGpa: { type: Type.STRING },
              graduationYear: { type: Type.STRING },
              locationBase: { type: Type.STRING },
              extractedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              identifiedProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
              certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
              experienceTier: { type: Type.STRING },
              plainTextSummary: { type: Type.STRING }
            }
          }
        },
      });

      const response: any = await Promise.race([generatePromise, timeoutPromise]);
      const responseText = response?.text || '{}';
      const cleanJsonStr = responseText.replace(/```json\s*|\s*```/g, '').trim();
      let parsedJson: any = {};
      try {
        parsedJson = JSON.parse(cleanJsonStr);
      } catch {
        parsedJson = {};
      }

      const cleanVal = (v: any) => (typeof v === 'string' ? v.replace(/[^\x20-\x7E\n]/g, '').trim() : '');
      const effectiveText = cleanText.length >= 30
        ? cleanText
        : normalizeResumeText(cleanVal(parsedJson.plainTextSummary || ''));

      const rawCandidateName = cleanVal(parsedJson.candidateName || parsedJson.fullName);
      const rawIdentifiedDegree = cleanVal(parsedJson.identifiedDegree || parsedJson.degree);
      const rawMajor = cleanVal(parsedJson.majorSpecialization || parsedJson.major);
      const rawGradYear = cleanVal(parsedJson.graduationYear);
      const rawLocation = cleanVal(parsedJson.locationBase || parsedJson.location);
      const rawGpa = cleanVal(parsedJson.cumulativeGpa || parsedJson.gpa);

      const sanitizedCandidateName = sanitizeName(rawCandidateName);
      const sanitizedIdentifiedDegree = sanitizeDegree(rawIdentifiedDegree);
      const sanitizedMajor = sanitizeMajor(rawMajor);
      const sanitizedGradYear = sanitizeGradYear(rawGradYear);
      const sanitizedLocation = sanitizeLocation(rawLocation);
      const sanitizedGpa = sanitizeGpa(rawGpa);

      const rawSkills = Array.isArray(parsedJson.extractedSkills)
        ? parsedJson.extractedSkills
        : (Array.isArray(parsedJson.skills) ? parsedJson.skills : []);
      const extractedSkills = rawSkills
        .map(cleanVal)
        .filter((s: string) => s.length > 0 && s.toLowerCase() !== 'amy' && !s.toLowerCase().includes('not present'));

      const rawProjects = Array.isArray(parsedJson.identifiedProjects)
        ? parsedJson.identifiedProjects
        : (Array.isArray(parsedJson.projects) ? parsedJson.projects : []);
      const identifiedProjects = rawProjects
        .map(cleanVal)
        .filter((p: string) => p.length > 0 && !p.toLowerCase().includes('not present'));

      const rawCerts = Array.isArray(parsedJson.certifications) ? parsedJson.certifications : [];
      const certifications = rawCerts
        .map(cleanVal)
        .filter((c: string) => c.length > 0 && !c.toLowerCase().includes('not present'));

      const aux = parseResumeDeterministic(effectiveText);

      const finalName = sanitizedCandidateName !== NOT_PRESENT_FALLBACK ? sanitizedCandidateName : aux.candidateName;
      let finalDegree = sanitizedIdentifiedDegree !== NOT_PRESENT_FALLBACK ? sanitizedIdentifiedDegree : aux.identifiedDegree;
      const finalMajor = sanitizedMajor !== NOT_PRESENT_FALLBACK ? sanitizedMajor : aux.majorSpecialization;
      const finalGradYear = sanitizedGradYear !== NOT_PRESENT_FALLBACK ? sanitizedGradYear : aux.graduationYear;
      const finalLocation = sanitizedLocation !== NOT_PRESENT_FALLBACK ? sanitizedLocation : aux.locationBase;
      const finalGpa = sanitizedGpa !== NOT_PRESENT_FALLBACK ? sanitizedGpa : aux.cumulativeGpa;

      if (!DEGREE_STANDARD_REGEX.test(finalDegree) || DISALLOWED_DEGREE_NOISE_REGEX.test(finalDegree)) {
        finalDegree = NOT_PRESENT_FALLBACK;
      }

      const seenSkillKeys = new Set<string>();
      const mergedSkills: string[] = [];
      for (const s of [...extractedSkills, ...aux.extractedSkills]) {
        const key = s.toLowerCase().trim();
        if (key && !seenSkillKeys.has(key)) {
          seenSkillKeys.add(key);
          mergedSkills.push(key);
        }
      }
      const rawExpTier = cleanVal(parsedJson.experienceTier);
      const validExpTier = (rawExpTier === 'Experienced' || rawExpTier === 'Intermediate' || rawExpTier === 'Entry / Freshman')
        ? rawExpTier
        : aux.experienceTier;

      return res.json({
        success: true,
        data: {
          candidateName: finalName,
          fullName: finalName,
          identifiedDegree: finalDegree,
          degree: finalDegree,
          majorSpecialization: finalMajor,
          major: finalMajor,
          cumulativeGpa: finalGpa,
          gpa: finalGpa,
          graduationYear: finalGradYear,
          locationBase: finalLocation,
          location: finalLocation,
          extractedSkills: mergedSkills,
          skills: mergedSkills,
          identifiedProjects: identifiedProjects.length > 0 ? identifiedProjects : aux.identifiedProjects,
          projects: identifiedProjects.length > 0 ? identifiedProjects : aux.identifiedProjects,
          certifications: certifications.length > 0 ? certifications : aux.certifications,
          experienceTier: validExpTier
        },
        rawText: effectiveText
      });
    } catch (err: any) {
      console.warn('Gemini resume parsing failed, using deterministic fallback:', err?.message);
      const cleanFallback = extractedContext.cleanText;

      if (cleanFallback.length < 20) {
        return res.status(400).json({
          success: false,
          error: 'Could not extract legible text from this resume file. Please ensure it is a readable PDF, DOCX, or TXT file.'
        });
      }

      const parsed = parseResumeDeterministic(cleanFallback);
      let catchDegree = parsed.identifiedDegree;
      if (!DEGREE_STANDARD_REGEX.test(catchDegree) || DISALLOWED_DEGREE_NOISE_REGEX.test(catchDegree)) {
        catchDegree = NOT_PRESENT_FALLBACK;
      }
      return res.json({
        success: true,
        data: {
          candidateName: parsed.candidateName,
          fullName: parsed.candidateName,
          identifiedDegree: catchDegree,
          degree: catchDegree,
          majorSpecialization: parsed.majorSpecialization,
          major: parsed.majorSpecialization,
          cumulativeGpa: parsed.cumulativeGpa,
          gpa: parsed.cumulativeGpa,
          graduationYear: parsed.graduationYear,
          locationBase: parsed.locationBase,
          location: parsed.locationBase,
          extractedSkills: parsed.extractedSkills || [],
          skills: parsed.extractedSkills || [],
          identifiedProjects: parsed.identifiedProjects || [],
          projects: parsed.identifiedProjects || [],
          certifications: parsed.certifications || [],
          experienceTier: parsed.experienceTier
        },
        rawText: cleanFallback
      });
    }
  };

  app.post('/api/gemini/parse-resume', upload.any(), handleResumeParse);
  app.post('/api/resume/parse', upload.any(), handleResumeParse);

  // ============================================================================
  // AUTHENTICATION ROUTES (SQLite + bcrypt + JWT + HttpOnly Cookie)
  // ============================================================================
  const handleSignup = async (req: express.Request, res: express.Response) => {
    try {
      const rawName = req.body?.full_name ?? req.body?.name;
      const rawEmail = req.body?.email;
      const rawPassword = req.body?.password;

      if (
        typeof rawName !== 'string' ||
        typeof rawEmail !== 'string' ||
        typeof rawPassword !== 'string'
      ) {
        return res.status(400).json({ success: false, error: 'Invalid input types for registration.' });
      }

      const fullName = rawName.trim();
      const email = rawEmail.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!fullName || fullName.length < 2 || fullName.length > 100) {
        return res.status(400).json({ success: false, error: 'Please provide a valid full name.' });
      }
      if (!emailRegex.test(email) || email.length > 254) {
        return res.status(400).json({ success: false, error: 'Please provide a valid email address.' });
      }
      if (rawPassword.length < 8 || rawPassword.length > 256) {
        return res.status(400).json({ success: false, error: 'Password must contain at least 8 characters.' });
      }

      const existingSqlite = sqliteDb.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
      if (existingSqlite) {
        return res.status(409).json({
          success: false,
          error: 'An account with this email already exists. Please log in instead.',
        });
      }

      const passwordHash = await bcrypt.hash(rawPassword, BCRYPT_ROUNDS);
      const userId = `USR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const role = 'candidate';
      const createdAt = new Date();

      sqliteDb
        .prepare(
          'INSERT INTO users (user_id, name, full_name, email, password_hash, salt, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .run(userId, fullName, fullName, email, passwordHash, '', role, createdAt.toISOString());

      const token = signAuthToken({ user_id: userId, email, role });
      setSessionCookie(req, res, token);
      return res.status(201).json({
        success: true,
        storage: 'sqlite',
        token,
        user: {
          id: userId,
          user_id: userId,
          name: fullName,
          full_name: fullName,
          email,
          role,
          joinedAt: createdAt.toISOString().slice(0, 10),
        },
      });
    } catch (err: any) {
      if (
        err?.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
        (typeof err?.message === 'string' && err.message.includes('UNIQUE constraint failed'))
      ) {
        return res.status(409).json({
          success: false,
          error: 'An account with this email already exists. Please log in instead.',
        });
      }
      console.error('Register error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to register account.' });
    }
  };

  app.post('/api/auth/signup', handleSignup);
  app.post('/api/auth/register', handleSignup);

  app.post('/api/auth/login', async (req, res) => {
    try {
      const rawEmail = req.body?.email;
      const rawPassword = req.body?.password;

      if (typeof rawEmail !== 'string' || typeof rawPassword !== 'string') {
        return res.status(400).json({ success: false, error: 'Email and password are required.' });
      }

      const email = rawEmail.trim().toLowerCase();
      if (!email || !rawPassword) {
        return res.status(400).json({ success: false, error: 'Please enter both email and password.' });
      }

      const row: any = sqliteDb.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(email);
      const passwordOk = row ? await verifyUserPassword(rawPassword, row) : false;
      if (!row || !passwordOk) {
        return res.status(401).json({ success: false, error: 'Invalid email or password.' });
      }

      const resolvedUserId = row.user_id || `USR-${row.id}`;
      const resolvedName = row.full_name || row.name || 'Candidate';
      const resolvedRole = row.role || 'candidate';
      const token = signAuthToken({
        user_id: resolvedUserId,
        email: row.email,
        role: resolvedRole,
      });
      setSessionCookie(req, res, token);

      return res.json({
        success: true,
        storage: 'sqlite',
        token,
        user: {
          id: resolvedUserId,
          user_id: resolvedUserId,
          name: resolvedName,
          full_name: resolvedName,
          email: row.email,
          role: resolvedRole,
          joinedAt: row.created_at
            ? String(row.created_at).slice(0, 10)
            : new Date().toISOString().slice(0, 10),
        },
      });
    } catch (err: any) {
      console.error('Login error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Authentication service error.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    try {
      const authUser = (req as any).authUser as { user_id: string; email: string; role: string };
      const row = sqliteDb
        .prepare(
          'SELECT id, user_id, name, full_name, email, role, created_at FROM users WHERE user_id = ? OR LOWER(email) = ? LIMIT 1'
        )
        .get(authUser.user_id, authUser.email.toLowerCase()) as
        | {
            id: number;
            user_id: string | null;
            name: string;
            full_name: string | null;
            email: string;
            role: string | null;
            created_at: string | null;
          }
        | undefined;

      if (!row) {
        clearSessionCookie(req, res);
        return res.status(401).json({ success: false, error: 'Session user not found.' });
      }

      const resolvedUserId = row.user_id || `USR-${row.id}`;
      const resolvedName = row.full_name || row.name || 'Candidate';
      return res.json({
        success: true,
        user: {
          id: resolvedUserId,
          user_id: resolvedUserId,
          name: resolvedName,
          full_name: resolvedName,
          email: row.email,
          role: row.role || 'candidate',
          joinedAt: row.created_at
            ? String(row.created_at).slice(0, 10)
            : new Date().toISOString().slice(0, 10),
        },
      });
    } catch (err: any) {
      console.error('Auth me error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to verify session.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ success: true });
  });

  // ============================================================================
  // USER PROGRESS SYNC ROUTES (SQLite)
  // ============================================================================
  function sanitizeProgressKey(val: unknown): string | null {
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    if (!trimmed || trimmed.length > 128 || /[\x00-\x1F]/.test(trimmed)) {
      return null;
    }
    return trimmed;
  }

  app.get('/api/progress/:userId', async (req, res) => {
    try {
      const userId = sanitizeProgressKey(req.params.userId);
      const queryEmail = typeof req.query?.email === 'string' ? req.query.email.trim().toLowerCase() : '';
      if (!userId) {
        return res.status(400).json({ success: false, error: 'Invalid user ID.' });
      }

      const authClaim = verifyAuthToken(req);
      if (authClaim && userId !== 'guest') {
        const matchesUser =
          authClaim.user_id === userId ||
          authClaim.email === userId.toLowerCase() ||
          authClaim.role === 'admin';
        if (!matchesUser) {
          return res.status(403).json({ success: false, error: 'Access denied for requested user progress.' });
        }
      }

      let row: any = sqliteDb.prepare('SELECT * FROM user_progress WHERE user_id = ?').get(userId);
      if (!row && queryEmail) {
        row = sqliteDb.prepare('SELECT * FROM user_progress WHERE email = ?').get(queryEmail);
      }

      let parsedProgress: any = null;
      if (row?.progress_data) {
        try {
          parsedProgress = JSON.parse(row.progress_data);
        } catch {
          parsedProgress = null;
        }
      }

      return res.json({
        success: true,
        storage: 'sqlite',
        found: Boolean(row),
        user_id: row?.user_id || userId,
        progress: parsedProgress,
        updated_at: row?.updated_at || null,
      });
    } catch (err: any) {
      console.error('Get progress error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to retrieve progress.' });
    }
  });

  app.post('/api/progress/:userId', async (req, res) => {
    try {
      const userId = sanitizeProgressKey(req.params.userId);
      if (!userId) {
        return res.status(400).json({ success: false, error: 'Invalid user ID.' });
      }

      const authClaim = verifyAuthToken(req);
      if (authClaim && userId !== 'guest') {
        const matchesUser =
          authClaim.user_id === userId ||
          authClaim.email === userId.toLowerCase() ||
          authClaim.role === 'admin';
        if (!matchesUser) {
          return res.status(403).json({ success: false, error: 'Access denied for requested user progress.' });
        }
      }

      const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const rawProgress =
        req.body?.progress_data !== undefined ? req.body.progress_data : req.body;

      if (!rawProgress || typeof rawProgress !== 'object' || Array.isArray(rawProgress)) {
        return res.status(400).json({ success: false, error: 'Invalid progress payload.' });
      }

      const now = new Date();

      sqliteDb
        .prepare(
          `INSERT INTO user_progress (user_id, email, progress_data, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             email = excluded.email,
             progress_data = excluded.progress_data,
             updated_at = excluded.updated_at`
        )
        .run(userId, rawEmail, JSON.stringify(rawProgress), now.toISOString());

      return res.json({
        success: true,
        storage: 'sqlite',
        user_id: userId,
        updated_at: now.toISOString(),
      });
    } catch (err: any) {
      console.error('Save progress error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to save progress.' });
    }
  });

  // ============================================================================
  // DYNAMIC ROLE-SPECIFIC LEARNING ROADMAP ROUTES (SQLite + Gemini Interactions)
  // ============================================================================
  function normalizeRoleKey(role: string): string {
    return role
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'sde';
  }

  function cleanRoadmapText(val: unknown, fallback = ''): string {
    if (typeof val !== 'string') return fallback;
    const cleaned = cleanMarkdownText(val);
    return cleaned.length > 0 ? cleaned : fallback;
  }

  function cleanNotPresent(val: unknown): string {
    if (typeof val !== 'string') return '';
    const trimmed = val.trim();
    if (!trimmed || trimmed.toLowerCase().includes('not present')) return '';
    return trimmed;
  }

  function detectTargetRoleFromProfileAndResume(
    profile: any,
    resumeText: string
  ): string {
    const skills = Array.isArray(profile?.skills)
      ? profile.skills.filter((s: any) => typeof s === 'string').join(' ')
      : '';
    const projects = Array.isArray(profile?.projects)
      ? profile.projects.filter((p: any) => typeof p === 'string').join(' ')
      : '';
    const certs = Array.isArray(profile?.certifications)
      ? profile.certifications.filter((c: any) => typeof c === 'string').join(' ')
      : '';
    const field = cleanNotPresent(profile?.field);
    const interests = cleanNotPresent(profile?.interests);

    const combined = `${interests} ${field} ${skills} ${projects} ${certs} ${resumeText || ''}`.toLowerCase();
    if (!combined.trim()) return 'Software Development Engineer (SDE)';

    // Priority keyword scoring across primary engineering/tech career roles
    const roleSignals: Array<{ role: string; keywords: Array<{ term: string; weight: number }> }> = [
      {
        role: 'Cybersecurity Analyst',
        keywords: [
          { term: 'cybersecurity', weight: 6 },
          { term: 'cyber security', weight: 6 },
          { term: 'infosec', weight: 5 },
          { term: 'information security', weight: 5 },
          { term: 'soc analyst', weight: 6 },
          { term: 'siem', weight: 5 },
          { term: 'owasp', weight: 5 },
          { term: 'penetration testing', weight: 5 },
          { term: 'pentest', weight: 5 },
          { term: 'ethical hacking', weight: 5 },
          { term: 'kali linux', weight: 4 },
          { term: 'wireshark', weight: 4 },
          { term: 'burp suite', weight: 4 },
          { term: 'metasploit', weight: 4 },
          { term: 'nessus', weight: 4 },
          { term: 'splunk', weight: 3 },
          { term: 'firewall', weight: 3 },
          { term: 'incident response', weight: 5 },
          { term: 'threat hunting', weight: 5 },
          { term: 'cryptography', weight: 3 },
          { term: 'vulnerability assessment', weight: 5 },
          { term: 'comptia security', weight: 5 },
          { term: 'ceh', weight: 4 },
          { term: 'nmap', weight: 4 },
          { term: 'network security', weight: 5 },
        ],
      },
      {
        role: 'AI/ML Engineer',
        keywords: [
          { term: 'machine learning', weight: 6 },
          { term: 'deep learning', weight: 6 },
          { term: 'artificial intelligence', weight: 5 },
          { term: 'ai/ml', weight: 6 },
          { term: 'ml engineer', weight: 6 },
          { term: 'pytorch', weight: 5 },
          { term: 'tensorflow', weight: 5 },
          { term: 'keras', weight: 4 },
          { term: 'transformers', weight: 5 },
          { term: 'huggingface', weight: 5 },
          { term: 'hugging face', weight: 5 },
          { term: 'langchain', weight: 5 },
          { term: 'llm', weight: 5 },
          { term: 'large language model', weight: 5 },
          { term: 'computer vision', weight: 5 },
          { term: 'opencv', weight: 4 },
          { term: 'nlp', weight: 5 },
          { term: 'natural language processing', weight: 5 },
          { term: 'mlops', weight: 5 },
          { term: 'scikit-learn', weight: 4 },
          { term: 'sklearn', weight: 4 },
          { term: 'rag', weight: 3 },
          { term: 'fine-tuning', weight: 4 },
          { term: 'neural network', weight: 4 },
        ],
      },
      {
        role: 'Data Scientist',
        keywords: [
          { term: 'data science', weight: 6 },
          { term: 'data scientist', weight: 6 },
          { term: 'statistical modeling', weight: 5 },
          { term: 'hypothesis testing', weight: 4 },
          { term: 'a/b testing', weight: 4 },
          { term: 'pandas', weight: 3 },
          { term: 'numpy', weight: 3 },
          { term: 'scipy', weight: 4 },
          { term: 'xgboost', weight: 4 },
          { term: 'feature engineering', weight: 5 },
          { term: 'time series', weight: 4 },
          { term: 'bayesian', weight: 4 },
          { term: 'regression', weight: 3 },
          { term: 'jupyter', weight: 2 },
        ],
      },
      {
        role: 'Data Analyst',
        keywords: [
          { term: 'data analyst', weight: 6 },
          { term: 'data analytics', weight: 6 },
          { term: 'power bi', weight: 5 },
          { term: 'tableau', weight: 5 },
          { term: 'excel', weight: 2 },
          { term: 'looker', weight: 4 },
          { term: 'business intelligence', weight: 5 },
          { term: 'etl', weight: 3 },
          { term: 'data visualization', weight: 4 },
          { term: 'kpi', weight: 2 },
        ],
      },
      {
        role: 'Cloud/DevOps Engineer',
        keywords: [
          { term: 'devops', weight: 6 },
          { term: 'site reliability', weight: 6 },
          { term: 'sre', weight: 5 },
          { term: 'cloud engineer', weight: 6 },
          { term: 'terraform', weight: 5 },
          { term: 'ansible', weight: 5 },
          { term: 'kubernetes', weight: 5 },
          { term: 'k8s', weight: 4 },
          { term: 'jenkins', weight: 4 },
          { term: 'github actions', weight: 3 },
          { term: 'argocd', weight: 5 },
          { term: 'helm', weight: 4 },
          { term: 'prometheus', weight: 4 },
          { term: 'grafana', weight: 4 },
          { term: 'infrastructure as code', weight: 5 },
          { term: 'aws solutions architect', weight: 5 },
          { term: 'ci/cd', weight: 3 },
        ],
      },
      {
        role: 'Java Backend Engineer',
        keywords: [
          { term: 'java backend', weight: 6 },
          { term: 'spring boot', weight: 6 },
          { term: 'springboot', weight: 6 },
          { term: 'spring framework', weight: 5 },
          { term: 'hibernate', weight: 5 },
          { term: 'jpa', weight: 4 },
          { term: 'maven', weight: 3 },
          { term: 'gradle', weight: 3 },
          { term: 'microservices', weight: 2 },
          { term: 'core java', weight: 4 },
          { term: 'junit', weight: 3 },
          { term: 'jakarta ee', weight: 4 },
        ],
      },
      {
        role: 'Mobile App Developer',
        keywords: [
          { term: 'android developer', weight: 6 },
          { term: 'ios developer', weight: 6 },
          { term: 'flutter', weight: 6 },
          { term: 'react native', weight: 6 },
          { term: 'kotlin', weight: 5 },
          { term: 'swift', weight: 5 },
          { term: 'swiftui', weight: 5 },
          { term: 'jetpack compose', weight: 5 },
          { term: 'mobile app', weight: 4 },
          { term: 'dart', weight: 4 },
        ],
      },
      {
        role: 'QA / Automation Engineer',
        keywords: [
          { term: 'qa engineer', weight: 6 },
          { term: 'sdet', weight: 6 },
          { term: 'selenium', weight: 5 },
          { term: 'playwright', weight: 4 },
          { term: 'cypress', weight: 4 },
          { term: 'appium', weight: 5 },
          { term: 'test automation', weight: 5 },
          { term: 'testng', weight: 4 },
          { term: 'manual testing', weight: 4 },
          { term: 'jmeter', weight: 4 },
        ],
      },
      {
        role: 'Frontend Engineer',
        keywords: [
          { term: 'frontend developer', weight: 6 },
          { term: 'frontend engineer', weight: 6 },
          { term: 'ui engineer', weight: 5 },
          { term: 'react', weight: 2 },
          { term: 'next.js', weight: 3 },
          { term: 'vue', weight: 3 },
          { term: 'angular', weight: 3 },
          { term: 'tailwind', weight: 2 },
          { term: 'figma', weight: 2 },
          { term: 'accessibility', weight: 3 },
          { term: 'css', weight: 2 },
        ],
      },
      {
        role: 'Full-Stack Developer',
        keywords: [
          { term: 'full-stack', weight: 6 },
          { term: 'full stack', weight: 6 },
          { term: 'fullstack', weight: 6 },
          { term: 'mern', weight: 6 },
          { term: 'mean stack', weight: 5 },
          { term: 'node.js', weight: 2 },
          { term: 'express', weight: 2 },
          { term: 'mongodb', weight: 2 },
          { term: 'react', weight: 1 },
          { term: 'typescript', weight: 1 },
        ],
      },
      {
        role: 'Backend Engineer',
        keywords: [
          { term: 'backend developer', weight: 6 },
          { term: 'backend engineer', weight: 6 },
          { term: 'fastapi', weight: 4 },
          { term: 'django', weight: 4 },
          { term: 'flask', weight: 3 },
          { term: 'golang', weight: 4 },
          { term: 'graphql', weight: 3 },
          { term: 'rest api', weight: 2 },
          { term: 'postgresql', weight: 2 },
          { term: 'redis', weight: 2 },
        ],
      },
    ];

    let bestRole = 'Software Development Engineer (SDE)';
    let bestScore = 0;

    for (const candidate of roleSignals) {
      let score = 0;
      for (const kw of candidate.keywords) {
        const escaped = kw.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
        if (regex.test(combined)) {
          score += kw.weight;
          // Extra boost if explicitly mentioned in Candidate Profile interests/field
          if (interests && regex.test(interests)) score += 3;
          if (field && regex.test(field)) score += 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestRole = candidate.role;
      }
    }

    // If Candidate Profile specifies an explicit interest role when scores are weak, honor it
    if (bestScore < 4 && interests.length >= 3 && interests.length <= 60) {
      return interests;
    }

    return bestScore >= 4 ? bestRole : 'Software Development Engineer (SDE)';
  }

  const ROADMAP_TRACK_SCHEMA = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      subtitle: { type: 'string' },
      badge: { type: 'string' },
      idealFor: { type: 'string' },
      weeklyCommitment: { type: 'string' },
      targetPackage: { type: 'string' },
      overview: { type: 'string' },
      topicsSummary: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            category: { type: 'string' },
            weeks: { type: 'string' },
            description: { type: 'string' },
            keySkills: { type: 'array', items: { type: 'string' } },
          },
          required: ['category', 'weeks', 'description', 'keySkills'],
        },
      },
      expectedDeliverables: { type: 'array', items: { type: 'string' } },
      outcomes: { type: 'array', items: { type: 'string' } },
      milestones: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            week: { type: 'string' },
            phase: { type: 'string' },
            title: { type: 'string' },
            description: { type: 'string' },
            category: { type: 'string' },
            deliverables: { type: 'array', items: { type: 'string' } },
          },
          required: ['week', 'phase', 'title', 'description', 'category', 'deliverables'],
        },
      },
    },
    required: [
      'title',
      'subtitle',
      'badge',
      'idealFor',
      'weeklyCommitment',
      'targetPackage',
      'overview',
      'topicsSummary',
      'expectedDeliverables',
      'outcomes',
      'milestones',
    ],
  };

  const ROADMAP_BUNDLE_SCHEMA = {
    type: 'object',
    properties: {
      detectedRole: { type: 'string' },
      skillGaps: { type: 'array', items: { type: 'string' } },
      track6: ROADMAP_TRACK_SCHEMA,
      track12: ROADMAP_TRACK_SCHEMA,
      track18: ROADMAP_TRACK_SCHEMA,
    },
    required: ['detectedRole', 'skillGaps', 'track6', 'track12', 'track18'],
  };

  function normalizeGeneratedTrack(
    duration: 6 | 12 | 18,
    rawTrack: any,
    resolvedRole: string
  ) {
    const defaultMeta: Record<6 | 12 | 18, { badge: string; badgeColor: string; difficulty: string; weekly: string }> = {
      6: {
        badge: 'Fast-Track Sprint',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
        difficulty: 'Intensive Sprint',
        weekly: '25 – 30 hrs / week',
      },
      12: {
        badge: 'Most Popular / Recommended',
        badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
        difficulty: 'Balanced Core',
        weekly: '15 – 20 hrs / week',
      },
      18: {
        badge: 'Deep-Dive Mastery',
        badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
        difficulty: 'Deep-Dive Mastery',
        weekly: '10 – 15 hrs / week (Long-Term Mastery)',
      },
    };
    const meta = defaultMeta[duration];
    const topicsSummary = Array.isArray(rawTrack?.topicsSummary)
      ? rawTrack.topicsSummary.slice(0, 6).map((t: any, idx: number) => ({
          category: cleanRoadmapText(t?.category, `Module ${idx + 1}`),
          weeks: cleanRoadmapText(t?.weeks, `Week ${idx + 1}`),
          description: cleanRoadmapText(t?.description, `Core ${resolvedRole} competencies.`),
          keySkills: Array.isArray(t?.keySkills)
            ? t.keySkills.map((s: any) => cleanRoadmapText(s)).filter(Boolean).slice(0, 6)
            : [],
        }))
      : [];

    const rawMilestones = Array.isArray(rawTrack?.milestones) ? rawTrack.milestones : [];
    const milestones = rawMilestones.slice(0, duration).map((m: any, idx: number) => ({
      id: `MILE-${duration}W-${String(idx + 1).padStart(2, '0')}`,
      week: cleanRoadmapText(m?.week, `Week ${idx + 1}`),
      phase: cleanRoadmapText(m?.phase, `Phase ${Math.floor(idx / Math.max(1, Math.ceil(duration / 3))) + 1}`),
      title: cleanRoadmapText(m?.title, `${resolvedRole} Milestone ${idx + 1}`),
      description: cleanRoadmapText(m?.description, `Build practical ${resolvedRole} mastery.`),
      status: 'Not Started' as const,
      category: cleanRoadmapText(m?.category, resolvedRole),
      deliverables: Array.isArray(m?.deliverables)
        ? m.deliverables.map((d: any) => cleanRoadmapText(d)).filter(Boolean).slice(0, 4)
        : [],
    }));

    const track = {
      durationWeeks: duration,
      title: cleanRoadmapText(rawTrack?.title, `${duration}-Week ${resolvedRole} Track`),
      subtitle: cleanRoadmapText(rawTrack?.subtitle, `Tailored ${duration}-week placement roadmap for ${resolvedRole}.`),
      badge: cleanRoadmapText(rawTrack?.badge, meta.badge),
      badgeColor: meta.badgeColor,
      idealFor: cleanRoadmapText(rawTrack?.idealFor, `Candidates preparing for ${resolvedRole} roles.`),
      weeklyCommitment: cleanRoadmapText(rawTrack?.weeklyCommitment, meta.weekly),
      targetPackage: cleanRoadmapText(rawTrack?.targetPackage, `Role-aligned (${resolvedRole})`),
      difficulty: meta.difficulty,
      overview: cleanRoadmapText(rawTrack?.overview, `Structured ${duration}-week roadmap targeting ${resolvedRole}.`),
      topicsSummary,
      expectedDeliverables: Array.isArray(rawTrack?.expectedDeliverables)
        ? rawTrack.expectedDeliverables.map((d: any) => cleanRoadmapText(d)).filter(Boolean).slice(0, 6)
        : [],
      outcomes: Array.isArray(rawTrack?.outcomes)
        ? rawTrack.outcomes.map((o: any) => cleanRoadmapText(o)).filter(Boolean).slice(0, 4)
        : [],
    };

    return { track, milestones };
  }

  function resolveRoadmapUserId(req: express.Request): string {
    const authClaim = verifyAuthToken(req);
    if (authClaim?.user_id) return authClaim.user_id;
    if (authClaim?.email) return authClaim.email.toLowerCase();
    return 'guest';
  }

  app.get('/api/roadmap', (req, res) => {
    try {
      const userId = resolveRoadmapUserId(req);
      const requestedRole =
        typeof req.query?.targetRole === 'string' ? req.query.targetRole.trim() : '';

      let row: any;
      if (requestedRole) {
        row = sqliteDb
          .prepare('SELECT * FROM user_roadmaps WHERE user_id = ? AND role_key = ? LIMIT 1')
          .get(userId, normalizeRoleKey(requestedRole));
      } else {
        row = sqliteDb
          .prepare('SELECT * FROM user_roadmaps WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
          .get(userId);
      }

      if (!row) {
        return res.json({ success: true, found: false });
      }

      return res.json({
        success: true,
        found: true,
        cached: true,
        targetRole: row.target_role,
        detectedRole: row.detected_role,
        skillGaps: JSON.parse(row.skill_gaps_json || '[]'),
        tracks: JSON.parse(row.tracks_json),
        roadmaps: JSON.parse(row.roadmaps_json),
        source: row.source || 'gemini',
        updated_at: row.updated_at,
      });
    } catch (err: any) {
      console.error('Get roadmap error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to retrieve cached roadmap.' });
    }
  });

  app.delete('/api/roadmap', (req, res) => {
    try {
      const userId = resolveRoadmapUserId(req);
      const requestedRole =
        typeof req.query?.targetRole === 'string' ? req.query.targetRole.trim() : '';

      if (requestedRole) {
        sqliteDb
          .prepare('DELETE FROM user_roadmaps WHERE user_id = ? AND role_key = ?')
          .run(userId, normalizeRoleKey(requestedRole));
      } else {
        sqliteDb.prepare('DELETE FROM user_roadmaps WHERE user_id = ?').run(userId);
      }

      return res.json({ success: true, cleared: true });
    } catch (err: any) {
      console.error('Delete roadmap cache error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to clear cached roadmap.' });
    }
  });

  app.post('/api/roadmap/generate', async (req, res) => {
    try {
      const userId = resolveRoadmapUserId(req);
      const profile = req.body?.profile && typeof req.body.profile === 'object' ? req.body.profile : {};
      const resumeText =
        typeof req.body?.resumeText === 'string' ? req.body.resumeText.slice(0, 6000) : '';
      const explicitRole =
        typeof req.body?.targetRole === 'string' ? req.body.targetRole.trim().slice(0, 80) : '';
      const forceRegenerate = Boolean(req.body?.forceRegenerate);
      const clearPrevious = Boolean(req.body?.clearPrevious);
      const providedMissingSkills: string[] = Array.isArray(req.body?.missingSkills)
        ? req.body.missingSkills.filter((s: any) => typeof s === 'string').slice(0, 15)
        : [];
      const existingSkills: string[] = Array.isArray(profile?.skills)
        ? profile.skills.filter((s: any) => typeof s === 'string').slice(0, 30)
        : [];

      const detectedRole = detectTargetRoleFromProfileAndResume(profile, resumeText);
      const targetRole = explicitRole || detectedRole;
      const roleKey = normalizeRoleKey(targetRole);

      if (clearPrevious || forceRegenerate) {
        if (clearPrevious) {
          sqliteDb.prepare('DELETE FROM user_roadmaps WHERE user_id = ?').run(userId);
        } else {
          sqliteDb
            .prepare('DELETE FROM user_roadmaps WHERE user_id = ? AND role_key = ?')
            .run(userId, roleKey);
        }
      }

      if (!forceRegenerate && !clearPrevious) {
        const cached = sqliteDb
          .prepare('SELECT * FROM user_roadmaps WHERE user_id = ? AND role_key = ? LIMIT 1')
          .get(userId, roleKey) as any;

        if (cached) {
          return res.json({
            success: true,
            cached: true,
            targetRole: cached.target_role,
            detectedRole: cached.detected_role,
            skillGaps: JSON.parse(cached.skill_gaps_json || '[]'),
            tracks: JSON.parse(cached.tracks_json),
            roadmaps: JSON.parse(cached.roadmaps_json),
            source: cached.source || 'gemini',
            updated_at: cached.updated_at,
          });
        }
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          success: false,
          error:
            'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets to generate personalized role roadmaps.',
        });
      }

      const candidateSummary = [
        `Target Role: ${targetRole}`,
        explicitRole ? `Auto-Detected Role from Resume/Profile: ${detectedRole}` : '',
        `Education: ${cleanNotPresent(profile?.education) || 'Not specified'}`,
        `Major / Field: ${cleanNotPresent(profile?.field) || 'Not specified'}`,
        `Career Interests: ${cleanNotPresent(profile?.interests) || 'Not specified'}`,
        `Experience Level: ${cleanNotPresent(profile?.experience) || 'Entry / Freshman'}`,
        `Existing Verified Skills: ${existingSkills.length > 0 ? existingSkills.join(', ') : 'None listed yet'}`,
        `Known Skill Gaps: ${providedMissingSkills.length > 0 ? providedMissingSkills.join(', ') : 'Infer key industry gaps for this role'}`,
        Array.isArray(profile?.projects) && profile.projects.length > 0
          ? `Candidate Projects: ${profile.projects.slice(0, 6).join('; ')}`
          : '',
        resumeText.trim().length >= 30
          ? `Resume Excerpt:\n${resumeText.trim().slice(0, 2000)}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      const prompt = `Generate a complete, role-specific placement preparation roadmap bundle for the target role "${targetRole}" with three duration tracks:
1. track6: EXACTLY 6 weekly milestones (Week 1 to Week 6), 3 topicsSummary modules.
2. track12: EXACTLY 12 weekly milestones (Week 1 to Week 12), 4 to 6 topicsSummary modules.
3. track18: EXACTLY 18 weekly milestones (Week 1 to Week 18), 6 topicsSummary modules.

CRITICAL DOMAIN ACCURACY & CONCISENESS:
- Every single track title, subtitle, targetPackage label, overview, topicsSummary module (category, weeks, description, keySkills), expectedDeliverables, outcomes, and milestone (title, description, category, deliverables) MUST be genuinely tailored to "${targetRole}" (NEVER mention generic SDE phases like "Database Engineering", "Web Stack & Caching", or "Over 90 LeetCode problems" unless the target role is actually SDE!).
- For example:
  - AI/ML Engineer: Python, Math/Stats, Scikit-learn, Deep Learning, PyTorch/TensorFlow, Transformers/LLMs, RAG, MLOps, Model Evaluation.
  - Cybersecurity Analyst: Networking, Linux, TCP/IP, OWASP Top 10, SIEM (Splunk/ELK), SOC workflows, Vulnerability Assessment, Pen-Testing (Burp Suite/Nmap), Incident Response.
  - Data Scientist: Python/R, Statistics, SQL Analytics, Feature Engineering, ML Modeling, A/B Testing, MLOps, Executive Storytelling.
  - Java Backend Engineer: Core Java, JVM internals, Spring Boot, JPA/Hibernate, SQL Tuning, Microservices, Kafka, Docker/K8s, System Design.
  - Cloud/DevOps Engineer: Linux, Networking, Docker, Kubernetes, Terraform/IaC, CI/CD, AWS/GCP/Azure, Prometheus/Grafana, SRE.
- Build directly upon the candidate's existing skills while prioritizing closing their missing skills/gaps.
- Format targetPackage cleanly with realistic Indian placement LPA range + role titles (e.g., "8 – 18 LPA (AI/ML Engineers & Data Analysts)" or "6 – 16 LPA (SOC Analysts & Security Engineers)").
- Keep weeklyCommitment realistic: 6W = "25 – 30 hrs / week", 12W = "15 – 20 hrs / week", 18W = "10 – 15 hrs / week".
- Keep each description crisp (1 concise sentence) and 2 concise deliverables per milestone for fast response generation.
- Provide 3 to 5 crisp items in expectedDeliverables and 3 items in outcomes per track, and 4 to 5 keySkills per topicsSummary module.
- Plain clean text only in all fields (no markdown #, **, or emojis).
- Set detectedRole to "${explicitRole ? explicitRole : detectedRole}".

CANDIDATE CONTEXT:
${candidateSummary}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are a Principal Technical Curriculum Architect designing hyper-specific, concise career preparation roadmaps tailored to exact job roles and candidate resume skill gaps. Return valid JSON matching the provided schema with zero markdown artifacts and zero emojis.',
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ROADMAP_BUNDLE_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        return res.status(502).json({
          success: false,
          error: 'Empty roadmap response received from AI model. Please try again.',
        });
      }

      const parsed = JSON.parse(rawJson.replace(/^```json\s*|\s*```$/g, '').trim());
      const finalRole = explicitRole || cleanRoadmapText(parsed?.detectedRole, targetRole);
      const finalRoleKey = normalizeRoleKey(finalRole);
      const skillGaps: string[] = Array.isArray(parsed?.skillGaps)
        ? parsed.skillGaps.map((s: any) => cleanRoadmapText(s)).filter(Boolean).slice(0, 12)
        : providedMissingSkills;

      const t6 = normalizeGeneratedTrack(6, parsed?.track6, finalRole);
      const t12 = normalizeGeneratedTrack(12, parsed?.track12, finalRole);
      const t18 = normalizeGeneratedTrack(18, parsed?.track18, finalRole);

      const tracks = { 6: t6.track, 12: t12.track, 18: t18.track };
      const roadmaps = { 6: t6.milestones, 12: t12.milestones, 18: t18.milestones };
      const nowIso = new Date().toISOString();

      sqliteDb
        .prepare(
          `INSERT INTO user_roadmaps (user_id, role_key, target_role, detected_role, skills_json, skill_gaps_json, tracks_json, roadmaps_json, source, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id, role_key) DO UPDATE SET
             target_role = excluded.target_role,
             detected_role = excluded.detected_role,
             skills_json = excluded.skills_json,
             skill_gaps_json = excluded.skill_gaps_json,
             tracks_json = excluded.tracks_json,
             roadmaps_json = excluded.roadmaps_json,
             source = excluded.source,
             updated_at = excluded.updated_at`
        )
        .run(
          userId,
          finalRoleKey,
          finalRole,
          detectedRole,
          JSON.stringify(existingSkills),
          JSON.stringify(skillGaps),
          JSON.stringify(tracks),
          JSON.stringify(roadmaps),
          'gemini',
          nowIso
        );

      return res.json({
        success: true,
        cached: false,
        targetRole: finalRole,
        detectedRole,
        skillGaps,
        tracks,
        roadmaps,
        source: 'gemini',
        updated_at: nowIso,
      });
    } catch (err: any) {
      const msg = err?.message || 'Failed to generate role-specific roadmap.';
      console.error('Generate roadmap error:', msg);
      return res.status(502).json({
        success: false,
        error: msg.includes('403') || msg.includes('API_KEY_INVALID')
          ? 'Please verify your GEMINI_API_KEY in Settings > Secrets.'
          : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
          ? 'AI quota limit reached. Please wait a moment and try again.'
          : 'Unable to generate roadmap right now. Please try again.',
      });
    }
  });

  // ============================================================================
  // MULTI-DOMAIN JOB POOL, SKILL MATCHING & GEMINI ROLE JOB GENERATION (SQLite)
  // ============================================================================
  const SEEDED_JOBS = [
    // AI/ML & Deep Learning (4)
    {
      id: 'JOB-AIML-01',
      role: 'ML Engineer',
      company: 'Fractal Analytics AI Labs',
      domain: 'AI/ML & Deep Learning',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      minLpa: 9.0,
      maxLpa: 18.0,
      requiredSkills: ['python', 'machine learning', 'scikit-learn', 'pandas', 'sql'],
      preferredSkills: ['pytorch', 'mlops', 'docker', 'aws'],
      description: 'Train, evaluate, and productionize supervised ML pipelines, feature stores, and scalable batch/real-time inference APIs.',
    },
    {
      id: 'JOB-AIML-02',
      role: 'Applied AI Intern',
      company: 'Sarvam AI Research',
      domain: 'AI/ML & Deep Learning',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      minLpa: 5.0,
      maxLpa: 10.0,
      requiredSkills: ['python', 'deep learning', 'pytorch', 'machine learning'],
      preferredSkills: ['transformers', 'langchain', 'huggingface', 'git'],
      description: 'Prototype LLM evaluation harnesses, fine-tune lightweight neural models, and integrate retrieval-augmented workflows.',
    },
    {
      id: 'JOB-AIML-03',
      role: 'NLP Engineer',
      company: 'Krutrim Intelligence',
      domain: 'AI/ML & Deep Learning',
      location: 'Hyderabad, Telangana',
      workMode: 'Hybrid',
      minLpa: 10.0,
      maxLpa: 20.0,
      requiredSkills: ['python', 'nlp', 'transformers', 'pytorch', 'deep learning'],
      preferredSkills: ['huggingface', 'rag', 'fastapi', 'docker'],
      description: 'Design multilingual tokenization, fine-tuning, and semantic search pipelines backed by transformer architectures and vector stores.',
    },
    {
      id: 'JOB-AIML-04',
      role: 'Computer Vision Engineer',
      company: 'Detect Technologies',
      domain: 'AI/ML & Deep Learning',
      location: 'Chennai, Tamil Nadu',
      workMode: 'On-site',
      minLpa: 8.5,
      maxLpa: 16.5,
      requiredSkills: ['python', 'computer vision', 'opencv', 'deep learning', 'pytorch'],
      preferredSkills: ['tensorflow', 'docker', 'onnx', 'linux'],
      description: 'Build object detection, segmentation, and edge-optimized video analytics pipelines for industrial monitoring systems.',
    },
    // Cybersecurity (4)
    {
      id: 'JOB-SEC-01',
      role: 'SOC Analyst',
      company: 'Securonix Cyber Operations',
      domain: 'Cybersecurity',
      location: 'Pune, Maharashtra',
      workMode: 'Hybrid',
      minLpa: 6.0,
      maxLpa: 12.0,
      requiredSkills: ['siem', 'splunk', 'networking', 'linux', 'incident response'],
      preferredSkills: ['wireshark', 'python', 'threat hunting', 'firewall'],
      description: 'Monitor real-time security telemetry, triage SIEM alerts, investigate IOCs, and execute incident containment playbooks.',
    },
    {
      id: 'JOB-SEC-02',
      role: 'Security Engineer',
      company: 'Paytm Cyber Defense',
      domain: 'Cybersecurity',
      location: 'Noida, Delhi NCR',
      workMode: 'Hybrid',
      minLpa: 9.0,
      maxLpa: 18.0,
      requiredSkills: ['owasp', 'cybersecurity', 'networking', 'linux', 'python'],
      preferredSkills: ['aws', 'docker', 'burp suite', 'ci/cd'],
      description: 'Harden web APIs and cloud infrastructure, perform threat modeling, and embed automated SAST/DAST security gates in CI/CD.',
    },
    {
      id: 'JOB-SEC-03',
      role: 'Penetration Tester',
      company: 'Palo Alto Networks Unit',
      domain: 'Cybersecurity',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      minLpa: 8.5,
      maxLpa: 17.0,
      requiredSkills: ['penetration testing', 'burp suite', 'nmap', 'owasp', 'kali linux'],
      preferredSkills: ['metasploit', 'python', 'wireshark', 'vulnerability assessment'],
      description: 'Conduct authorized web, API, and network penetration tests, document CVSS-rated findings, and guide remediation engineering.',
    },
    {
      id: 'JOB-SEC-04',
      role: 'Cloud Security Analyst',
      company: 'Quick Heal Enterprise',
      domain: 'Cybersecurity',
      location: 'Pune, Maharashtra',
      workMode: 'Remote',
      minLpa: 7.0,
      maxLpa: 14.0,
      requiredSkills: ['cybersecurity', 'aws', 'linux', 'iam', 'networking'],
      preferredSkills: ['terraform', 'siem', 'docker', 'vulnerability assessment'],
      description: 'Audit multi-account cloud IAM postures, enforce least-privilege controls, and monitor runtime container threats.',
    },
    // Data Analytics & Data Science (4)
    {
      id: 'JOB-DATA-01',
      role: 'Data Analyst',
      company: 'Mu Sigma Decision Sciences',
      domain: 'Data Analytics & Data Science',
      location: 'Bengaluru, Karnataka',
      workMode: 'On-site',
      minLpa: 5.0,
      maxLpa: 9.5,
      requiredSkills: ['sql', 'python', 'excel', 'data visualization', 'power bi'],
      preferredSkills: ['tableau', 'pandas', 'statistics', 'etl'],
      description: 'Translate raw transactional data into executive KPI dashboards, cohort reports, and actionable growth insights.',
    },
    {
      id: 'JOB-DATA-02',
      role: 'Data Scientist',
      company: 'Swiggy Data Platform',
      domain: 'Data Analytics & Data Science',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      minLpa: 10.5,
      maxLpa: 21.0,
      requiredSkills: ['python', 'sql', 'machine learning', 'statistics', 'pandas'],
      preferredSkills: ['a/b testing', 'xgboost', 'feature engineering', 'scikit-learn'],
      description: 'Develop demand forecasting, pricing elasticity, and experimentation frameworks across high-volume marketplace datasets.',
    },
    {
      id: 'JOB-DATA-03',
      role: 'BI Engineer',
      company: 'Flipkart Supply Chain Analytics',
      domain: 'Data Analytics & Data Science',
      location: 'Hyderabad, Telangana',
      workMode: 'Hybrid',
      minLpa: 7.5,
      maxLpa: 14.0,
      requiredSkills: ['sql', 'power bi', 'tableau', 'etl', 'data modeling'],
      preferredSkills: ['python', 'postgresql', 'aws', 'looker'],
      description: 'Architect governed semantic layers, automated ETL workflows, and self-serve operational dashboards for logistics teams.',
    },
    {
      id: 'JOB-DATA-04',
      role: 'Analytics Engineer',
      company: 'Razorpay Risk Intelligence',
      domain: 'Data Analytics & Data Science',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      minLpa: 8.5,
      maxLpa: 16.0,
      requiredSkills: ['sql', 'python', 'postgresql', 'etl', 'data modeling'],
      preferredSkills: ['git', 'aws', 'pandas', 'ci/cd'],
      description: 'Maintain reliable analytics warehouses, optimize complex window queries, and build clean data contracts for ML and BI.',
    },
    // Backend & Java (4)
    {
      id: 'JOB-JAVA-01',
      role: 'Java Backend Developer',
      company: 'Oracle Financial Services',
      domain: 'Backend & Java',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      minLpa: 8.0,
      maxLpa: 15.5,
      requiredSkills: ['java', 'spring boot', 'sql', 'rest api', 'git'],
      preferredSkills: ['hibernate', 'microservices', 'docker', 'junit'],
      description: 'Build high-reliability banking APIs, transactional persistence layers, and automated integration test suites in Java.',
    },
    {
      id: 'JOB-JAVA-02',
      role: 'Spring Boot Engineer',
      company: 'Walmart Global Tech',
      domain: 'Backend & Java',
      location: 'Chennai, Tamil Nadu',
      workMode: 'Hybrid',
      minLpa: 11.0,
      maxLpa: 22.0,
      requiredSkills: ['java', 'spring boot', 'microservices', 'postgresql', 'kafka'],
      preferredSkills: ['kubernetes', 'redis', 'docker', 'aws'],
      description: 'Design distributed inventory microservices, asynchronous Kafka event consumers, and fault-tolerant REST/gRPC contracts.',
    },
    {
      id: 'JOB-JAVA-03',
      role: 'Backend Systems Developer',
      company: 'Persistent Systems',
      domain: 'Backend & Java',
      location: 'Pune, Maharashtra',
      workMode: 'Remote',
      minLpa: 7.5,
      maxLpa: 14.5,
      requiredSkills: ['python', 'sql', 'postgresql', 'rest api', 'docker'],
      preferredSkills: ['redis', 'fastapi', 'aws', 'data structures'],
      description: 'Build resilient API services, optimize relational query plans, and implement asynchronous caching and background jobs.',
    },
    {
      id: 'JOB-JAVA-04',
      role: 'API Platform Engineer',
      company: 'Postman Engineering',
      domain: 'Backend & Java',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      minLpa: 10.0,
      maxLpa: 19.0,
      requiredSkills: ['node.js', 'rest api', 'sql', 'javascript', 'git'],
      preferredSkills: ['typescript', 'redis', 'docker', 'system design'],
      description: 'Develop high-throughput API gateway middleware, rate-limiting policies, and observable microservice contracts.',
    },
    // Full-Stack & Software Engineering (4)
    {
      id: 'JOB-FSD-01',
      role: 'SDE-1',
      company: 'Atlassian India',
      domain: 'Full-Stack & Software Engineering',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      minLpa: 12.0,
      maxLpa: 24.0,
      requiredSkills: ['data structures', 'algorithms', 'java', 'sql', 'system design'],
      preferredSkills: ['react', 'aws', 'docker', 'git'],
      description: 'Solve core engineering problems across collaboration products with clean object-oriented design and automated testing.',
    },
    {
      id: 'JOB-FSD-02',
      role: 'Full-Stack Engineer',
      company: 'Infosys Core Systems',
      domain: 'Full-Stack & Software Engineering',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      minLpa: 6.5,
      maxLpa: 12.5,
      requiredSkills: ['react', 'node.js', 'javascript', 'sql', 'rest api'],
      preferredSkills: ['typescript', 'docker', 'git', 'aws'],
      description: 'Architect and ship responsive full-stack web applications, RESTful APIs, and scalable relational database schemas.',
    },
    {
      id: 'JOB-FSD-03',
      role: 'Frontend Developer',
      company: 'Zoho Corporation',
      domain: 'Full-Stack & Software Engineering',
      location: 'Chennai, Tamil Nadu',
      workMode: 'On-site',
      minLpa: 6.0,
      maxLpa: 12.0,
      requiredSkills: ['javascript', 'typescript', 'react', 'html', 'css'],
      preferredSkills: ['next.js', 'tailwind css', 'git', 'rest api'],
      description: 'Craft accessible, high-performance UI component systems with clean state management and responsive design discipline.',
    },
    {
      id: 'JOB-FSD-04',
      role: 'Software Engineer (Product)',
      company: 'Freshworks Product Labs',
      domain: 'Full-Stack & Software Engineering',
      location: 'Chennai, Tamil Nadu',
      workMode: 'Hybrid',
      minLpa: 8.5,
      maxLpa: 16.0,
      requiredSkills: ['javascript', 'react', 'sql', 'rest api', 'git'],
      preferredSkills: ['node.js', 'aws', 'redis', 'ci/cd'],
      description: 'Own end-to-end SaaS product features from database migration and backend service APIs to polished frontend experiences.',
    },
    // Cloud & DevOps (4)
    {
      id: 'JOB-CLD-01',
      role: 'Cloud Engineer',
      company: 'Wipro Cloud Infrastructure',
      domain: 'Cloud & DevOps',
      location: 'Hyderabad, Telangana',
      workMode: 'Hybrid',
      minLpa: 7.5,
      maxLpa: 14.5,
      requiredSkills: ['aws', 'linux', 'networking', 'docker', 'terraform'],
      preferredSkills: ['kubernetes', 'python', 'ci/cd', 'iam'],
      description: 'Provision resilient VPC topologies, automate infrastructure-as-code stacks, and optimize multi-region cloud costs.',
    },
    {
      id: 'JOB-CLD-02',
      role: 'DevOps Intern',
      company: 'Zomato Platform Engineering',
      domain: 'Cloud & DevOps',
      location: 'Gurugram, Delhi NCR',
      workMode: 'Hybrid',
      minLpa: 4.5,
      maxLpa: 9.0,
      requiredSkills: ['linux', 'docker', 'git', 'ci/cd', 'aws'],
      preferredSkills: ['github actions', 'kubernetes', 'bash', 'python'],
      description: 'Automate build/test/deploy workflows, containerize backend services, and support observability dashboard alerting.',
    },
    {
      id: 'JOB-CLD-03',
      role: 'Site Reliability Engineer (SRE)',
      company: 'PhonePe Infrastructure',
      domain: 'Cloud & DevOps',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      minLpa: 11.0,
      maxLpa: 22.0,
      requiredSkills: ['linux', 'kubernetes', 'docker', 'prometheus', 'grafana'],
      preferredSkills: ['terraform', 'python', 'aws', 'incident response'],
      description: 'Maintain high-availability production clusters, automate failover runbooks, and drive SLO/SLI telemetry observability.',
    },
    {
      id: 'JOB-CLD-04',
      role: 'Platform / Kubernetes Engineer',
      company: 'Nutanix Hybrid Cloud',
      domain: 'Cloud & DevOps',
      location: 'Pune, Maharashtra',
      workMode: 'Hybrid',
      minLpa: 10.0,
      maxLpa: 19.5,
      requiredSkills: ['kubernetes', 'docker', 'terraform', 'linux', 'ci/cd'],
      preferredSkills: ['helm', 'argocd', 'aws', 'prometheus'],
      description: 'Build self-service GitOps deployment platforms, hardened container base images, and Helm chart automation suites.',
    },
  ];

  // Seed jobs table idempotently on startup
  try {
    const insertJobStmt = sqliteDb.prepare(
      `INSERT OR IGNORE INTO jobs
       (id, role, company, domain, location, work_mode, min_lpa, max_lpa, required_skills_json, preferred_skills_json, description, source, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const seedTimestamp = new Date().toISOString();
    for (const j of SEEDED_JOBS) {
      insertJobStmt.run(
        j.id,
        j.role,
        j.company,
        j.domain,
        j.location,
        j.workMode,
        j.minLpa,
        j.maxLpa,
        JSON.stringify(j.requiredSkills),
        JSON.stringify(j.preferredSkills),
        j.description,
        'seed',
        seedTimestamp
      );
    }
    const jobCount = sqliteDb.prepare('SELECT COUNT(*) as c FROM jobs').get() as { c: number };
    console.log(`Jobs catalog ready (${jobCount.c} roles in SQLite)`);
  } catch (jobSeedErr: any) {
    console.warn('Jobs table seed notice:', jobSeedErr?.message || jobSeedErr);
  }

  const SKILL_ALIAS_MAP: Record<string, string> = {
    js: 'javascript',
    ecmascript: 'javascript',
    es6: 'javascript',
    ts: 'typescript',
    py: 'python',
    python3: 'python',
    ml: 'machine learning',
    dl: 'deep learning',
    ai: 'artificial intelligence',
    genai: 'generative ai',
    llms: 'llm',
    'large language models': 'llm',
    'large language model': 'llm',
    'natural language processing': 'nlp',
    cv: 'computer vision',
    sklearn: 'scikit-learn',
    'scikit learn': 'scikit-learn',
    tf: 'tensorflow',
    hf: 'huggingface',
    'hugging face': 'huggingface',
    reactjs: 'react',
    'react.js': 'react',
    nextjs: 'next.js',
    node: 'node.js',
    nodejs: 'node.js',
    expressjs: 'express',
    'express.js': 'express',
    postgres: 'postgresql',
    psql: 'postgresql',
    mongo: 'mongodb',
    k8s: 'kubernetes',
    cicd: 'ci/cd',
    'ci cd': 'ci/cd',
    rest: 'rest api',
    restful: 'rest api',
    'rest apis': 'rest api',
    'restful apis': 'rest api',
    'restful api': 'rest api',
    dsa: 'data structures',
    'data structures and algorithms': 'data structures',
    'data structures & algorithms': 'data structures',
    algo: 'algorithms',
    oops: 'object-oriented programming',
    oop: 'object-oriented programming',
    'spring': 'spring boot',
    springboot: 'spring boot',
    hibernate: 'hibernate',
    powerbi: 'power bi',
    'ms excel': 'excel',
    'data viz': 'data visualization',
    pentest: 'penetration testing',
    pentesting: 'penetration testing',
    'pen-testing': 'penetration testing',
    'ethical hacking': 'penetration testing',
    'cyber security': 'cybersecurity',
    infosec: 'cybersecurity',
    'information security': 'cybersecurity',
    'owasp top 10': 'owasp',
    burpsuite: 'burp suite',
    kali: 'kali linux',
    'vuln assessment': 'vulnerability assessment',
    gcp: 'google cloud',
    tailwind: 'tailwind css',
    tailwindcss: 'tailwind css',
    html5: 'html',
    css3: 'css',
    'amazon web services': 'aws',
    'shell scripting': 'bash',
    'shell': 'bash',
    'ab testing': 'a/b testing',
    'soc': 'incident response',
  };

  const KNOWN_SKILL_VOCAB = Array.from(
    new Set([
      ...SEEDED_JOBS.flatMap((j) => [...j.requiredSkills, ...j.preferredSkills]),
      'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'golang', 'rust', 'r',
      'react', 'next.js', 'vue', 'angular', 'node.js', 'express', 'fastapi', 'django', 'flask',
      'spring boot', 'hibernate', 'jpa', 'maven', 'gradle', 'junit',
      'sql', 'postgresql', 'mysql', 'sqlite', 'mongodb', 'redis', 'kafka', 'graphql', 'rest api',
      'html', 'css', 'tailwind css', 'git', 'github actions', 'jenkins', 'ci/cd',
      'docker', 'kubernetes', 'helm', 'argocd', 'terraform', 'ansible', 'aws', 'azure', 'google cloud',
      'linux', 'bash', 'networking', 'prometheus', 'grafana', 'iam',
      'machine learning', 'deep learning', 'artificial intelligence', 'scikit-learn', 'pytorch', 'tensorflow',
      'keras', 'transformers', 'huggingface', 'langchain', 'llm', 'rag', 'nlp', 'computer vision', 'opencv', 'mlops', 'onnx', 'xgboost',
      'pandas', 'numpy', 'scipy', 'statistics', 'excel', 'power bi', 'tableau', 'looker', 'etl', 'data visualization', 'data modeling', 'a/b testing', 'feature engineering',
      'cybersecurity', 'siem', 'splunk', 'owasp', 'penetration testing', 'burp suite', 'nmap', 'wireshark',
      'kali linux', 'metasploit', 'incident response', 'threat hunting', 'firewall', 'vulnerability assessment',
      'data structures', 'algorithms', 'system design', 'microservices', 'object-oriented programming', 'problem solving',
    ])
  );

  function normalizeSkillToken(raw: string): string {
    const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ').replace(/^[.,;:]+|[.,;:]+$/g, '');
    if (!cleaned) return '';
    return SKILL_ALIAS_MAP[cleaned] || cleaned;
  }

  function extractAllNormalizedCandidateSkills(profile: any, resumeText: string): string[] {
    const result = new Set<string>();
    const addRaw = (val: string) => {
      const norm = normalizeSkillToken(val);
      if (norm && !norm.includes('not present')) result.add(norm);
    };

    if (Array.isArray(profile?.skills)) {
      for (const s of profile.skills) {
        if (typeof s === 'string') addRaw(s);
      }
    }
    if (typeof profile?.skillsText === 'string') {
      for (const tok of profile.skillsText.split(/[,;\n|/]+/)) {
        addRaw(tok);
      }
    }

    const fullText = [
      Array.isArray(profile?.skills) ? profile.skills.join(' ') : '',
      typeof profile?.skillsText === 'string' ? profile.skillsText : '',
      Array.isArray(profile?.projects) ? profile.projects.join(' ') : '',
      Array.isArray(profile?.certifications) ? profile.certifications.join(' ') : '',
      typeof profile?.field === 'string' ? profile.field : '',
      typeof profile?.interests === 'string' ? profile.interests : '',
      resumeText || '',
    ].join(' ').toLowerCase();

    // Check aliases in full text
    for (const [alias, canonical] of Object.entries(SKILL_ALIAS_MAP)) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`(?:^|[^a-z0-9+#.])${escaped}(?:$|[^a-z0-9+#.])`, 'i').test(fullText)) {
        result.add(canonical);
      }
    }

    // Check canonical vocabulary in full text
    for (const skill of KNOWN_SKILL_VOCAB) {
      const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`(?:^|[^a-z0-9+#.])${escaped}(?:$|[^a-z0-9+#.])`, 'i').test(fullText)) {
        result.add(skill);
      }
    }

    return Array.from(result);
  }

  function tokenizeForTfIdf(text: string): string[] {
    const stop = new Set([
      'and', 'the', 'for', 'with', 'from', 'that', 'this', 'into', 'your', 'our', 'will',
      'are', 'have', 'using', 'build', 'design', 'across', 'including', 'high', 'end',
    ]);
    return text
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s/-]/g, ' ')
      .split(/\s+/)
      .map((t) => normalizeSkillToken(t))
      .filter((t) => t.length >= 2 && !stop.has(t));
  }

  function computeTfIdfCosineScores(candidateText: string, jobDocs: string[]): number[] {
    const docs = [candidateText, ...jobDocs].map((d) => tokenizeForTfIdf(d));
    const df = new Map<string, number>();
    for (const tokens of docs) {
      const unique = new Set(tokens);
      for (const tok of unique) {
        df.set(tok, (df.get(tok) || 0) + 1);
      }
    }
    const totalDocs = docs.length;
    const toVector = (tokens: string[]): Map<string, number> => {
      const tf = new Map<string, number>();
      for (const tok of tokens) tf.set(tok, (tf.get(tok) || 0) + 1);
      const vec = new Map<string, number>();
      const len = Math.max(1, tokens.length);
      for (const [tok, count] of tf.entries()) {
        const idf = Math.log((totalDocs + 1) / ((df.get(tok) || 0) + 1)) + 1;
        vec.set(tok, (count / len) * idf);
      }
      return vec;
    };

    const candVec = toVector(docs[0]);
    let candNormSq = 0;
    for (const v of candVec.values()) candNormSq += v * v;
    const candNorm = Math.sqrt(candNormSq);

    return docs.slice(1).map((jobTokens) => {
      if (candNorm === 0 || jobTokens.length === 0) return 0;
      const jobVec = toVector(jobTokens);
      let dot = 0;
      let jobNormSq = 0;
      for (const [tok, jv] of jobVec.entries()) {
        jobNormSq += jv * jv;
        const cv = candVec.get(tok);
        if (cv) dot += cv * jv;
      }
      const jobNorm = Math.sqrt(jobNormSq);
      if (jobNorm === 0) return 0;
      const cosine = dot / (candNorm * jobNorm);
      // Scale cosine similarity into an intuitive 0..100 match band
      return Math.min(100, Math.round(Math.pow(cosine, 0.72) * 100));
    });
  }

  function mapJobRow(row: any) {
    let requiredSkills: string[] = [];
    let preferredSkills: string[] = [];
    try {
      requiredSkills = JSON.parse(row.required_skills_json || '[]');
    } catch {}
    try {
      preferredSkills = JSON.parse(row.preferred_skills_json || '[]');
    } catch {}
    return {
      id: row.id,
      role: row.role,
      company: row.company,
      domain: row.domain,
      location: row.location,
      workMode: row.work_mode,
      minLpa: Number(row.min_lpa),
      maxLpa: Number(row.max_lpa),
      requiredSkills,
      preferredSkills,
      description: row.description,
      source: row.source || 'seed',
    };
  }

  function scoreJobsAgainstCandidate(opts: {
    jobs: ReturnType<typeof mapJobRow>[];
    profile: any;
    resumeText: string;
    targetRole: string;
    method: 'hybrid' | 'weighted' | 'semantic';
  }) {
    const normalizedCandSkills = extractAllNormalizedCandidateSkills(opts.profile, opts.resumeText);
    const candSkillSet = new Set(normalizedCandSkills);

    const detectedRole = opts.targetRole || detectTargetRoleFromProfileAndResume(opts.profile, opts.resumeText);
    const roleLower = detectedRole.toLowerCase();
    const interestsLower = cleanNotPresent(opts.profile?.interests).toLowerCase();
    const fieldLower = cleanNotPresent(opts.profile?.field).toLowerCase();

    const candidateDoc = [
      normalizedCandSkills.join(' '),
      detectedRole,
      interestsLower,
      fieldLower,
      Array.isArray(opts.profile?.projects) ? opts.profile.projects.join(' ') : '',
      Array.isArray(opts.profile?.certifications) ? opts.profile.certifications.join(' ') : '',
      (opts.resumeText || '').slice(0, 2000),
    ].join(' ');

    const jobDocs = opts.jobs.map((j) =>
      [
        j.role,
        j.domain,
        j.description,
        j.requiredSkills.map((s) => normalizeSkillToken(s)).join(' '),
        j.preferredSkills.map((s) => normalizeSkillToken(s)).join(' '),
      ].join(' ')
    );

    const semanticScores = computeTfIdfCosineScores(candidateDoc, jobDocs);

    const scored = opts.jobs.map((job, idx) => {
      const reqNorms = job.requiredSkills.map((s) => ({ raw: s, norm: normalizeSkillToken(s) }));
      const prefNorms = job.preferredSkills.map((s) => ({ raw: s, norm: normalizeSkillToken(s) }));

      const matchedReq = reqNorms.filter((item) => candSkillSet.has(item.norm)).map((item) => item.raw);
      const missingReq = reqNorms.filter((item) => !candSkillSet.has(item.norm)).map((item) => item.raw);
      const matchedPref = prefNorms.filter((item) => candSkillSet.has(item.norm)).map((item) => item.raw);

      if (normalizedCandSkills.length === 0) {
        return {
          ...job,
          matchedReq: [],
          missingReq: job.requiredSkills,
          matchedPref: [],
          weightedScore: 0,
          semanticScore: 0,
          hybridScore: 0,
          matchScore: 0,
        };
      }

      const roleDomainMatch =
        job.role.toLowerCase().includes(roleLower) ||
        job.domain.toLowerCase().includes(roleLower) ||
        (roleLower.includes('ai') && job.domain.includes('AI/ML')) ||
        (roleLower.includes('ml') && job.domain.includes('AI/ML')) ||
        (roleLower.includes('cyber') && job.domain.includes('Cybersecurity')) ||
        (roleLower.includes('security') && job.domain.includes('Cybersecurity')) ||
        (roleLower.includes('data') && job.domain.includes('Data Analytics')) ||
        (roleLower.includes('java') && job.domain.includes('Backend & Java')) ||
        (roleLower.includes('devops') && job.domain.includes('Cloud & DevOps')) ||
        (roleLower.includes('cloud') && job.domain.includes('Cloud & DevOps')) ||
        (roleLower.includes('full-stack') && job.domain.includes('Full-Stack')) ||
        (interestsLower && job.domain.toLowerCase().includes(interestsLower)) ||
        (fieldLower && job.domain.toLowerCase().includes(fieldLower));

      const weightedScore = Math.min(
        100,
        Math.round(
          (matchedReq.length / Math.max(1, job.requiredSkills.length)) * 60 +
          (matchedPref.length / Math.max(1, job.preferredSkills.length)) * 20 +
          (roleDomainMatch ? 10 : 3) +
          (opts.profile?.experience === 'Experienced' ? 10 : opts.profile?.experience === 'Intermediate' ? 7 : 4)
        )
      );

      const semanticScore = semanticScores[idx] ?? 0;
      const hybridScore = Math.round(weightedScore * 0.65 + semanticScore * 0.35);

      return {
        ...job,
        matchedReq,
        missingReq,
        matchedPref,
        weightedScore,
        semanticScore,
        hybridScore,
        matchScore:
          opts.method === 'hybrid'
            ? hybridScore
            : opts.method === 'weighted'
            ? weightedScore
            : semanticScore,
      };
    });

    scored.sort((a, b) => b.matchScore - a.matchScore);
    return { scored, normalizedCandSkills, detectedRole };
  }

  app.get('/api/jobs', (req, res) => {
    try {
      const domainFilter = typeof req.query?.domain === 'string' ? req.query.domain.trim() : '';
      const minLpa = req.query?.minLpa ? Number(req.query.minLpa) : 0;
      const rows = sqliteDb.prepare('SELECT * FROM jobs ORDER BY created_at DESC, id ASC').all() as any[];
      let jobs = rows.map(mapJobRow);
      if (domainFilter && domainFilter !== 'All') {
        jobs = jobs.filter((j) => j.domain === domainFilter);
      }
      if (!Number.isNaN(minLpa) && minLpa > 0) {
        jobs = jobs.filter((j) => j.maxLpa >= minLpa);
      }
      return res.json({ success: true, total: jobs.length, jobs });
    } catch (err: any) {
      console.error('Get jobs error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to load job catalog.' });
    }
  });

  app.post('/api/jobs/match', (req, res) => {
    try {
      const profile = req.body?.profile && typeof req.body.profile === 'object' ? req.body.profile : {};
      const resumeText = typeof req.body?.resumeText === 'string' ? req.body.resumeText.slice(0, 8000) : '';
      const targetRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole.trim().slice(0, 80) : '';
      const rawMethod = req.body?.method;
      const method: 'hybrid' | 'weighted' | 'semantic' =
        rawMethod === 'weighted' || rawMethod === 'semantic' ? rawMethod : 'hybrid';
      const domainFilter = typeof req.body?.domain === 'string' ? req.body.domain.trim() : 'All';
      const minLpa = typeof req.body?.minLpa === 'number' && !Number.isNaN(req.body.minLpa) ? req.body.minLpa : 0;

      const rows = sqliteDb.prepare('SELECT * FROM jobs').all() as any[];
      let pool = rows.map(mapJobRow);
      if (domainFilter && domainFilter !== 'All') {
        pool = pool.filter((j) => j.domain === domainFilter);
      }
      if (minLpa > 0) {
        pool = pool.filter((j) => j.maxLpa >= minLpa);
      }

      const { scored, normalizedCandSkills, detectedRole } = scoreJobsAgainstCandidate({
        jobs: pool,
        profile,
        resumeText,
        targetRole,
        method,
      });

      return res.json({
        success: true,
        method,
        totalPoolSize: rows.length,
        candidateSkillsCount: normalizedCandSkills.length,
        matchedSkillsUsed: normalizedCandSkills,
        detectedRole,
        jobs: scored,
      });
    } catch (err: any) {
      console.error('Match jobs error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to match candidate skills against jobs.' });
    }
  });

  const GENERATED_JOBS_SCHEMA = {
    type: 'object',
    properties: {
      jobs: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            role: { type: 'string' },
            company: { type: 'string' },
            domain: { type: 'string' },
            location: { type: 'string' },
            workMode: { type: 'string' },
            minLpa: { type: 'number' },
            maxLpa: { type: 'number' },
            requiredSkills: { type: 'array', items: { type: 'string' } },
            preferredSkills: { type: 'array', items: { type: 'string' } },
            description: { type: 'string' },
          },
          required: [
            'role',
            'company',
            'domain',
            'location',
            'workMode',
            'minLpa',
            'maxLpa',
            'requiredSkills',
            'preferredSkills',
            'description',
          ],
        },
      },
    },
    required: ['jobs'],
  };

  app.post('/api/jobs/generate-for-role', async (req, res) => {
    try {
      const profile = req.body?.profile && typeof req.body.profile === 'object' ? req.body.profile : {};
      const resumeText = typeof req.body?.resumeText === 'string' ? req.body.resumeText.slice(0, 6000) : '';
      const explicitRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole.trim().slice(0, 80) : '';
      const methodRaw = req.body?.method;
      const method: 'hybrid' | 'weighted' | 'semantic' =
        methodRaw === 'weighted' || methodRaw === 'semantic' ? methodRaw : 'hybrid';

      const targetRole = explicitRole || detectTargetRoleFromProfileAndResume(profile, resumeText);
      const candidateSkills = extractAllNormalizedCandidateSkills(profile, resumeText);

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          success: false,
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
      }

      const prompt = `Generate EXACTLY 5 realistic, distinct Indian tech job postings specifically for the target role/domain "${targetRole}".
Candidate skills to consider (so roles are realistic matches with slight stretch skills too): ${candidateSkills.slice(0, 20).join(', ') || targetRole}.
Rules:
- Use realistic company names (well-known product companies, startups, or global tech centers in India).
- Use realistic Indian tech hubs (Bengaluru, Hyderabad, Pune, Chennai, Gurugram, Noida, Mumbai).
- workMode must be one of "Hybrid", "Remote", or "On-site".
- minLpa and maxLpa must be realistic numbers in LPA (e.g., 6.0 to 16.0).
- requiredSkills: 4 to 5 concise lowercase skill strings matching industry terms for "${targetRole}".
- preferredSkills: 3 to 4 concise lowercase skill strings.
- description: 1 concise plain-text sentence (no markdown, no emojis).
- domain: concise category name (e.g., "AI/ML & Deep Learning", "Cybersecurity", "Data Analytics & Data Science", "Backend & Java", "Cloud & DevOps", "Full-Stack & Software Engineering").`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You generate structured, realistic job listings for an employment intelligence platform. Output valid JSON matching the schema with zero markdown and zero emojis.',
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: GENERATED_JOBS_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        return res.status(502).json({ success: false, error: 'Empty response from AI job generator.' });
      }

      const parsed = JSON.parse(rawJson.replace(/^```json\s*|\s*```$/g, '').trim());
      const incoming = Array.isArray(parsed?.jobs) ? parsed.jobs.slice(0, 5) : [];

      const checkDupStmt = sqliteDb.prepare(
        'SELECT id FROM jobs WHERE LOWER(role) = LOWER(?) AND LOWER(company) = LOWER(?) LIMIT 1'
      );
      const insertStmt = sqliteDb.prepare(
        `INSERT INTO jobs
         (id, role, company, domain, location, work_mode, min_lpa, max_lpa, required_skills_json, preferred_skills_json, description, source, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      const added: any[] = [];
      const nowIso = new Date().toISOString();

      for (const item of incoming) {
        const role = cleanRoadmapText(item?.role);
        const company = cleanRoadmapText(item?.company);
        if (!role || !company) continue;
        if (checkDupStmt.get(role, company)) continue;

        const id = `JOB-AI-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const domain = cleanRoadmapText(item?.domain, targetRole);
        const location = cleanRoadmapText(item?.location, 'Bengaluru, Karnataka');
        const wmRaw = cleanRoadmapText(item?.workMode, 'Hybrid');
        const workMode = wmRaw === 'Remote' || wmRaw === 'On-site' ? wmRaw : 'Hybrid';
        const minLpa = Math.max(3, Number(item?.minLpa) || 6);
        const maxLpa = Math.max(minLpa + 1, Number(item?.maxLpa) || minLpa + 5);
        const reqSkills = Array.isArray(item?.requiredSkills)
          ? item.requiredSkills.map((s: any) => normalizeSkillToken(String(s))).filter(Boolean).slice(0, 6)
          : [];
        const prefSkills = Array.isArray(item?.preferredSkills)
          ? item.preferredSkills.map((s: any) => normalizeSkillToken(String(s))).filter(Boolean).slice(0, 5)
          : [];
        const description = cleanRoadmapText(item?.description, `Contribute to ${role} initiatives at ${company}.`);

        insertStmt.run(
          id,
          role,
          company,
          domain,
          location,
          workMode,
          minLpa,
          maxLpa,
          JSON.stringify(reqSkills),
          JSON.stringify(prefSkills),
          description,
          'gemini',
          nowIso
        );
        added.push({ id, role, company, domain, location, workMode, minLpa, maxLpa, requiredSkills: reqSkills, preferredSkills: prefSkills, description });
      }

      const allRows = sqliteDb.prepare('SELECT * FROM jobs').all() as any[];
      const allJobs = allRows.map(mapJobRow);
      const { scored, normalizedCandSkills, detectedRole } = scoreJobsAgainstCandidate({
        jobs: allJobs,
        profile,
        resumeText,
        targetRole,
        method,
      });

      return res.json({
        success: true,
        targetRole,
        detectedRole,
        addedCount: added.length,
        addedJobs: added,
        totalPoolSize: allJobs.length,
        candidateSkillsCount: normalizedCandSkills.length,
        jobs: scored,
      });
    } catch (err: any) {
      console.error('Generate domain jobs error:', err?.message || err);
      return res.status(502).json({
        success: false,
        error: 'Unable to generate domain-specific roles right now.',
      });
    }
  });

  // ============================================================================
  // PER-USER APPLICATION TRACKER ENDPOINTS (SQLite, Auth Required)
  // ============================================================================
  const VALID_APPLICATION_STATUSES = [
    'Saved',
    'Applied',
    'Assessment',
    'Interview',
    'Offer',
    'Rejected',
  ] as const;

  function mapApplicationRow(row: any) {
    const salaryMin = Number(row.salary_min) || 0;
    const salaryMax = Number(row.salary_max) || 0;
    const ctcBand =
      typeof row.ctc_band === 'string' && row.ctc_band.trim()
        ? row.ctc_band.trim()
        : salaryMin > 0 || salaryMax > 0
        ? `${salaryMin} - ${salaryMax} LPA`
        : 'Not specified';
    return {
      id: String(row.id),
      jobId: String(row.job_id || ''),
      role: String(row.role || ''),
      company: String(row.company || ''),
      location: String(row.location || ''),
      workMode: String(row.work_mode || 'Hybrid'),
      ctcBand,
      salaryMin,
      salaryMax,
      status: VALID_APPLICATION_STATUSES.includes(row.status) ? row.status : 'Saved',
      notes: String(row.notes || ''),
      createdAt: String(row.created_at || ''),
      updatedAt: String(row.updated_at || ''),
    };
  }

  function resolveAuthUserId(req: express.Request): string {
    const authUser = (req as any).authUser as { user_id?: string; email?: string } | undefined;
    return String(authUser?.user_id || authUser?.email || '').trim();
  }

  app.get('/api/applications', requireAuth, (req, res) => {
    try {
      const userId = resolveAuthUserId(req);
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }
      const rows = sqliteDb
        .prepare('SELECT * FROM applications WHERE user_id = ? ORDER BY updated_at DESC, created_at DESC')
        .all(userId) as any[];
      const applications = rows.map(mapApplicationRow);
      return res.json({ success: true, total: applications.length, applications });
    } catch (err: any) {
      console.error('Get applications error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to load applications.' });
    }
  });

  app.post('/api/applications', requireAuth, (req, res) => {
    try {
      const userId = resolveAuthUserId(req);
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }

      const role = typeof req.body?.role === 'string' ? req.body.role.trim().slice(0, 140) : '';
      const company = typeof req.body?.company === 'string' ? req.body.company.trim().slice(0, 140) : '';
      if (!role || !company) {
        return res.status(400).json({ success: false, error: 'Role and company are required.' });
      }

      const existing = sqliteDb
        .prepare(
          'SELECT id FROM applications WHERE user_id = ? AND LOWER(role) = LOWER(?) AND LOWER(company) = LOWER(?) LIMIT 1'
        )
        .get(userId, role, company) as { id: string } | undefined;
      if (existing) {
        return res.status(409).json({
          success: false,
          duplicate: true,
          error: 'Application already saved in tracker.',
        });
      }

      const jobId = typeof req.body?.jobId === 'string' ? req.body.jobId.trim().slice(0, 80) : '';
      const location = typeof req.body?.location === 'string' ? req.body.location.trim().slice(0, 120) : '';
      const workMode = typeof req.body?.workMode === 'string' ? req.body.workMode.trim().slice(0, 40) : 'Hybrid';
      const rawMin = Number(req.body?.salaryMin ?? req.body?.minLpa ?? 0);
      const rawMax = Number(req.body?.salaryMax ?? req.body?.maxLpa ?? 0);
      const salaryMin = Number.isFinite(rawMin) && rawMin >= 0 ? rawMin : 0;
      const salaryMax = Number.isFinite(rawMax) && rawMax >= 0 ? rawMax : salaryMin;
      const ctcBandRaw = typeof req.body?.ctcBand === 'string' ? req.body.ctcBand.trim().slice(0, 60) : '';
      const ctcBand =
        ctcBandRaw || (salaryMin > 0 || salaryMax > 0 ? `${salaryMin} - ${salaryMax} LPA` : 'Not specified');
      const rawStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : 'Saved';
      const status = (VALID_APPLICATION_STATUSES as readonly string[]).includes(rawStatus) ? rawStatus : 'Saved';
      const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 1000) : '';

      const id = `APP-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
      const nowIso = new Date().toISOString();

      sqliteDb
        .prepare(
          `INSERT INTO applications
           (id, user_id, job_id, role, company, location, work_mode, ctc_band, salary_min, salary_max, status, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          userId,
          jobId,
          role,
          company,
          location,
          workMode,
          ctcBand,
          salaryMin,
          salaryMax,
          status,
          notes,
          nowIso,
          nowIso
        );

      const savedRow = sqliteDb
        .prepare('SELECT * FROM applications WHERE id = ? AND user_id = ? LIMIT 1')
        .get(id, userId) as any;

      return res.status(201).json({
        success: true,
        application: mapApplicationRow(savedRow),
      });
    } catch (err: any) {
      if (String(err?.message || '').toLowerCase().includes('unique')) {
        return res.status(409).json({
          success: false,
          duplicate: true,
          error: 'Application already saved in tracker.',
        });
      }
      console.error('Create application error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to save application.' });
    }
  });

  app.patch('/api/applications/:id', requireAuth, (req, res) => {
    try {
      const userId = resolveAuthUserId(req);
      const id = String(req.params.id || '').trim();
      if (!userId || !id) {
        return res.status(400).json({ success: false, error: 'Valid application ID required.' });
      }

      const existing = sqliteDb
        .prepare('SELECT * FROM applications WHERE id = ? AND user_id = ? LIMIT 1')
        .get(id, userId) as any;
      if (!existing) {
        return res.status(404).json({ success: false, error: 'Application not found.' });
      }

      let nextStatus = existing.status;
      if (req.body?.status !== undefined) {
        const rawStatus = String(req.body.status).trim();
        if (!(VALID_APPLICATION_STATUSES as readonly string[]).includes(rawStatus)) {
          return res.status(400).json({
            success: false,
            error: `Invalid status. Allowed: ${VALID_APPLICATION_STATUSES.join(', ')}.`,
          });
        }
        nextStatus = rawStatus;
      }

      let nextNotes = existing.notes;
      if (req.body?.notes !== undefined) {
        nextNotes = String(req.body.notes ?? '').trim().slice(0, 1000);
      }

      const nowIso = new Date().toISOString();
      sqliteDb
        .prepare('UPDATE applications SET status = ?, notes = ?, updated_at = ? WHERE id = ? AND user_id = ?')
        .run(nextStatus, nextNotes, nowIso, id, userId);

      const updated = sqliteDb
        .prepare('SELECT * FROM applications WHERE id = ? AND user_id = ? LIMIT 1')
        .get(id, userId) as any;

      return res.json({
        success: true,
        application: mapApplicationRow(updated),
      });
    } catch (err: any) {
      console.error('Update application error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to update application.' });
    }
  });

  app.delete('/api/applications/:id', requireAuth, (req, res) => {
    try {
      const userId = resolveAuthUserId(req);
      const id = String(req.params.id || '').trim();
      if (!userId || !id) {
        return res.status(400).json({ success: false, error: 'Valid application ID required.' });
      }

      const result = sqliteDb
        .prepare('DELETE FROM applications WHERE id = ? AND user_id = ?')
        .run(id, userId);
      if (result.changes === 0) {
        return res.status(404).json({ success: false, error: 'Application not found.' });
      }

      return res.json({ success: true, deletedId: id });
    } catch (err: any) {
      console.error('Delete application error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to delete application.' });
    }
  });

  // ============================================================================
  // PROTECTED ADMIN CONTROL CENTER ENDPOINTS (SQLite)
  // ============================================================================
  function requireAdminClaim(req: express.Request, res: express.Response) {
    const authClaim = verifyAuthToken(req);
    if (!authClaim || authClaim.role !== 'admin') {
      res.status(403).json({
        success: false,
        error: 'Administrator authorization required.',
      });
      return null;
    }
    return authClaim;
  }

  app.get('/api/admin/overview', (req, res) => {
    try {
      const claim = requireAdminClaim(req, res);
      if (!claim) return;

      const candidateUsers = sqliteDb
        .prepare(
          `SELECT id, user_id, COALESCE(full_name, name) AS full_name, email, role, created_at
           FROM users
           WHERE LOWER(COALESCE(role, 'candidate')) != 'admin'
             AND LOWER(email) != 'admin@employiq.ai'
           ORDER BY created_at DESC`
        )
        .all() as Array<{
        id: number;
        user_id: string;
        full_name: string;
        email: string;
        role: string;
        created_at: string;
      }>;

      const progressRows = sqliteDb
        .prepare('SELECT user_id, email, progress_data, updated_at FROM user_progress ORDER BY updated_at DESC')
        .all() as Array<{
        user_id: string;
        email: string;
        progress_data: string;
        updated_at: string;
      }>;

      const progressByUserId = new Map<string, (typeof progressRows)[number]>();
      const progressByEmail = new Map<string, (typeof progressRows)[number]>();
      for (const row of progressRows) {
        if (row.user_id) progressByUserId.set(row.user_id, row);
        if (row.email) progressByEmail.set(row.email.toLowerCase(), row);
      }

      const trackTitles: Record<number, string> = {
        6: '6-Week Sprint Track',
        12: '12-Week Core Track',
        18: '18-Week Mastery Track',
      };

      const candidates = candidateUsers.map((u) => {
        const matchedRow =
          progressByUserId.get(u.user_id) ||
          (u.email ? progressByEmail.get(u.email.toLowerCase()) : undefined);

        let parsed: any = null;
        if (matchedRow?.progress_data) {
          try {
            parsed = JSON.parse(matchedRow.progress_data);
          } catch {
            parsed = null;
          }
        }

        const profileObj = parsed?.profile && typeof parsed.profile === 'object' ? parsed.profile : null;
        const activeDuration =
          parsed?.activeRoadmapDuration === 6 || parsed?.activeRoadmapDuration === 18
            ? parsed.activeRoadmapDuration
            : 12;
        const roadmapTrack = parsed?.roadmapsData?.[activeDuration] || parsed?.roadmapsData?.[12];
        const hasRoadmapTrack = Array.isArray(roadmapTrack) && roadmapTrack.length > 0;
        const completedMilestones = hasRoadmapTrack
          ? roadmapTrack.filter((m: any) => m?.status === 'Completed')
          : [];
        const completedTasks = completedMilestones.length;
        const totalTasks = hasRoadmapTrack ? roadmapTrack.length : 0;

        const chosenRoadmap = matchedRow && hasRoadmapTrack
          ? `${trackTitles[activeDuration] || `${activeDuration}-Week Track`} · ${completedTasks}/${totalTasks} tasks`
          : 'Not selected';

        const rawRole =
          parsed?.interviewAttempts?.[0]?.role ||
          parsed?.applications?.[0]?.role ||
          profileObj?.interests ||
          profileObj?.field ||
          '';
        const chosenRole =
          typeof rawRole === 'string' && rawRole.trim().length > 0
            ? rawRole.trim()
            : 'Not selected';

        const placementHealthScore =
          typeof parsed?.placementHealthScore === 'number'
            ? parseFloat(parsed.placementHealthScore.toFixed(1))
            : 0;

        const latestAtsScore =
          typeof parsed?.atsAuditResult?.matchPct === 'number'
            ? parsed.atsAuditResult.matchPct
            : null;

        const aptitudeScores = Array.isArray(parsed?.aptitudeScores) ? parsed.aptitudeScores : [];
        const interviewAttempts = Array.isArray(parsed?.interviewAttempts) ? parsed.interviewAttempts : [];
        const applications = Array.isArray(parsed?.applications) ? parsed.applications : [];

        return {
          user_id: u.user_id,
          full_name: u.full_name,
          email: u.email,
          created_at: u.created_at,
          hasProgress: Boolean(matchedRow),
          updated_at: matchedRow?.updated_at || null,
          chosenRole,
          chosenRoadmap,
          completedTasks,
          totalTasks,
          placementHealthScore,
          latestAtsScore,
          details: {
            education: profileObj?.education || '',
            field: profileObj?.field || '',
            experience: profileObj?.experience || '',
            location: profileObj?.location || '',
            skills: Array.isArray(profileObj?.skills) ? profileObj.skills : [],
            completedMilestoneTitles: completedMilestones.map(
              (m: any, idx: number) => m?.title || m?.topic || `Milestone ${idx + 1}`
            ),
            aptitudeScores,
            interviewAttempts,
            applications,
            atsAuditResult: parsed?.atsAuditResult || null,
          },
        };
      });

      const totalRegistered = candidates.length;
      const activeAccounts = candidates.filter((c) => c.hasProgress).length;
      const placementHealth50Plus = candidates.filter(
        (c) => c.placementHealthScore >= 50
      ).length;

      return res.json({
        success: true,
        metrics: {
          totalRegistered,
          activeAccounts,
          placementHealth50Plus,
        },
        candidates,
      });
    } catch (err: any) {
      console.error('Admin overview error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to load admin overview.' });
    }
  });

  app.delete('/api/admin/users/:userId', (req, res) => {
    try {
      const claim = requireAdminClaim(req, res);
      if (!claim) return;

      const userId = sanitizeProgressKey(req.params.userId);
      if (!userId) {
        return res.status(400).json({ success: false, error: 'Invalid user ID.' });
      }

      const target = sqliteDb
        .prepare('SELECT user_id, email FROM users WHERE user_id = ?')
        .get(userId) as { user_id: string; email: string } | undefined;

      if (!target) {
        return res.status(404).json({ success: false, error: 'User record not found.' });
      }

      if (target.email.toLowerCase() === 'admin@employiq.ai') {
        return res.status(403).json({
          success: false,
          error: 'The primary administrator account (admin@employiq.ai) cannot be deleted.',
        });
      }

      sqliteDb
        .prepare('DELETE FROM user_progress WHERE user_id = ? OR LOWER(email) = LOWER(?)')
        .run(target.user_id, target.email);
      sqliteDb.prepare('DELETE FROM users WHERE user_id = ?').run(target.user_id);

      return res.json({
        success: true,
        deletedUserId: target.user_id,
      });
    } catch (err: any) {
      console.error('Admin delete user error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to delete user record.' });
    }
  });

  // Ensure /api/* routes always respond with JSON (never HTML) on 404 or middleware/Multer errors
  app.use('/api', (_req, res) => {
    res.status(404).json({ success: false, error: 'API endpoint not found.' });
  });

  app.use('/api', (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('API Error:', err?.message || err);
    const status = err?.status || (err?.name === 'MulterError' ? 400 : 500);
    res.status(status).json({
      success: false,
      error: err?.message || 'Internal server error processing request.'
    });
  });

  // Serve Vite app in development or static dist in production
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EmployIQ Enterprise Server active on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
