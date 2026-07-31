const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to ${process.env.MONGODB_URI}: ${error.message}`);
    console.log('Attempting to start MongoDB Memory Server...');
    
    try {
      const mongoServer = await MongoMemoryServer.create();
      const mongoUri = mongoServer.getUri();
      const conn = await mongoose.connect(mongoUri);
      console.log(`MongoDB Memory Server Connected: ${conn.connection.host}`);
    } catch (memError) {
      console.error(`Error starting MongoDB Memory Server: ${memError.message}`);
      process.exit(1);
    }
  }
};

module.exports = connectDB;
