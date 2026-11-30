const app = require('../backend/app');
const { connectDB, mongoose } = require('../backend/config/db');
const { seedDatabase } = require('../backend/utils/seed');

let initPromise = null;

async function ensureInitialized() {
  if (mongoose.connection.readyState === 1 && initPromise) {
    return initPromise;
  }

  if (!initPromise) {
    initPromise = (async () => {
      const { isMemory } = await connectDB();
      await seedDatabase({ onlyIfEmpty: !isMemory });
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }

  return initPromise;
}

module.exports = async (req, res) => {
  try {
    await ensureInitialized();
    return app(req, res);
  } catch (err) {
    console.error('Serverless initialization error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Database initialization failed. Check MONGO_URI and Atlas Network Access (0.0.0.0/0).',
    });
  }
};
