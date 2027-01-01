import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalWithMongoose = globalThis as typeof globalThis & {
  _quovraMongoose?: MongooseCache;
};

const cached: MongooseCache = globalWithMongoose._quovraMongoose ?? {
  conn: null,
  promise: null,
};
globalWithMongoose._quovraMongoose = cached;

export async function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.DATABASE_URL;
  if (!uri) {
    throw new Error("DATABASE_URL is not configured.");
  }
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }
  if (!cached.promise) {
    mongoose.set("strictQuery", false);
    cached.promise = mongoose.connect(uri, {
      dbName: process.env.DATABASE_NAME || "quovra",
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
