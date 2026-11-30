const app = require('./app');
const { connectDB, mongoose } = require('./config/db');
const { seedDatabase } = require('./utils/seed');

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
    console.error('Vercel backend initialization error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Database initialization failed. Check MONGO_URI and Atlas Network Access (0.0.0.0/0).',
    });
  }
};
