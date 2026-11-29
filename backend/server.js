require('dotenv').config();
const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./utils/seed');

const PORT = Number(process.env.PORT) || 5000;
const HOST = '0.0.0.0';

async function startServer() {
  try {
    const { isMemory } = await connectDB();

    // Auto-seed initial data when running with empty DB or in-memory demo mode
    await seedDatabase({ onlyIfEmpty: !isMemory });

    const server = app.listen(PORT, HOST, () => {
      console.log(`ApexDrive server running on http://${HOST}:${PORT} (${process.env.NODE_ENV || 'development'})`);
    });

    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Closing HTTP server and database connection...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
