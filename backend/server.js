import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { connectDB, localMongo } from './config/db.js';
import apiRoutes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiGeneralLimiter } from './middleware/rateLimiter.js';

const app = express();
const PORT = env.port;

// Trust first proxy (needed for accurate rate-limiting behind Vercel/reverse proxies)
if (process.env.VERCEL) app.set('trust proxy', 1);

// Connect to MongoDB
await connectDB();

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// Strict environment-based CORS allowlist
app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser / same-origin requests without Origin header (e.g., curl, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.replace(/\/+$/, '');
    if (env.allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    if (env.nodeEnv !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalizedOrigin)) {
      return callback(null, true);
    }

    const corsError = new Error(`CORS policy: Origin "${origin}" is not allowed.`);
    corsError.status = 403;
    return callback(corsError, false);
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Simple request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[API] ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// Root welcome route
app.get('/', (req, res) => {
  res.json({
    name: 'AI Resume Parser Backend API',
    version: '1.0.0',
    documentation: '/api/health',
    endpoints: {
      compare: 'POST /api/resume/compare (multipart: resume PDF + jobDescription)',
      reanalyze: 'POST /api/resume/reanalyze (re-evaluate existing resume text against role/JD)',
      history: 'GET /api/resume/history',
      health: 'GET /api/health'
    }
  });
});

// General rate limiter and central API routes under /api
app.use('/api', apiGeneralLimiter, apiRoutes);

// Global Error Handler
app.use(errorHandler);

// Start HTTP Server (Only in local development / standalone mode, not on Vercel Serverless)
if (!process.env.VERCEL) {
  app.listen(PORT, localMongo ? '127.0.0.1' : undefined, () => {
    console.log(`=============================================`);
    console.log(`🚀 AI Resume Parser Express Server is running!`);
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log(`📡 Endpoints:`);
    console.log(`   - POST /api/resume/compare (Resume PDF + JD)`);
    console.log(`   - POST /api/resume/reanalyze (Re-analyze stored/extracted text)`);
    console.log(`   - GET  /api/resume/history`);
    console.log(`   - GET  /api/health`);
    console.log(`=============================================`);
  });
}

export default app;
