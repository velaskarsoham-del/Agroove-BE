require('dotenv').config();
const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const { autoSeedIfEmpty } = require('./seeds/autoSeed');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Connect to Database (with fallback in-memory server if local Mongo is unavailable)
  await connectDB();

  // Populate sample demo records if empty
  await autoSeedIfEmpty();

  const server = app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🌱 Agrove Backend API running in ${process.env.NODE_ENV || 'development'} mode`);
    console.log(`🚀 Server listening on http://localhost:${PORT}`);
    console.log(`📋 Health Check: http://localhost:${PORT}/api/health`);
    console.log(`=======================================================`);
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (err) => {
    console.error(`[UnhandledRejection] ${err.message}`);
    server.close(() => process.exit(1));
  });

  // Handle termination signals gracefully
  const shutdown = async () => {
    console.log('\n[Shutdown] Shutting down server gracefully...');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startServer();
