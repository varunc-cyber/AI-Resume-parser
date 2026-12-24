import mongoose from 'mongoose';
import { env } from './env.js';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const localMongo = env.nodeEnv === 'development' && !process.env.VERCEL &&
  process.env.LOCAL_MONGO === 'true';

export async function connectDB() {
  if (isDbConnected()) return;
  let uri = env.mongoUri;
  try {
    if (localMongo) {
      const { MongoMemoryServer } = await import('mongodb-memory-server-core');
      const dbPath = fileURLToPath(new URL('../.mongo-data/', import.meta.url));
      await mkdir(dbPath, { recursive: true });
      const server = await MongoMemoryServer.create({
        binary: { version: '7.0.24' },
        instance: { dbPath, storageEngine: 'wiredTiger', ip: '127.0.0.1' }
      });
      uri = server.getUri('ai-resume-parser');
      const shutdown = async () => {
        await mongoose.disconnect();
        await server.stop({ doCleanup: false });
        process.exit(0);
      };
      process.once('SIGTERM', shutdown);
      process.once('SIGINT', shutdown);
    }
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000, connectTimeoutMS: 5000 });
    console.log(localMongo ? '[MongoDB] Local disk storage connected.' : '[MongoDB] Connected.');
  } catch (error) {
    console.warn('[MongoDB] History unavailable.', error.code === 'ENOTFOUND'
      ? 'Check the Atlas hostname in MONGODB_URI.'
      : error.code || error.name);
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
