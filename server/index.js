import express from 'express';
import multer from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const DB_PATH = process.env.PULSEWORKS_DB_PATH || path.join(DATA_DIR, 'db.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function createSeedData() {
  const workspaceId = 'ws-pulseworks-1';
  return {
    workspaces: [
      {
        id: workspaceId,
        name: 'PulseWorks AI',
        environment: 'development',
        aiModel: 'Pulse-4o Mini',
        maxUploadMb: 5,
        retentionDays: 90,
      },
    ],
    users: [
      {
        id: 'usr-1',
        name: 'Kavya Sharma',
        email: 'demo@college.edu',
        passwordHash: hashPassword('pulseworks123'),
        role: 'Admin',
        workspaceId,
        avatarInitials: 'KS',
        status: 'Active',
      },
      {
        id: 'usr-2',
        name: 'Arjun Mehta',
        email: 'arjun@college.edu',
        passwordHash: hashPassword('pulseworks123'),
        role: 'Member',
        workspaceId,
        avatarInitials: 'AM',
        status: 'Active',
      },
      {
        id: 'usr-3',
        name: 'Priya Nair',
        email: 'priya@college.edu',
        passwordHash: hashPassword('pulseworks123'),
        role: 'Editor',
        workspaceId,
        avatarInitials: 'PN',
        status: 'Active',
      },
    ],
    sessions: {},
    tasks: [
      {
        id: 'task-1',
        workspaceId,
        title: 'Prepare Q4 report',
        description:
          'Compile Q4 revenue metrics, department KPIs, and visual charts from the finance workbook. Ensure executive summary highlights year-over-year growth of 24% and key operational risks for Q1.',
        status: 'Doing',
        priority: 'High',
        dueDate: '2026-12-05',
        assignee: 'Kavya Sharma',
        createdAt: '2026-11-28T09:30:00.000Z',
        updatedAt: '2026-12-04T14:15:00.000Z',
        attachments: [
          {
            id: 'att-1',
            name: 'report.png',
            sizeBytes: 1258291,
            mimeType: 'image/png',
            url: null,
            uploadedAt: '2026-12-01T10:00:00.000Z',
          },
          {
            id: 'att-2',
            name: 'chart.jpg',
            sizeBytes: 838860,
            mimeType: 'image/jpeg',
            url: null,
            uploadedAt: '2026-12-02T11:20:00.000Z',
          },
        ],
        aiSummary: null,
      },
      {
        id: 'task-2',
        workspaceId,
        title: 'Finalize sprint backlog',
        description:
          'Review incoming feature requests with engineering leads, estimate story points, and lock scope for Sprint 14.',
        status: 'To do',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Arjun Mehta',
        createdAt: '2026-11-29T11:00:00.000Z',
        updatedAt: '2026-12-01T08:45:00.000Z',
        attachments: [],
        aiSummary: null,
      },
      {
        id: 'task-3',
        workspaceId,
        title: 'Audit API rate limits',
        description:
          'Verify gateway throttling thresholds on /api/tasks and document burst allowances for enterprise tenants.',
        status: 'Done',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Priya Nair',
        createdAt: '2026-11-25T15:10:00.000Z',
        updatedAt: '2026-12-03T17:00:00.000Z',
        attachments: [],
        aiSummary: null,
      },
      {
        id: 'task-4',
        workspaceId,
        title: 'Design onboarding checklist',
        description:
          'Create a 5-step interactive onboarding flow for new college workspace admins with sample templates.',
        status: 'Doing',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Kavya Sharma',
        createdAt: '2026-11-30T10:15:00.000Z',
        updatedAt: '2026-12-04T09:00:00.000Z',
        attachments: [],
        aiSummary: null,
      },
      {
        id: 'task-5',
        workspaceId,
        title: 'Deploy staging webhook',
        description:
          'Configure Slack and email webhook alerts for failed background jobs in the staging environment.',
        status: 'Done',
        priority: 'Low',
        dueDate: '2026-12-05',
        assignee: 'Arjun Mehta',
        createdAt: '2026-11-26T12:00:00.000Z',
        updatedAt: '2026-12-02T16:30:00.000Z',
        attachments: [],
        aiSummary: null,
      },
      {
        id: 'task-6',
        workspaceId,
        title: 'Review security posture',
        description:
          'Run dependency vulnerability scan, rotate staging API keys, and update RBAC permission matrix.',
        status: 'To do',
        priority: 'High',
        dueDate: '2026-12-05',
        assignee: 'Priya Nair',
        createdAt: '2026-12-01T09:00:00.000Z',
        updatedAt: '2026-12-04T10:20:00.000Z',
        attachments: [],
        aiSummary: null,
      },
    ],
    activities: [
      {
        id: 'act-1',
        workspaceId,
        actor: 'Kavya Sharma',
        actorInitials: 'KS',
        action: 'uploaded chart.jpg to Prepare Q4 report',
        timestamp: '2026-12-06T15:10:00.000Z',
      },
      {
        id: 'act-2',
        workspaceId,
        actor: 'Priya Nair',
        actorInitials: 'PN',
        action: 'marked Audit API rate limits as Done',
        timestamp: '2026-12-06T13:45:00.000Z',
      },
      {
        id: 'act-3',
        workspaceId,
        actor: 'Arjun Mehta',
        actorInitials: 'AM',
        action: 'marked Deploy staging webhook as Done',
        timestamp: '2026-12-06T11:20:00.000Z',
      },
      {
        id: 'act-4',
        workspaceId,
        actor: 'Kavya Sharma',
        actorInitials: 'KS',
        action: 'created task Design onboarding checklist',
        timestamp: '2026-12-05T16:05:00.000Z',
      },
    ],
  };
}

const isTestRun =
  Boolean(process.env.JEST_WORKER_ID) && !process.env.PULSEWORKS_DB_PATH;

function loadDb() {
  if (isTestRun) {
    return createSeedData();
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2));
    return seed;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

function saveDb(db) {
  if (isTestRun) return;
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

let db = loadDb();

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

const app = express();
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR));

function getSessionUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token || !db.sessions[token]) return null;
  const userId = db.sessions[token];
  return db.users.find((u) => u.id === userId) || null;
}

function requireAuth(req, res, next) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  req.user = user;
  next();
}

function logActivity(workspaceId, user, action) {
  const item = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    workspaceId,
    actor: user.name,
    actorInitials: user.avatarInitials,
    action,
    timestamp: new Date().toISOString(),
  };
  db.activities.unshift(item);
  if (db.activities.length > 50) {
    db.activities = db.activities.slice(0, 50);
  }
  saveDb(db);
  return item;
}

// Auth routes
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const user = db.users.find(
    (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
  );
  if (!user || user.passwordHash !== hashPassword(String(password))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = user.id;
  saveDb(db);

  const workspace = db.workspaces.find((w) => w.id === user.workspaceId);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarInitials: user.avatarInitials,
      workspaceId: user.workspaceId,
    },
    workspace,
  });
});

app.post('/api/auth/register', (req, res) => {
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
  const exists = db.users.some(
    (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
  );
  if (exists) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const wsId = `ws-${Date.now()}`;
  const workspace = {
    id: wsId,
    name: String(workspaceName || 'My Workspace').trim(),
    environment: 'development',
    aiModel: 'Pulse-4o Mini',
    maxUploadMb: 5,
    retentionDays: 90,
  };
  db.workspaces.push(workspace);

  const initials = String(name)
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const user = {
    id: `usr-${Date.now()}`,
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    passwordHash: hashPassword(String(password)),
    role: 'Admin',
    workspaceId: wsId,
    avatarInitials: initials || 'PW',
    status: 'Active',
  };
  db.users.push(user);

  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = user.id;

  // Add a starter task for the new workspace
  db.tasks.unshift({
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

  logActivity(wsId, user, `created workspace ${workspace.name}`);
  saveDb(db);

  res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarInitials: user.avatarInitials,
      workspaceId: user.workspaceId,
    },
    workspace,
  });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const workspace = db.workspaces.find((w) => w.id === req.user.workspaceId);
  res.json({
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      avatarInitials: req.user.avatarInitials,
      workspaceId: req.user.workspaceId,
    },
    workspace,
  });
});

// Tasks routes
app.get('/api/tasks', requireAuth, (req, res) => {
  const { status, search } = req.query;
  let tasks = db.tasks.filter((t) => t.workspaceId === req.user.workspaceId);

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
});

app.post('/api/tasks', requireAuth, (req, res) => {
  const { title, description, status, priority, dueDate } = req.body || {};
  const trimmedTitle = String(title || '').trim();
  if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
    return res.status(400).json({ error: 'Title must be 3-120 characters' });
  }

  const validStatuses = ['To do', 'Doing', 'Done'];
  const validPriorities = ['Low', 'Medium', 'High', 'Urgent'];

  const task = {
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
  };

  db.tasks.unshift(task);
  logActivity(req.user.workspaceId, req.user, `created task ${task.title}`);
  saveDb(db);
  res.status(201).json({ task });
});

app.get('/api/tasks/:id', requireAuth, (req, res) => {
  const task = db.tasks.find(
    (t) => t.id === req.params.id && t.workspaceId === req.user.workspaceId
  );
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json({ task });
});

app.patch('/api/tasks/:id', requireAuth, (req, res) => {
  const task = db.tasks.find(
    (t) => t.id === req.params.id && t.workspaceId === req.user.workspaceId
  );
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const { title, description, status, priority, dueDate } = req.body || {};
  if (title !== undefined) {
    const trimmed = String(title).trim();
    if (trimmed.length < 3 || trimmed.length > 120) {
      return res.status(400).json({ error: 'Title must be 3-120 characters' });
    }
    task.title = trimmed;
  }
  if (description !== undefined) task.description = String(description).trim();
  if (status !== undefined && ['To do', 'Doing', 'Done'].includes(status)) {
    if (task.status !== status) {
      logActivity(req.user.workspaceId, req.user, `moved ${task.title} to ${status}`);
    }
    task.status = status;
  }
  if (priority !== undefined && ['Low', 'Medium', 'High', 'Urgent'].includes(priority)) {
    task.priority = priority;
  }
  if (dueDate !== undefined) task.dueDate = dueDate;
  task.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ task });
});

app.delete('/api/tasks/:id', requireAuth, (req, res) => {
  const idx = db.tasks.findIndex(
    (t) => t.id === req.params.id && t.workspaceId === req.user.workspaceId
  );
  if (idx === -1) return res.status(404).json({ error: 'Task not found' });
  const [removed] = db.tasks.splice(idx, 1);
  logActivity(req.user.workspaceId, req.user, `deleted task ${removed.title}`);
  saveDb(db);
  res.json({ ok: true });
});

// Attachments
app.post('/api/tasks/:id/attachments', requireAuth, (req, res) => {
  const task = db.tasks.find(
    (t) => t.id === req.params.id && t.workspaceId === req.user.workspaceId
  );
  if (!task) return res.status(404).json({ error: 'Task not found' });

  upload.single('file')(req, res, (err) => {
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
    task.attachments.push(attachment);
    task.updatedAt = new Date().toISOString();
    logActivity(
      req.user.workspaceId,
      req.user,
      `uploaded ${attachment.name} to ${task.title}`
    );
    saveDb(db);
    res.status(201).json({ attachment, task });
  });
});

app.delete('/api/tasks/:id/attachments/:attId', requireAuth, (req, res) => {
  const task = db.tasks.find(
    (t) => t.id === req.params.id && t.workspaceId === req.user.workspaceId
  );
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const idx = task.attachments.findIndex((a) => a.id === req.params.attId);
  if (idx === -1) return res.status(404).json({ error: 'Attachment not found' });

  const [removed] = task.attachments.splice(idx, 1);
  task.updatedAt = new Date().toISOString();
  logActivity(
    req.user.workspaceId,
    req.user,
    `removed ${removed.name} from ${task.title}`
  );
  saveDb(db);
  res.json({ ok: true, task });
});

// AI Summary
app.post('/api/tasks/:id/summarise', requireAuth, (req, res) => {
  const task = db.tasks.find(
    (t) => t.id === req.params.id && t.workspaceId === req.user.workspaceId
  );
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const attNames = task.attachments.map((a) => a.name);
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

  task.aiSummary = summary;
  logActivity(req.user.workspaceId, req.user, `generated AI summary for ${task.title}`);
  saveDb(db);
  res.json({ summary });
});

// Ask your documents
app.post('/api/tasks/:id/ask', requireAuth, (req, res) => {
  const task = db.tasks.find(
    (t) => t.id === req.params.id && t.workspaceId === req.user.workspaceId
  );
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const question = String(req.body?.question || '').trim();
  if (!question) {
    return res.status(400).json({ error: 'Please enter a question' });
  }

  const qLower = question.toLowerCase();
  const sources =
    task.attachments.length > 0
      ? task.attachments.map((a, i) => `${a.name}, p.${i + 1}`).join(' · ')
      : `Task brief (${task.title})`;

  let answer = '';
  if (qLower.includes('due') || qLower.includes('when') || qLower.includes('deadline')) {
    answer = `Based on the task record, "${task.title}" is due on ${task.dueDate} and is currently marked as "${task.status}" with ${task.priority} priority.`;
  } else if (qLower.includes('file') || qLower.includes('attach') || qLower.includes('chart') || qLower.includes('image')) {
    answer =
      task.attachments.length > 0
        ? `There are ${task.attachments.length} attached document(s): ${task.attachments
            .map((a) => `${a.name} (${(a.sizeBytes / (1024 * 1024)).toFixed(1)} MB)`)
            .join(', ')}.`
        : 'There are currently no documents attached to this task.';
  } else if (qLower.includes('growth') || qLower.includes('metric') || qLower.includes('q4') || qLower.includes('revenue')) {
    answer = task.description
      ? `According to the task documentation: ${task.description}`
      : `This task focuses on "${task.title}". Add more details or upload documents to extract specific metrics.`;
  } else {
    answer = `For "${task.title}" (${task.status}, ${task.priority} priority): ${
      task.description || 'No additional description text is available.'
    } ${
      task.attachments.length > 0
        ? `Cross-referenced against ${task.attachments.map((a) => a.name).join(' and ')}.`
        : ''
    }`;
  }

  logActivity(req.user.workspaceId, req.user, `asked AI about ${task.title}`);
  saveDb(db);
  res.json({ answer, sources });
});

// Activity feed
app.get('/api/activity', requireAuth, (req, res) => {
  const activities = db.activities.filter(
    (a) => a.workspaceId === req.user.workspaceId
  );
  res.json({ activities });
});

app.get('/api/analytics', requireAuth, (req, res) => {
  const tasks = db.tasks.filter((task) => task.workspaceId === req.user.workspaceId);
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
});

// Workspace settings & Admin
app.get('/api/workspace', requireAuth, (req, res) => {
  const workspace = db.workspaces.find((w) => w.id === req.user.workspaceId);
  const members = db.users
    .filter((u) => u.workspaceId === req.user.workspaceId)
    .map(({ passwordHash, ...rest }) => rest);
  res.json({ workspace, members });
});

app.patch('/api/workspace', requireAuth, (req, res) => {
  const workspace = db.workspaces.find((w) => w.id === req.user.workspaceId);
  if (!workspace) return res.status(404).json({ error: 'Workspace not found' });

  const { name, environment, aiModel, maxUploadMb, retentionDays } = req.body || {};
  if (name) workspace.name = String(name).trim();
  if (environment) workspace.environment = String(environment).trim();
  if (aiModel) workspace.aiModel = String(aiModel).trim();
  if (maxUploadMb) workspace.maxUploadMb = Number(maxUploadMb);
  if (retentionDays) workspace.retentionDays = Number(retentionDays);

  logActivity(req.user.workspaceId, req.user, 'updated workspace settings');
  saveDb(db);
  res.json({ workspace });
});

app.patch('/api/admin/members/:id', requireAuth, (req, res) => {
  const member = db.users.find(
    (u) => u.id === req.params.id && u.workspaceId === req.user.workspaceId
  );
  if (!member) return res.status(404).json({ error: 'Member not found' });
  const { role, status } = req.body || {};
  if (role && ['Admin', 'Editor', 'Member'].includes(role)) member.role = role;
  if (status && ['Active', 'Suspended'].includes(status)) member.status = status;
  logActivity(req.user.workspaceId, req.user, `updated ${member.name}'s access`);
  saveDb(db);
  const { passwordHash, ...safeMember } = member;
  res.json({ member: safeMember });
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

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`PulseWorks AI server running at http://localhost:${PORT}`);
  });
}

export default app;
