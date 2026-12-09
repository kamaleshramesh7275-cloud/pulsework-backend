import bcrypt from 'bcrypt';
import dns from 'node:dns';
import fs from 'node:fs';
import mongoose from 'mongoose';
import { ActivityModel, TaskModel, UserModel, WorkspaceModel } from './models.js';
import { createSeedData } from './seed.js';

function cleanDoc(doc) {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') return doc.toObject();
  const copy = { ...doc };
  delete copy._id;
  return copy;
}

function createJsonStore({ dbPath, isTestRun }) {
  function load() {
    if (isTestRun) return createSeedData();
    if (!fs.existsSync(dbPath)) {
      const seed = createSeedData();
      fs.writeFileSync(dbPath, JSON.stringify(seed, null, 2));
      return seed;
    }
    return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  }

  let db = load();

  function save() {
    if (isTestRun) return;
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
  }

  return {
    kind: 'json',
    async init() {},
    async findWorkspaceById(id) {
      return db.workspaces.find((w) => w.id === id) || null;
    },
    async createWorkspace(workspace) {
      db.workspaces.push(workspace);
      save();
      return workspace;
    },
    async updateWorkspace(id, patch) {
      const workspace = db.workspaces.find((w) => w.id === id);
      if (!workspace) return null;
      Object.assign(workspace, patch);
      save();
      return workspace;
    },
    async findUserByEmail(email) {
      const target = String(email).trim().toLowerCase();
      return db.users.find((u) => u.email.toLowerCase() === target) || null;
    },
    async findUserByLogin(identifier) {
      const target = String(identifier).trim().toLowerCase();
      return (
        db.users.find(
          (u) =>
            u.email.toLowerCase() === target ||
            (u.username && u.username.toLowerCase() === target)
        ) || null
      );
    },
    async findUserById(id) {
      return db.users.find((u) => u.id === id) || null;
    },
    async findUsersByWorkspace(workspaceId) {
      return db.users.filter((u) => u.workspaceId === workspaceId);
    },
    async createUser(user) {
      db.users.push(user);
      save();
      return user;
    },
    async updateUser(id, workspaceId, patch) {
      const user = db.users.find((u) => u.id === id && u.workspaceId === workspaceId);
      if (!user) return null;
      Object.assign(user, patch);
      save();
      return user;
    },
    async getTasksByWorkspace(workspaceId) {
      return db.tasks.filter((t) => t.workspaceId === workspaceId);
    },
    async findTask(id, workspaceId) {
      return db.tasks.find((t) => t.id === id && t.workspaceId === workspaceId) || null;
    },
    async createTask(task) {
      db.tasks.unshift(task);
      save();
      return task;
    },
    async updateTask(id, workspaceId, patch) {
      const task = db.tasks.find((t) => t.id === id && t.workspaceId === workspaceId);
      if (!task) return null;
      Object.assign(task, patch);
      save();
      return task;
    },
    async deleteTask(id, workspaceId) {
      const idx = db.tasks.findIndex((t) => t.id === id && t.workspaceId === workspaceId);
      if (idx === -1) return null;
      const [removed] = db.tasks.splice(idx, 1);
      save();
      return removed;
    },
    async getActivitiesByWorkspace(workspaceId) {
      return db.activities.filter((a) => a.workspaceId === workspaceId);
    },
    async addActivity(item) {
      db.activities.unshift(item);
      if (db.activities.length > 50) {
        db.activities = db.activities.slice(0, 50);
      }
      save();
      return item;
    },
  };
}

function createMongoStore(mongoUri) {
  let initPromise = null;

  async function seedIfEmpty() {
    const existing = await WorkspaceModel.countDocuments();
    if (existing === 0) {
      const [demoHash, adminHash] = await Promise.all([
        bcrypt.hash('pulseworks123', 10),
        bcrypt.hash('admin123', 10),
      ]);
      const seed = createSeedData(demoHash, adminHash);
      await WorkspaceModel.insertMany(seed.workspaces);
      await UserModel.insertMany(seed.users);
      await TaskModel.insertMany(seed.tasks);
      await ActivityModel.insertMany(seed.activities);
      return;
    }

    // Ensure the default admin/admin123 account exists even on previously seeded databases
    const hasAdmin = await UserModel.findOne({
      $or: [{ username: 'admin' }, { email: 'admin@pulseworks.ai' }],
    });
    if (!hasAdmin) {
      const defaultWorkspace = await WorkspaceModel.findOne();
      if (defaultWorkspace) {
        const adminHash = await bcrypt.hash('admin123', 10);
        await UserModel.create({
          id: 'usr-admin',
          name: 'System Admin',
          username: 'admin',
          email: 'admin@pulseworks.ai',
          passwordHash: adminHash,
          role: 'Admin',
          workspaceId: defaultWorkspace.id,
          avatarInitials: 'AD',
          status: 'Active',
        });
      }
    }
  }

  return {
    kind: 'mongodb',
    async init() {
      if (!initPromise) {
        initPromise = (async () => {
          if (process.platform === 'win32') {
            dns.setServers(['8.8.8.8', '1.1.1.1']);
          }
          await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
          await seedIfEmpty();
        })().catch((err) => {
          initPromise = null;
          throw err;
        });
      }
      return initPromise;
    },
    async findWorkspaceById(id) {
      return cleanDoc(await WorkspaceModel.findOne({ id }));
    },
    async createWorkspace(workspace) {
      return cleanDoc(await WorkspaceModel.create(workspace));
    },
    async updateWorkspace(id, patch) {
      return cleanDoc(
        await WorkspaceModel.findOneAndUpdate({ id }, { $set: patch }, { returnDocument: 'after' })
      );
    },
    async findUserByEmail(email) {
      return cleanDoc(await UserModel.findOne({ email: String(email).trim().toLowerCase() }));
    },
    async findUserByLogin(identifier) {
      const target = String(identifier).trim().toLowerCase();
      return cleanDoc(
        await UserModel.findOne({
          $or: [{ email: target }, { username: target }],
        })
      );
    },
    async findUserById(id) {
      return cleanDoc(await UserModel.findOne({ id }));
    },
    async findUsersByWorkspace(workspaceId) {
      const docs = await UserModel.find({ workspaceId });
      return docs.map(cleanDoc);
    },
    async createUser(user) {
      return cleanDoc(await UserModel.create(user));
    },
    async updateUser(id, workspaceId, patch) {
      return cleanDoc(
        await UserModel.findOneAndUpdate(
          { id, workspaceId },
          { $set: patch },
          { returnDocument: 'after' }
        )
      );
    },
    async getTasksByWorkspace(workspaceId) {
      const docs = await TaskModel.find({ workspaceId }).sort({ createdAt: -1 });
      return docs.map(cleanDoc);
    },
    async findTask(id, workspaceId) {
      return cleanDoc(await TaskModel.findOne({ id, workspaceId }));
    },
    async createTask(task) {
      return cleanDoc(await TaskModel.create(task));
    },
    async updateTask(id, workspaceId, patch) {
      return cleanDoc(
        await TaskModel.findOneAndUpdate(
          { id, workspaceId },
          { $set: patch },
          { returnDocument: 'after' }
        )
      );
    },
    async deleteTask(id, workspaceId) {
      return cleanDoc(await TaskModel.findOneAndDelete({ id, workspaceId }));
    },
    async getActivitiesByWorkspace(workspaceId) {
      const docs = await ActivityModel.find({ workspaceId })
        .sort({ timestamp: -1 })
        .limit(50);
      return docs.map(cleanDoc);
    },
    async addActivity(item) {
      return cleanDoc(await ActivityModel.create(item));
    },
  };
}

export function createStore({ dbPath, isTestRun, mongoUri }) {
  if (mongoUri && !isTestRun) {
    return createMongoStore(mongoUri);
  }
  return createJsonStore({ dbPath, isTestRun });
}
