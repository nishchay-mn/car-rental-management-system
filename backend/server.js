require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { seedDatabase } = require('./utils/seed');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    const { isMemory } = await connectDB();

    // Auto-seed initial data when running with empty DB or in-memory demo mode
    await seedDatabase({ onlyIfEmpty: !isMemory });

    const server = app.listen(PORT, () => {
      console.log(`ApexDrive API server running on http://localhost:${PORT}`);
    });

    process.on('SIGINT', async () => {
      server.close(() => process.exit(0));
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
