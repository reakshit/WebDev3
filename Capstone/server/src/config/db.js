const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/velora_ecommerce',
  jwtSecret: process.env.JWT_SECRET || 'dev-fallback-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

let cached = global.__veloraMongoose;
if (!cached) {
  cached = global.__veloraMongoose = { conn: null, promise: null, uri: null };
}

async function connectDB(uri = config.mongoUri) {
  mongoose.set('strictQuery', true);

  if (mongoose.connection.readyState === 1 && (!uri || cached.uri === uri)) {
    return mongoose.connection;
  }

  if (!cached.promise || cached.uri !== uri) {
    cached.uri = uri;
    // Small pool & finite timeouts sized for Fluid Compute / serverless reuse
    cached.promise = mongoose
      .connect(uri, {
        maxPoolSize: 5,
        minPoolSize: 0,
        maxIdleTimeMS: 30000,
        connectTimeoutMS: 10000,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 30000,
      })
      .then((m) => m.connection)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = { connectDB, config };
