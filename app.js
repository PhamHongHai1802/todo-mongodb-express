/**
 * To-do List API — Express + MongoDB (users, categories, tasks)
 */
require('dotenv').config();
const express = require('express');
const { connectDB } = require('./config/db');
const { authRequired } = require('./middleware/auth');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const taskRoutes = require('./routes/taskRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'todo-mongodb-express' });
});

app.use('/api/auth', authRoutes);

app.use('/api/users', authRequired, userRoutes);
app.use('/api/categories', authRequired, categoryRoutes);
app.use('/api/tasks', authRequired, taskRoutes);
app.use('/api/analytics', authRequired, analyticsRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: err.message || 'Lỗi server.' });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`API: http://localhost:${PORT}`);
    console.log('  POST /api/auth/register | /api/auth/login');
    console.log('  CRUD /api/users | /api/categories | /api/tasks');
    console.log('  GET  /api/analytics/queries/...');
  });
});
