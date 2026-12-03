import mongoose from "mongoose";
import { env } from "./env.js";

/**
 * Establishes a MongoDB connection using Mongoose.
 * Uses explicit timeouts so startup fails fast if MongoDB is unreachable.
 *
 * @param {string} [uri=env.mongoUri]
 * @returns {Promise<typeof mongoose>}
 */
export async function connectDb(uri = env.mongoUri) {
  mongoose.set("strictQuery", true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 20,
  });

  return mongoose;
}

/**
 * Closes the active Mongoose connection cleanly during graceful shutdown or CLI scripts.
 */
export async function disconnectDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
