const mongoose = require('mongoose');
const dns = require('dns');

const googleDns = new dns.Resolver();
googleDns.setServers(['8.8.8.8', '8.8.4.4']);
dns.setServers(['8.8.8.8', '8.8.4.4']);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/advisorDB', {
      serverSelectionTimeoutMS: 15000,
      heartbeatFrequencyMS: 30000,
    });
    
    console.log('MongoDB Connected: ' + conn.connection.host);
    console.log('Database: ' + conn.connection.name);
    
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected');
    });
    
    return conn;
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
