import { rateLimit } from 'express-rate-limit';

/**
 * Rate limiter for expensive AI analysis and PDF upload endpoints
 */
export const aiUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many resume analysis requests from this IP. Please wait a few minutes and try again.'
  }
});

/**
 * General API rate limiter
 */
export const apiGeneralLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 150,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many API requests from this IP. Please try again later.'
  }
});
