import mongoose from 'mongoose';

let isMongoConnected = false;

export async function connectDatabase() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/khatabook';

  if (process.env.USE_FILE_DB === 'true') {
    isMongoConnected = false;
    console.log('Storage mode: local JSON file store (USE_FILE_DB=true)');
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2500,
    });
    isMongoConnected = true;
    console.log('Connected to MongoDB');
    return true;
  } catch (err) {
    isMongoConnected = false;
    console.warn(
      `MongoDB not reachable (${err.message}). Using local JSON file store at backend/data/store.json`
    );
    return false;
  }
}

export function isDatabaseConnected() {
  return isMongoConnected && mongoose.connection.readyState === 1;
}
