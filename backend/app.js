const path = require('path');
const fs = require('fs');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const carRoutes = require('./routes/carRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const userRoutes = require('./routes/userRoutes');
const contactRoutes = require('./routes/contactRoutes');
const adminRoutes = require('./routes/adminRoutes');
const driverRoutes = require('./routes/driverRoutes');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { uploadDir } = require('./middleware/upload');
const { connectDB } = require('./config/db');
const { seedDatabase } = require('./utils/seed');

let vercelInitPromise = null;

async function ensureVercelDb() {
  if (mongoose.connection.readyState === 1 && vercelInitPromise) {
    return vercelInitPromise;
  }
  if (!vercelInitPromise) {
    vercelInitPromise = (async () => {
      const { isMemory } = await connectDB();
      await seedDatabase({ onlyIfEmpty: !isMemory });
    })().catch((err) => {
      vercelInitPromise = null;
      throw err;
    });
  }
  return vercelInitPromise;
}

const app = express();

// Trust first proxy (required on Render/cloud load balancers for rate limiting & IP detection)
app.set('trust proxy', 1);

// Security & HTTP headers (configured to allow Google Fonts, external car images, and OpenStreetMap embed)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'http:'],
        frameSrc: ["'self'", 'https://www.openstreetmap.org'],
        connectSrc: ["'self'", 'https:', 'http:'],
      },
    },
  })
);

const allowedOrigins = [
  ...(process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  ...(process.env.RENDER_EXTERNAL_URL ? [process.env.RENDER_EXTERNAL_URL.trim()] : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Serve uploaded vehicle images
app.use('/uploads', express.static(uploadDir));

// Rate limit API traffic
app.use('/api', apiLimiter);

// Health check (also verifies database readiness state without exposing credentials)
function classifyDbError(err) {
  if (!err) return null;
  const msg = String(err.message || '');
  if (msg.includes('MONGO_URI is not defined')) return 'missing_mongo_uri';
  if (msg.includes('Cannot find module') && msg.includes('mongodb-memory-server')) return 'use_memory_db_enabled_in_prod';
  if (msg.toLowerCase().includes('authentication failed') || msg.toLowerCase().includes('bad auth')) return 'atlas_auth_failed';
  if (msg.includes('Invalid scheme') || msg.includes('URI')) return 'invalid_mongo_uri_format';
  if (err.name === 'MongooseServerSelectionError' || msg.includes('Server selection timed out')) return 'atlas_network_or_dns_timeout';
  return err.name || 'connection_error';
}

app.get('/api/health', async (_req, res) => {
  let dbErrorType = null;
  if (process.env.VERCEL && mongoose.connection.readyState !== 1) {
    try {
      await ensureVercelDb();
    } catch (err) {
      dbErrorType = classifyDbError(err);
    }
  }

  const readyStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const dbState = readyStates[mongoose.connection.readyState] || 'disconnected';
  const dbReady = mongoose.connection.readyState === 1;

  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    status: dbReady ? 'ok' : 'degraded',
    service: 'ApexDrive Car Rental API',
    database: dbState,
    ...(dbErrorType ? { dbErrorType } : {}),
    hasMongoUri: Boolean(process.env.MONGO_URI),
    useMemoryDb: process.env.USE_MEMORY_DB === 'true',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// Ensure serverless database connection before API routes on Vercel
if (process.env.VERCEL) {
  app.use('/api', async (_req, res, next) => {
    try {
      await ensureVercelDb();
      return next();
    } catch (err) {
      return res.status(503).json({
        success: false,
        message: 'Database connection unavailable. Check MONGO_URI and Atlas IP allowlist (0.0.0.0/0).',
      });
    }
  });
}

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/cars', carRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/users', userRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/driver', driverRoutes);

// Serve built frontend bundle on the same origin when available (single-service Render/local prod mode; Vercel CDN serves frontend/dist directly)
const frontendDistDir = path.join(__dirname, '..', 'frontend', 'dist');
if (!process.env.VERCEL && process.env.NODE_ENV !== 'test' && fs.existsSync(frontendDistDir)) {
  app.use(
    express.static(frontendDistDir, {
      maxAge: '1d',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    return res.sendFile(path.join(frontendDistDir, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
