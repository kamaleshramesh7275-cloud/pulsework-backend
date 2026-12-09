import mongoose from 'mongoose';

const stripMongoId = (_doc, ret) => {
  delete ret._id;
  return ret;
};

const schemaOptions = {
  versionKey: false,
  toObject: { transform: stripMongoId },
  toJSON: { transform: stripMongoId },
};

const WorkspaceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    environment: { type: String, default: 'development' },
    aiModel: { type: String, default: 'Pulse-4o Mini' },
    maxUploadMb: { type: Number, default: 5 },
    retentionDays: { type: Number, default: 90 },
  },
  schemaOptions
);

const UserSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    username: { type: String, trim: true, lowercase: true, sparse: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['Admin', 'Editor', 'Member'], default: 'Member' },
    workspaceId: { type: String, required: true, index: true },
    avatarInitials: { type: String, default: 'PW' },
    status: { type: String, enum: ['Active', 'Suspended'], default: 'Active' },
  },
  schemaOptions
);

const AttachmentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    mimeType: { type: String, required: true },
    url: { type: String, default: null },
    uploadedAt: { type: String, required: true },
  },
  { _id: false }
);

const AISummarySchema = new mongoose.Schema(
  {
    headline: { type: String, required: true },
    bullets: { type: [String], default: [] },
    generatedAt: { type: String, required: true },
  },
  { _id: false }
);

const TaskSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    workspaceId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['To do', 'Doing', 'Done'], default: 'To do' },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium' },
    dueDate: { type: String, default: '2026-12-05' },
    assignee: { type: String, default: '' },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    attachments: { type: [AttachmentSchema], default: [] },
    aiSummary: { type: AISummarySchema, default: null },
  },
  schemaOptions
);

const ActivitySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    workspaceId: { type: String, required: true, index: true },
    actor: { type: String, required: true },
    actorInitials: { type: String, required: true },
    action: { type: String, required: true },
    timestamp: { type: String, required: true },
  },
  schemaOptions
);

export const WorkspaceModel =
  mongoose.models.Workspace || mongoose.model('Workspace', WorkspaceSchema);
export const UserModel =
  mongoose.models.User || mongoose.model('User', UserSchema);
export const TaskModel =
  mongoose.models.Task || mongoose.model('Task', TaskSchema);
export const ActivityModel =
  mongoose.models.Activity || mongoose.model('Activity', ActivitySchema);
