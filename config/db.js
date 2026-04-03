const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/todo_app';
  try {
    await mongoose.connect(uri);
    console.log('MongoDB đã kết nối:', uri);
  } catch (err) {
    console.error('Lỗi kết nối MongoDB:', err.message);
    process.exit(1);
  }
}

module.exports = { connectDB };
