const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Connects to MongoDB Atlas / local MongoDB via MONGO_URI, or falls back to
 * mongodb-memory-server when USE_MEMORY_DB=true (for local demo and automated tests).
 */
async function connectDB() {
  const useMemory = process.env.USE_MEMORY_DB === 'true';

  if (useMemory) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    console.log('Connected to In-Memory MongoDB instance');
    return { isMemory: true, uri };
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error(
      'MONGO_URI is not defined. Set MONGO_URI (MongoDB Atlas connection string) in environment variables, or set USE_MEMORY_DB=true for in-memory demo mode.'
    );
  }

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB runtime connection error:', err.message);
  });

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });
    console.log(`Connected to MongoDB: ${mongoose.connection.host}`);
    return { isMemory: false, uri };
  } catch (err) {
    console.error(
      'MongoDB connection failed. Verify MONGO_URI credentials and Atlas Network Access (0.0.0.0/0).'
    );
    throw err;
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB, mongoose };
