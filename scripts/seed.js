/**
 * Chạy: node scripts/seed.js
 * Cần MongoDB và biến MONGODB_URI (hoặc mặc định localhost)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Category = require('../models/Category');
const Task = require('../models/Task');

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/todo_app';

async function run() {
  await mongoose.connect(uri);
  await Task.deleteMany({});
  await Category.deleteMany({});
  await User.deleteMany({});

  const pass = await bcrypt.hash('123456', 10);
  const userA = await User.create({
    fullName: 'User A',
    email: 'usera@test.com',
    passwordHash: pass,
  });
  const userB = await User.create({
    fullName: 'User B',
    email: 'userb@test.com',
    passwordHash: pass,
  });

  const catHocTap = await Category.create({
    name: 'Học tập',
    slug: 'hoc-tap',
    createdBy: userA._id,
  });
  const catWork = await Category.create({
    name: 'Công việc',
    slug: 'cong-viec',
    createdBy: userA._id,
  });

  const past = new Date(Date.now() - 86400000 * 2);
  const soon = new Date(Date.now() + 86400000);
  const dueOld = new Date(Date.now() - 86400000 * 3);
  const completedLate = new Date(Date.now() - 86400000);

  await Task.create({
    title: 'Write monthly report',
    description: 'Finish the Q1 report document',
    status: 'pending',
    priority: 'high',
    dueDate: soon,
    category: catHocTap._id,
    createdBy: userA._id,
  });
  await Task.create({
    title: 'Đọc sách',
    description: 'Không có report',
    status: 'in_progress',
    priority: 'high',
    dueDate: past,
    category: catHocTap._id,
    createdBy: userA._id,
  });
  await Task.create({
    title: 'Hoàn thành trễ hạn',
    description: 'Ví dụ completed sau deadline',
    status: 'completed',
    priority: 'medium',
    dueDate: dueOld,
    completedAt: completedLate,
    category: catWork._id,
    createdBy: userB._id,
  });

  console.log('Seed xong. usera@test.com / 123456, userb@test.com / 123456');
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
