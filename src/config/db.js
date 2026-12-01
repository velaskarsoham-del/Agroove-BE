import fs from 'fs';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;
let mongodInstance = null;

export const connectDB = async () => {
  if (isConnected) {
    console.log('[Database] Using existing MongoDB connection.');
    return mongoose.connection;
  }

  const isAtlas = env.MONGO_URI.startsWith('mongodb+srv://');
  const options = {
    autoIndex: true, // Build indexes automatically in dev/testing
    serverSelectionTimeoutMS: isAtlas ? 5000 : 2500,
    socketTimeoutMS: 45000,
  };

  try {
    const conn = await mongoose.connect(env.MONGO_URI, options);
    isConnected = true;
    console.log(`[Database] MongoDB Connected successfully: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.warn(`[Database] Direct connection to ${env.MONGO_URI} failed: ${error.message}`);
    if (env.NODE_ENV === 'production') {
      process.exit(1);
    }

    console.log('[Database] Initializing fallback in-memory MongoDB server for development...');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const cachedDir = path.join(os.homedir(), '.cache', 'mongodb-binaries');
    const cachedBinary = path.join(cachedDir, 'mongod-x64-win32-7.0.24.exe');
    const binaryOptions = fs.existsSync(cachedBinary)
      ? { downloadDir: cachedDir, version: '7.0.24', checkMD5: false }
      : { checkMD5: false };

    mongodInstance = await MongoMemoryServer.create({
      instance: { launchTimeout: 60000 },
      binary: binaryOptions,
    });
    const fallbackUri = mongodInstance.getUri();
    const conn = await mongoose.connect(fallbackUri, { autoIndex: true });
    isConnected = true;
    console.log(`[Database] Connected to In-Memory MongoDB: ${conn.connection.host}`);
    return conn;
  }
};

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.warn('[Database] MongoDB connection lost.');
});

mongoose.connection.on('reconnected', () => {
  isConnected = true;
  console.log('[Database] MongoDB reconnected successfully.');
});

export const closeDB = async () => {
  if (isConnected) {
    await mongoose.connection.close();
    isConnected = false;
  }
  if (mongodInstance) {
    await mongodInstance.stop();
    mongodInstance = null;
  }
  console.log('[Database] MongoDB connection closed gracefully.');
};
