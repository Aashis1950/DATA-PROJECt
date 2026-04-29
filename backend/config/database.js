const mongoose = require('mongoose');

/**
 * DATABASE CONFIGURATION
 * Connects to local MongoDB using Mongoose.
 * MongoDB database used in this project: doctorDB
 * Connection string: mongodb://127.0.0.1:27017/doctorDB
 */
const connectDB = async () => {
  try {
    const mongoURI = 'mongodb://127.0.0.1:27017/doctorDB';

    // MONGODB CONCEPT: Database connection through Mongoose ODM.
    await mongoose.connect(mongoURI);

    console.log('[OK] MongoDB Connected Successfully');
    console.log('Mongo Connected to:', mongoose.connection.host, mongoose.connection.name);
    console.log(`  Database: ${mongoose.connection.name}`);
    console.log(`  URI: ${mongoURI}`);

    return mongoose.connection;
  } catch (error) {
    console.error('[ERROR] MongoDB Connection Error:', error.message);
    process.exit(1);
  }
};

mongoose.connection.on('connected', () => {
  console.log('Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('Mongoose disconnected from MongoDB');
});

module.exports = connectDB;
