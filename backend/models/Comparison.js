import mongoose from 'mongoose';

const skillItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, default: 'General' },
  confidence: { type: Number, default: 85 },
  importance: { type: String, default: 'Critical' },
  tip: { type: String }
}, { _id: false });

const turnSchema = new mongoose.Schema({
  question: String, answer: String, tools: [String],
  original: String, draft: String, previewScore: Number, createdAt: { type: Date, default: Date.now }
}, { _id: false });

const comparisonSchema = new mongoose.Schema({
  owner: { type: String, required: true, select: false },
  conversation: { type: [turnSchema], default: undefined, select: false },
  chatRevision: { type: Number, default: 0, select: false },
  resumeProfile: mongoose.Schema.Types.Mixed,
  jdProfile: mongoose.Schema.Types.Mixed,
  resumeHash: { type: String, select: false },
  jdHash: { type: String, select: false },
  fileName: {
    type: String,
    required: true,
    trim: true
  },
  fileSize: {
    type: String,
    default: 'N/A'
  },
  roleId: {
    type: String,
    default: 'fullstack',
    trim: true
  },
  jobDescriptionTitle: {
    type: String,
    default: 'Custom Job Description',
    trim: true
  },
  jobDescriptionText: {
    type: String,
    default: ''
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  verdict: {
    type: String,
    required: true
  },
  summary: {
    type: String,
    default: ''
  },
  engine: {
    type: String,
    default: 'Gemini AI'
  },
  presentSkills: [skillItemSchema],
  missingSkills: [skillItemSchema],
  scorecard: mongoose.Schema.Types.Mixed,
  contextLinks: { type: mongoose.Schema.Types.Mixed, select: false },
  breakdown: {
    keywordMatch: { type: Number, default: 0 },
    technicalDepth: { type: Number, default: 0 },
    readabilityScore: { type: Number, default: 0 },
    impactMetrics: { type: Number, default: 0 }
  },
  recommendations: [{ type: String }],
  extractedResumeText: {
    type: String,
    default: ''
  },
  rawExtractedText: {
    type: String,
    default: ''
  },
  extractionStatus: {
    type: String,
    default: 'SUCCESS'
  },
  pageCount: {
    type: Number,
    default: 1
  },
  extractedResumeLength: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for chronological history queries
comparisonSchema.index({ owner: 1, createdAt: -1 });

comparisonSchema.index({ owner: 1, resumeHash: 1 });
comparisonSchema.index({ owner: 1, jdHash: 1 });

export const Comparison = mongoose.model('Comparison', comparisonSchema);
