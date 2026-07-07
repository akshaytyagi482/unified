import mongoose from "mongoose";

/**
 * Cached connection helper. Next.js hot-reloads modules in dev, so we memoize
 * the connection on `global` to avoid opening a new socket on every request.
 *
 * IMPORTANT: this returns `null` (instead of throwing) when MONGODB_URI is not
 * set or the DB is unreachable. Callers treat a null connection as "use seed
 * data", which keeps `next build`, `next dev`, and the deployed preview working
 * even with no MongoDB attached.
 */
const MONGODB_URI = process.env.MONGODB_URI;

let cached = global._mongoose;
if (!cached) cached = global._mongoose = { conn: null, promise: null };

export async function connectDB() {
  if (!MONGODB_URI) return null; // no DB configured -> seed-data mode
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 3000,
      })
      .then((m) => m)
      .catch((err) => {
        console.warn(
          "[youtoo] MongoDB unavailable, falling back to seed data:",
          err.message
        );
        cached.promise = null;
        return null;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export function dbReady() {
  return mongoose.connection?.readyState === 1;
}
