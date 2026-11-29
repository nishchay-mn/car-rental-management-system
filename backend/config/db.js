const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Connects to MongoDB using MONGO_URI, or falls back to mongodb-memory-server
 * when USE_MEMORY_DB=true (for local demo and automated tests).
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
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  await mongoose.connect(uri);
  console.log(`Connected to MongoDB: ${mongoose.connection.host}`);
  return { isMemory: false, uri };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
