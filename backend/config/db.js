const mongoose = require('mongoose');
const { mongodbUri, nodeEnv } = require('./env');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(mongodbUri);
    console.log(`MongoDB Atlas connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => {
  if (nodeEnv !== 'test') {
    console.warn('MongoDB disconnected');
  }
});

module.exports = connectDB;
