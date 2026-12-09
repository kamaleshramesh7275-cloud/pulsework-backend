import 'dotenv/config';
import bcrypt from 'bcrypt';
import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPasswordSha256 } from './seed.js';
import { createStore } from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const DB_PATH = process.env.PULSEWORKS_DB_PATH || path.join(DATA_DIR, 'db.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const isTestRun =
  Boolean(process.env.JEST_WORKER_ID) && !process.env.PULSEWORKS_DB_PATH;
const JWT_SECRET = process.env.JWT_SECRET || 'pulseworks-dev-jwt-secret';

const store = createStore({
  dbPath: DB_PATH,
  isTestRun,
  mongoUri: process.env.MONGO_URI,
});

async function hashPassword(password) {
  return bcrypt.hash(String(password), 10);
}

async function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  if (storedHash.startsWith('$2')) {
    return bcrypt.compare(String(password), storedHash);
  }
  return storedHash === hashPasswordSha256(String(password));
}

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      workspaceId: user.workspaceId,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only PNG and JPG files (max 5 MB) are allowed'));
    }
    cb(null, true);
  },
});

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const app = express();
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        /^https?:\/\/localhost(:\d+)?$/i.test(origin) ||
        /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR));

app.use(async (_req, _res, next) => {
  try {
    await store.init();
    next();
  } catch (err) {
    next(err);
  }
});

async function getSessionUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return await store.findUserById(decoded.id);
  } catch {
    return null;
  }
}

async function requireAuth(req, res, next) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (user.status === 'Suspended') {
      return res.status(403).json({ error: 'Account is suspended' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

const ROLE_PERMISSIONS = {
  Admin: [
    'View tasks, activity feed & analytics',
    'Create & update tasks, upload attachments & run AI tools',
    'Delete tasks & remove attachments',
    'Update workspace settings & AI model',
    'Manage team roles & member status',
  ],
  Editor: [
    'View tasks, activity feed & analytics',
    'Create & update tasks, upload attachments & run AI tools',
    'Delete tasks & remove attachments',
  ],
  Member: [
    'View tasks, activity feed & analytics',
    'Create & update tasks, upload attachments & run AI tools',
  ],
};

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: requires ${allowedRoles.join(' or ')} role`,
      });
    }
    next();
  };
}

async function logActivity(workspaceId, user, action) {
  const item = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    workspaceId,
    actor: user.name,
    actorInitials: user.avatarInitials,
    action,
    timestamp: new Date().toISOString(),
  };
  return store.addActivity(item);
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: store.kind });
});

// Auth routes
app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { email, username, password } = req.body || {};
    const identifier = email || username;
    if (!identifier || !password) {
      return res.status(401).json({ error: 'Invalid username/email or password' });
    }
    const user = await store.findUserByLogin(identifier);
    const valid = user && (await verifyPassword(password, user.passwordHash));
    if (!valid) {
      return res.status(401).json({ error: 'Invalid username/email or password' });
    }
    if (user.status === 'Suspended') {
      return res.status(403).json({ error: 'Account is suspended' });
    }

    const token = signToken(user);
    const workspace = await store.findWorkspaceById(user.workspaceId);
    res.json({
      token,
      user: sanitizeUser(user),
      workspace,
      permissions: ROLE_PERMISSIONS[user.role] || [],
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const { name, email, password, workspaceName } = req.body || {};
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters' });
    }
    if (!email || !String(email).includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await store.findUserByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const wsId = `ws-${Date.now()}`;
    const workspace = await store.createWorkspace({
      id: wsId,
      name: String(workspaceName || 'My Workspace').trim(),
      environment: 'development',
      aiModel: 'Pulse-4o Mini',
      maxUploadMb: 5,
      retentionDays: 90,
    });

    const initials = String(name)
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    const user = await store.createUser({
      id: `usr-${Date.now()}`,
      name: String(name).trim(),
      username: normalizedEmail.split('@')[0],
      email: normalizedEmail,
      passwordHash: await hashPassword(password),
      role: 'Admin',
      workspaceId: wsId,
      avatarInitials: initials || 'PW',
      status: 'Active',
    });

    const token = signToken(user);

    await store.createTask({
      id: `task-${Date.now()}`,
      workspaceId: wsId,
      title: 'Explore PulseWorks AI workspace',
      description:
        'Upload PNG or JPG attachments, generate an AI summary, and ask questions about your documents.',
      status: 'To do',
      priority: 'Medium',
      dueDate: '2026-12-10',
      assignee: user.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      attachments: [],
      aiSummary: null,
    });

    await logActivity(wsId, user, `created workspace ${workspace.name}`);

    res.status(201).json({
      token,
      user: sanitizeUser(user),
      workspace,
      permissions: ROLE_PERMISSIONS[user.role] || [],
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/auth/me', requireAuth, async (req, res, next) => {
  try {
    const workspace = await store.findWorkspaceById(req.user.workspaceId);
    res.json({
      user: sanitizeUser(req.user),
      workspace,
      permissions: ROLE_PERMISSIONS[req.user.role] || [],
    });
  } catch (err) {
    next(err);
  }
});

// Tasks routes
app.get('/api/tasks', requireAuth, async (req, res, next) => {
  try {
    const { status, search } = req.query;
    let tasks = await store.getTasksByWorkspace(req.user.workspaceId);

    if (status && status !== 'All') {
      tasks = tasks.filter((t) => t.status === status);
    }
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      tasks = tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.priority.toLowerCase().includes(q)
      );
    }
    res.json({ tasks });
  } catch (err) {
    next(err);
  }
});

app.post('/api/tasks', requireAuth, async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate } = req.body || {};
    const trimmedTitle = String(title || '').trim();
    if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
      return res.status(400).json({ error: 'Title must be 3-120 characters' });
    }

    const validStatuses = ['To do', 'Doing', 'Done'];
    const validPriorities = ['Low', 'Medium', 'High', 'Urgent'];

    const task = await store.createTask({
      id: `task-${Date.now()}`,
      workspaceId: req.user.workspaceId,
      title: trimmedTitle,
      description: String(description || '').trim(),
      status: validStatuses.includes(status) ? status : 'To do',
      priority: validPriorities.includes(priority) ? priority : 'Medium',
      dueDate: dueDate || '2026-12-05',
      assignee: req.user.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      attachments: [],
      aiSummary: null,
    });

    await logActivity(req.user.workspaceId, req.user, `created task ${task.title}`);
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
});

app.get('/api/tasks/:id', requireAuth, async (req, res, next) => {
  try {
    const task = await store.findTask(req.params.id, req.user.workspaceId);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json({ task });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/tasks/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await store.findTask(req.params.id, req.user.workspaceId);
    if (!existing) return res.status(404).json({ error: 'Task not found' });

    const { title, description, status, priority, dueDate } = req.body || {};
    const patch = { updatedAt: new Date().toISOString() };

    if (title !== undefined) {
      const trimmed = String(title).trim();
      if (trimmed.length < 3 || trimmed.length > 120) {
        return res.status(400).json({ error: 'Title must be 3-120 characters' });
      }
      patch.title = trimmed;
    }
    if (description !== undefined) patch.description = String(description).trim();
    if (status !== undefined && ['To do', 'Doing', 'Done'].includes(status)) {
      if (existing.status !== status) {
        await logActivity(
          req.user.workspaceId,
          req.user,
          `moved ${patch.title || existing.title} to ${status}`
        );
      }
      patch.status = status;
    }
    if (priority !== undefined && ['Low', 'Medium', 'High', 'Urgent'].includes(priority)) {
      patch.priority = priority;
    }
    if (dueDate !== undefined) patch.dueDate = dueDate;

    const task = await store.updateTask(req.params.id, req.user.workspaceId, patch);
    res.json({ task });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/tasks/:id', requireAuth, requireRole('Admin', 'Editor'), async (req, res, next) => {
  try {
    const removed = await store.deleteTask(req.params.id, req.user.workspaceId);
    if (!removed) return res.status(404).json({ error: 'Task not found' });
    await logActivity(req.user.workspaceId, req.user, `deleted task ${removed.title}`);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Attachments
app.post('/api/tasks/:id/attachments', requireAuth, async (req, res, next) => {
  try {
    const task = await store.findTask(req.params.id, req.user.workspaceId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    upload.single('file')(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'Upload failed' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'No file provided' });
      }
      const attachment = {
        id: `att-${Date.now()}`,
        name: req.file.originalname,
        sizeBytes: req.file.size,
        mimeType: req.file.mimetype,
        url: `/uploads/${req.file.filename}`,
        uploadedAt: new Date().toISOString(),
      };
      const attachments = [...(task.attachments || []), attachment];
      const updated = await store.updateTask(req.params.id, req.user.workspaceId, {
        attachments,
        updatedAt: new Date().toISOString(),
      });
      await logActivity(
        req.user.workspaceId,
        req.user,
        `uploaded ${attachment.name} to ${task.title}`
      );
      res.status(201).json({ attachment, task: updated });
    });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/tasks/:id/attachments/:attId', requireAuth, requireRole('Admin', 'Editor'), async (req, res, next) => {
  try {
    const task = await store.findTask(req.params.id, req.user.workspaceId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const attachments = [...(task.attachments || [])];
    const idx = attachments.findIndex((a) => a.id === req.params.attId);
    if (idx === -1) return res.status(404).json({ error: 'Attachment not found' });

    const [removed] = attachments.splice(idx, 1);
    const updated = await store.updateTask(req.params.id, req.user.workspaceId, {
      attachments,
      updatedAt: new Date().toISOString(),
    });
    await logActivity(
      req.user.workspaceId,
      req.user,
      `removed ${removed.name} from ${task.title}`
    );
    res.json({ ok: true, task: updated });
  } catch (err) {
    next(err);
  }
});

// AI Summary
app.post('/api/tasks/:id/summarise', requireAuth, async (req, res, next) => {
  try {
    const task = await store.findTask(req.params.id, req.user.workspaceId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const attNames = (task.attachments || []).map((a) => a.name);
    const attText =
      attNames.length > 0
        ? `Supporting visual evidence includes ${attNames.join(', ')}.`
        : 'No attachments have been uploaded yet.';

    const summary = {
      headline: `${task.title} (${task.status} · ${task.priority} priority)`,
      bullets: [
        task.description || 'No detailed description provided yet.',
        `Target due date is ${task.dueDate}, currently assigned to ${task.assignee}.`,
        attText,
      ],
      generatedAt: new Date().toISOString(),
    };

    await store.updateTask(req.params.id, req.user.workspaceId, { aiSummary: summary });
    await logActivity(
      req.user.workspaceId,
      req.user,
      `generated AI summary for ${task.title}`
    );
    res.json({ summary });
  } catch (err) {
    next(err);
  }
});

// Ask your documents
app.post('/api/tasks/:id/ask', requireAuth, async (req, res, next) => {
  try {
    const task = await store.findTask(req.params.id, req.user.workspaceId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const question = String(req.body?.question || '').trim();
    if (!question) {
      return res.status(400).json({ error: 'Please enter a question' });
    }

    const qLower = question.toLowerCase();
    const attachments = task.attachments || [];
    const sources =
      attachments.length > 0
        ? attachments.map((a, i) => `${a.name}, p.${i + 1}`).join(' · ')
        : `Task brief (${task.title})`;

    let answer = '';
    if (qLower.includes('due') || qLower.includes('when') || qLower.includes('deadline')) {
      answer = `Based on the task record, "${task.title}" is due on ${task.dueDate} and is currently marked as "${task.status}" with ${task.priority} priority.`;
    } else if (
      qLower.includes('file') ||
      qLower.includes('attach') ||
      qLower.includes('chart') ||
      qLower.includes('image')
    ) {
      answer =
        attachments.length > 0
          ? `There are ${attachments.length} attached document(s): ${attachments
              .map((a) => `${a.name} (${(a.sizeBytes / (1024 * 1024)).toFixed(1)} MB)`)
              .join(', ')}.`
          : 'There are currently no documents attached to this task.';
    } else if (
      qLower.includes('growth') ||
      qLower.includes('metric') ||
      qLower.includes('q4') ||
      qLower.includes('revenue')
    ) {
      answer = task.description
        ? `According to the task documentation: ${task.description}`
        : `This task focuses on "${task.title}". Add more details or upload documents to extract specific metrics.`;
    } else {
      answer = `For "${task.title}" (${task.status}, ${task.priority} priority): ${
        task.description || 'No additional description text is available.'
      } ${
        attachments.length > 0
          ? `Cross-referenced against ${attachments.map((a) => a.name).join(' and ')}.`
          : ''
      }`;
    }

    await logActivity(req.user.workspaceId, req.user, `asked AI about ${task.title}`);
    res.json({ answer, sources });
  } catch (err) {
    next(err);
  }
});

// Activity feed
app.get('/api/activity', requireAuth, async (req, res, next) => {
  try {
    const activities = await store.getActivitiesByWorkspace(req.user.workspaceId);
    res.json({ activities });
  } catch (err) {
    next(err);
  }
});

// Analytics
app.get('/api/analytics', requireAuth, async (req, res, next) => {
  try {
    const tasks = await store.getTasksByWorkspace(req.user.workspaceId);
    const tasksByStatus = {
      'To do': tasks.filter((task) => task.status === 'To do').length,
      Doing: tasks.filter((task) => task.status === 'Doing').length,
      Done: tasks.filter((task) => task.status === 'Done').length,
    };

    res.json({
      totalTasks: tasks.length,
      tasksByStatus,
      inProgress: tasksByStatus.Doing,
      highPriority: tasks.filter((task) => task.priority === 'High').length,
      completionRate: tasks.length
        ? Math.round((tasksByStatus.Done / tasks.length) * 100)
        : 0,
    });
  } catch (err) {
    next(err);
  }
});

// Workspace settings & Admin
app.get('/api/workspace', requireAuth, async (req, res, next) => {
  try {
    const workspace = await store.findWorkspaceById(req.user.workspaceId);
    const users = await store.findUsersByWorkspace(req.user.workspaceId);
    const members = users.map(sanitizeUser);
    res.json({ workspace, members, rbacMatrix: ROLE_PERMISSIONS });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/workspace', requireAuth, requireRole('Admin'), async (req, res, next) => {
  try {
    const { name, environment, aiModel, maxUploadMb, retentionDays } = req.body || {};
    const patch = {};
    if (name) patch.name = String(name).trim();
    if (environment) patch.environment = String(environment).trim();
    if (aiModel) patch.aiModel = String(aiModel).trim();
    if (maxUploadMb) patch.maxUploadMb = Number(maxUploadMb);
    if (retentionDays) patch.retentionDays = Number(retentionDays);

    const workspace = await store.updateWorkspace(req.user.workspaceId, patch);
    if (!workspace) return res.status(404).json({ error: 'Workspace not found' });

    await logActivity(req.user.workspaceId, req.user, 'updated workspace settings');
    res.json({ workspace });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/admin/members/:id', requireAuth, requireRole('Admin'), async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ error: 'You cannot change your own active admin access' });
    }
    const { role, status } = req.body || {};
    const patch = {};
    if (role && ['Admin', 'Editor', 'Member'].includes(role)) patch.role = role;
    if (status && ['Active', 'Suspended'].includes(status)) patch.status = status;

    const member = await store.updateUser(req.params.id, req.user.workspaceId, patch);
    if (!member) return res.status(404).json({ error: 'Member not found' });

    await logActivity(req.user.workspaceId, req.user, `updated ${member.name}'s access`);
    res.json({ member: sanitizeUser(member) });
  } catch (err) {
    next(err);
  }
});

// Serve frontend in production if dist exists
const DIST_DIR = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const PORT = process.env.PORT || 3001;
  store
    .init()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`PulseWorks AI server (${store.kind}) running at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize PulseWorks AI server:', err);
      process.exit(1);
    });
}

export default app;
