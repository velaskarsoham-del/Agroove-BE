const mongoose = require('mongoose');

let mongodInstance = null;

const connectDB = async () => {
  const primaryUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/agrove';

  try {
    const conn = await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 2500 // Fail fast if local mongo is not running
    });
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (err) {
    console.warn(`[Database] Direct connection to ${primaryUri} failed: ${err.message}`);
    console.log('[Database] Initializing fallback in-memory MongoDB server for development...');

    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongodInstance = await MongoMemoryServer.create();
      const fallbackUri = mongodInstance.getUri();
      const conn = await mongoose.connect(fallbackUri);
      console.log(`[Database] Connected to In-Memory MongoDB: ${conn.connection.host}`);
    } catch (memErr) {
      console.error(`[Database] Critical failure initializing database: ${memErr.message}`);
      process.exit(1);
    }
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    if (mongodInstance) {
      await mongodInstance.stop();
    }
    console.log('[Database] MongoDB connection closed');
  } catch (err) {
    console.error(`[Database] Error during disconnection: ${err.message}`);
  }
};

module.exports = { connectDB, disconnectDB };
