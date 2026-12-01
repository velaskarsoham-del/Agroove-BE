import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;
let mongodInstance = null;

export const connectDB = async () => {
  if (isConnected) {
    console.log('[Database] Using existing MongoDB connection.');
    return mongoose.connection;
  }

  const options = {
    autoIndex: true, // Build indexes automatically in dev/testing
    serverSelectionTimeoutMS: 2500,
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
    mongodInstance = await MongoMemoryServer.create({
      instance: { launchTimeout: 60000 },
      binary: { checkMD5: false },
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
