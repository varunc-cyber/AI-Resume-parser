import { parseProfiles } from './profileService.js';
import mongoose from 'mongoose';
import { Comparison } from '../models/Comparison.js';
import { isDbConnected } from '../config/db.js';
import { analyzeProfiles } from './scoring.js';
import { extractResumeTextFromPdf, PDF_EXTRACTION_STATUS } from './pdfExtractorService.js';
import { catalog } from '../catalog.js';

async function runAnalysisAndPersist({
  owner,
  resumeText,
  rawText = '',
  extractionStatus = PDF_EXTRACTION_STATUS.SUCCESS,
  pageCount = 1,
  fileName = 'Resume.pdf',
  fileSize = 'N/A',
  jobDescriptionText = '',
  roleId = 'fullstack',
  jobDescriptionTitle = ''
}) {
  if (typeof jobDescriptionText !== 'string' || typeof roleId !== 'string' ||
      typeof jobDescriptionTitle !== 'string' || (jobDescriptionText.trim() && jobDescriptionText.trim().length <= 15)) {
    throw Object.assign(new Error('Provide a job description longer than 15 characters or use a role preset.'), { status: 400 });
  }
  if (jobDescriptionText.length > 16000 || resumeText.length > 80000 || jobDescriptionTitle.length > 300) {
    throw Object.assign(new Error('Shorten the resume to 80,000 characters and job description to 16,000 characters.'), {status:413});
  }
  const custom = Boolean(jobDescriptionText.trim());
  if (!custom && !Object.hasOwn(catalog,roleId)) {
    throw Object.assign(new Error('Choose a role preset or provide a job description.'), { status: 400 });
  }
  const preset = custom ? null : catalog[roleId];
  const profiles = await parseProfiles(owner, resumeText, jobDescriptionText, preset);
  const { resumeProfile, jdProfile } = profiles;
  const title = preset?.name || jobDescriptionTitle || jdProfile.title || 'Custom Job Description';
  const { result: comparisonResult, links } = await analyzeProfiles(owner, profiles);

  console.log(`[ResumeService] Resume successfully analyzed with ${comparisonResult.engine}!`);

  const fullResult = {
    ...comparisonResult,
    resumeProfile,
    jdProfile,
    fileName,
    fileSize,
    roleId,
    jobDescriptionTitle: title,
    jobDescriptionText,
    extractedResumeText: resumeText,
    extractedResumeLength: resumeText.length,
    extractionStatus,
    pageCount,
    savedToDb: false
  };

  // Persist to MongoDB only if connected; never pretend persistence succeeded when offline
  if (isDbConnected()) {
    try {
      const savedDoc = await Comparison.create({
        ...profiles,
        owner,
        fileName,
        fileSize,
        roleId,
        jobDescriptionTitle: title,
        jobDescriptionText,
        score: comparisonResult.score,
        verdict: comparisonResult.verdict,
        summary: comparisonResult.summary || '',
        engine: comparisonResult.engine || 'Gemini AI',
        presentSkills: comparisonResult.presentSkills,
        missingSkills: comparisonResult.missingSkills,
        scorecard: comparisonResult.scorecard,
        contextLinks: links,
        recommendations: comparisonResult.recommendations,
        extractedResumeText: resumeText,
        rawExtractedText: rawText,
        extractionStatus,
        pageCount,
        extractedResumeLength: resumeText.length
      });

      fullResult.id = savedDoc._id;
      fullResult._id = savedDoc._id;
      fullResult.savedToDb = true;
      fullResult.createdAt = savedDoc.createdAt;
    } catch (dbErr) {
      console.warn('[MongoDB Save Error] Could not save comparison record:', dbErr.name);
    }
  }

  return fullResult;
}

export class ResumeService {
  /**
   * Compares an uploaded resume PDF against a Job Description or role benchmark
   */
  static async compareResumeAndJd({
    owner,
    fileBuffer,
    fileName = 'Resume.pdf',
    fileSize = 'N/A',
    jobDescriptionText = '',
    roleId = 'fullstack',
    jobDescriptionTitle = ''
  }) {
    if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
      const err = new Error('A valid PDF file buffer is required for resume comparison.');
      err.status = 400;
      throw err;
    }

    // 1. Extract and validate text from the uploaded PDF
    const extraction = await extractResumeTextFromPdf(fileBuffer);
    if (extraction.status !== PDF_EXTRACTION_STATUS.SUCCESS) {
      const err = new Error(extraction.errorMessage || 'Failed to extract readable text from PDF.');
      err.status = 422;
      err.code = extraction.status;
      throw err;
    }

    // 2. Analyze via Gemini AI and persist if MongoDB is connected
    return runAnalysisAndPersist({
      owner,
      resumeText: extraction.text,
      rawText: extraction.rawText,
      extractionStatus: extraction.status,
      pageCount: extraction.pageCount,
      fileName,
      fileSize,
      jobDescriptionText,
      roleId,
      jobDescriptionTitle
    });
  }

  /**
   * Re-analyzes previously extracted resume text against a different preset role or custom JD
   */
  static async reanalyzeResumeText({
    owner,
    resumeText,
    comparisonId,
    fileName = 'Resume.pdf',
    fileSize = 'N/A',
    jobDescriptionText = '',
    roleId = 'fullstack',
    jobDescriptionTitle = ''
  }) {
    let textToAnalyze = typeof resumeText === 'string' ? resumeText.trim() : '';
    let resolvedFileName = fileName;
    let resolvedFileSize = fileSize;
    let rawText = '';
    let pageCount = 1;
    let extractionStatus = PDF_EXTRACTION_STATUS.SUCCESS;

    if (!textToAnalyze && comparisonId) {
      const existing = await ResumeService.getComparisonById(owner, comparisonId);
      if (existing) {
        textToAnalyze = existing.extractedResumeText || '';
        rawText = existing.rawExtractedText || '';
        resolvedFileName = existing.fileName || resolvedFileName;
        resolvedFileSize = existing.fileSize || resolvedFileSize;
        pageCount = existing.pageCount || 1;
        extractionStatus = existing.extractionStatus || PDF_EXTRACTION_STATUS.SUCCESS;
      }
    }

    if (!textToAnalyze || textToAnalyze.length < 30) {
      const err = new Error('Sufficient resume text is required for re-analysis. Please re-upload your PDF resume.');
      err.status = 400;
      throw err;
    }

    return runAnalysisAndPersist({
      owner,
      resumeText: textToAnalyze,
      rawText,
      extractionStatus,
      pageCount,
      fileName: resolvedFileName,
      fileSize: resolvedFileSize,
      jobDescriptionText,
      roleId,
      jobDescriptionTitle
    });
  }

  /**
   * Retrieves recent comparison history from MongoDB
   */
  static async getRecentComparisons(owner, limit = 20) {
    if (!owner || !isDbConnected()) {
      return [];
    }
    const safeLimit = Math.max(1, Math.min(100, Number(limit) || 20));
    return Comparison.find({ owner })
      .select('fileName score jobDescriptionTitle createdAt')
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .lean();
  }

  /**
   * Retrieves a specific comparison by MongoDB ObjectId
   */
  static async getComparisonById(owner, id) {
    if (!mongoose.isValidObjectId(id)) {
      const err = new Error(`Invalid comparison ID format: "${id}".`);
      err.status = 400;
      throw err;
    }
    if (!owner || !isDbConnected()) {
      return null;
    }
    return Comparison.findOne({ _id: id, owner }).lean();
  }
}
