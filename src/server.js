import app from './app.js';
import { env } from './config/env.js';
import { connectDB, closeDB } from './config/db.js';
import { autoSeedIfEmpty } from './seeds/autoSeed.js';

let server;

// Graceful shutdown handler
const gracefulShutdown = async (signal) => {
  console.log(`\n[Server] Received ${signal}. Commencing graceful shutdown...`);
  if (server) {
    server.close(async () => {
      console.log('[Server] HTTP server closed.');
      await closeDB();
      console.log('[Server] Process exiting cleanly.');
      process.exit(0);
    });
  } else {
    await closeDB();
    process.exit(0);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Unhandled Rejection at Promise]', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]', err);
  process.exit(1);
});

// Start Server
const startServer = async () => {
  try {
    await connectDB();
    if (env.NODE_ENV !== 'test' && env.NODE_ENV !== 'production') {
      await autoSeedIfEmpty();
    }
    server = app.listen(env.PORT, () => {
      console.log('====================================================');
      console.log(`🌾 Agrove Backend Server running on port ${env.PORT}`);
      console.log(`📡 Environment: ${env.NODE_ENV}`);
      console.log(`🔗 Base URL: http://localhost:${env.PORT}${env.API_PREFIX}`);
      console.log(`📋 Health Check: http://localhost:${env.PORT}/health`);
      console.log('====================================================');
    });
  } catch (err) {
    console.error(`[Fatal Error] Could not start server: ${err.message}`);
    process.exit(1);
  }
};

startServer();
