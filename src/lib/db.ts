import mongoose from "mongoose";
const MONGODB_URI = process.env.MONGODB_URI!;
if (!MONGODB_URI) {
  throw new Error("Please define MONGODB_URI in .env.local");
}
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}
const globalForMongoose = globalThis as unknown as {
  mongoose?: MongooseCache;
};
const cached: MongooseCache = globalForMongoose.mongoose ?? {
  conn: null,
  promise: null,
};
if (!globalForMongoose.mongoose) {
  globalForMongoose.mongoose = cached;
}
export async function connectDB(): Promise<typeof mongoose>{
  if (cached.conn) return cached.conn;
  if (!cached.promise){
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
    });
  }
  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
  return cached.conn;
}