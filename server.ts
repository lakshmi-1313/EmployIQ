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

  const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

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

  // Seed default Admin account if it does not already exist
  try {
    const adminEmail = 'admin@employiq.ai';
    const existingAdmin = sqliteDb.prepare('SELECT id, role FROM users WHERE email = ?').get(adminEmail) as
      | { id: number; role?: string }
      | undefined;
    if (!existingAdmin) {
      const adminSeedPass = process.env.ADMIN_SEED_PASSWORD || 'Admin@123';
      const adminSalt = crypto.randomBytes(16).toString('hex');
      const adminHash = hashPasswordPbkdf2(adminSeedPass, adminSalt);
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
          adminSalt,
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
    const body = Buffer.from(
      JSON.stringify({ ...payload, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
    return `${body}.${sig}`;
  }

  function extractTokenFromRequest(req: express.Request): string | null {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }
    const cookieHeader = req.headers.cookie;
    if (typeof cookieHeader === 'string' && cookieHeader.length > 0) {
      const pairs = cookieHeader.split(';');
      for (const pair of pairs) {
        const idx = pair.indexOf('=');
        if (idx === -1) continue;
        const k = pair.slice(0, idx).trim();
        if (k === 'employiq_session') {
          return decodeURIComponent(pair.slice(idx + 1).trim());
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
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    try {
      const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
      if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
      return {
        user_id: String(parsed.user_id || ''),
        email: String(parsed.email || ''),
        role: String(parsed.role || 'candidate'),
      };
    } catch {
      return null;
    }
  }

  function setSessionCookie(res: express.Response, token: string) {
    res.cookie('employiq_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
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
  // AUTHENTICATION ROUTES (SQLite)
  // ============================================================================
  app.post('/api/auth/register', async (req, res) => {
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

      const existingSqlite = sqliteDb.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existingSqlite) {
        return res.status(409).json({
          success: false,
          error: 'An account with this email address already exists.',
        });
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPasswordPbkdf2(rawPassword, salt);
      const userId = `USR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const role = 'candidate';
      const createdAt = new Date();

      sqliteDb
        .prepare(
          'INSERT INTO users (user_id, name, full_name, email, password_hash, salt, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .run(userId, fullName, fullName, email, passwordHash, salt, role, createdAt.toISOString());

      const token = signAuthToken({ user_id: userId, email, role });
      setSessionCookie(res, token);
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
      console.error('Register error:', err?.message || err);
      return res.status(500).json({ success: false, error: 'Failed to register account.' });
    }
  });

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

      const row: any = sqliteDb.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (!row || !verifyPasswordPbkdf2(rawPassword, row.salt, row.password_hash)) {
        return res.status(401).json({ success: false, error: 'Invalid email or password.' });
      }

      const resolvedUserId = row.user_id || `USR-${row.id}`;
      const resolvedName = row.full_name || row.name || 'Candidate';
      const token = signAuthToken({
        user_id: resolvedUserId,
        email: row.email,
        role: row.role || 'candidate',
      });
      setSessionCookie(res, token);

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
          role: row.role || 'candidate',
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

  app.post('/api/auth/logout', (_req, res) => {
    res.clearCookie('employiq_session', { path: '/' });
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
