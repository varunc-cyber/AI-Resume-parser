import { conversation } from '../controller/agentController.js';
import { randomBytes, createHash } from 'node:crypto';
import { Router } from 'express';
import { ResumeController } from '../controller/resumeController.js';
import { upload, validatePdfMagicBytes } from '../middleware/uploadMiddleware.js';
import { aiUploadLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Store only a digest of the browser's opaque history token.
router.use((req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  let token = req.headers.cookie?.match(/(?:^|;\s*)resumeHistory=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (!token) {
    token = randomBytes(32).toString('hex');
    res.cookie('resumeHistory', token, {
      httpOnly: true, sameSite: 'lax', secure: req.secure,
      path: '/api/resume', maxAge: 365 * 86400000
    });
  }
  req.historyOwner = createHash('sha256').update(token).digest('hex');
  next();
});

// POST /api/resume/compare - Upload resume PDF + Job Description
router.post(
  '/compare',
  aiUploadLimiter,
  upload.single('resume'),
  validatePdfMagicBytes,
  ResumeController.compareResume
);

// POST /api/resume/reanalyze - Re-evaluate extracted resume text against a new role/JD
router.post(
  '/reanalyze',
  aiUploadLimiter,
  ResumeController.reanalyzeResume
);

// GET /api/resume/history - Retrieve saved comparisons from MongoDB
router.get('/history', ResumeController.getHistory);

router.get('/:id/chat', conversation);
router.post('/:id/chat', aiUploadLimiter, conversation);

// GET /api/resume/:id - Get details of specific comparison
router.get('/:id', ResumeController.getComparisonById);

export default router;
