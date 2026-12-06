const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const { connectDB, config } = require('./config/db');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = new Set(
  String(config.clientUrl || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      if (process.env.VERCEL && /^https:\/\/[a-zA-Z0-9-]+\.vercel\.app$/.test(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

if (config.nodeEnv === 'development') {
  app.use(morgan('dev'));
}

app.use(
  '/api/auth',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { success: false, message: 'Too many auth requests. Please try again later.' },
  })
);

// Ensure MongoDB connection is active across Fluid Compute / serverless cold starts
app.use('/api', async (req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  try {
    await connectDB(process.env.MONGO_URI || config.mongoUri);
    return next();
  } catch (err) {
    return next(err);
  }
});

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
