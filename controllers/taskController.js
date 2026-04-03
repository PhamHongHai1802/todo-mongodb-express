const mongoose = require('mongoose');
const Task = require('../models/Task');
const Category = require('../models/Category');

function applyCompletedAt(body, existing) {
  const next = { ...body };
  const status = next.status !== undefined ? next.status : existing?.status;
  if (status === 'completed') {
    if (!existing?.completedAt && next.completedAt === undefined) {
      next.completedAt = new Date();
    }
  } else if (status && status !== 'completed') {
    next.completedAt = null;
  }
  return next;
}

async function list(req, res) {
  try {
    const {
      createdBy,
      category,
      status,
      priority,
      q,
      search,
      sortBy = 'dueDate',
      order = 'asc',
      incomplete,
      overdue,
      keyword,
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};
    if (createdBy) filter.createdBy = new mongoose.Types.ObjectId(createdBy);
    if (category) filter.category = new mongoose.Types.ObjectId(category);
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const kw = q || search || keyword;
    if (kw) {
      filter.$text = { $search: kw };
    }

    if (incomplete === 'true' || incomplete === '1') {
      filter.status = { $nin: ['completed', 'cancelled'] };
    }

    const now = new Date();
    if (overdue === 'true' || overdue === '1') {
      filter.dueDate = { $lt: now };
      filter.status = { $nin: ['completed', 'cancelled'] };
    }

    const sortField = ['dueDate', 'createdAt', 'updatedAt', 'priority', 'title'].includes(sortBy)
      ? sortBy
      : 'dueDate';
    const sortDir = order === 'desc' ? -1 : 1;
    let sort = { [sortField]: sortDir };
    if (sortField === 'priority') {
      sort = { priority: sortDir };
    }

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(100, parseInt(limit, 10) || 50);
    const lim = Math.min(100, parseInt(limit, 10) || 50);

    let qbuilder = Task.find(filter)
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email');

    if (kw) {
      qbuilder = qbuilder.select({ score: { $meta: 'textScore' } });
    }

    const finalSort = kw && !req.query.sortBy ? { score: { $meta: 'textScore' } } : sort;
    qbuilder = qbuilder.sort(finalSort).skip(skip).limit(lim);

    const [items, total] = await Promise.all([qbuilder.lean(), Task.countDocuments(filter)]);

    res.json({ total, page: parseInt(page, 10) || 1, limit: lim, items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function getOne(req, res) {
  try {
    const task = await Task.findById(req.params.id)
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email');
    if (!task) return res.status(404).json({ message: 'Không tìm thấy task.' });
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function create(req, res) {
  try {
    const { title, description, status, priority, dueDate, category, createdBy } = req.body;
    if (!title || !dueDate || !category) {
      return res.status(400).json({ message: 'Thiếu title, dueDate hoặc category.' });
    }
    const cat = await Category.findById(category);
    if (!cat) return res.status(400).json({ message: 'Category không tồn tại.' });

    const owner = createdBy || req.userId;
    const payload = {
      title,
      description: description ?? '',
      status: status || 'pending',
      priority: priority || 'medium',
      dueDate: new Date(dueDate),
      category,
      createdBy: owner,
    };
    if (payload.status === 'completed') payload.completedAt = new Date();

    const task = await Task.create(payload);
    const full = await Task.findById(task._id)
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email');
    res.status(201).json(full);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function update(req, res) {
  try {
    const existing = await Task.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Không tìm thấy task.' });

    let body = applyCompletedAt(req.body, existing);
    if (body.dueDate) body.dueDate = new Date(body.dueDate);
    if (body.category) {
      const cat = await Category.findById(body.category);
      if (!cat) return res.status(400).json({ message: 'Category không tồn tại.' });
    }

    const task = await Task.findByIdAndUpdate(req.params.id, { $set: body }, { new: true })
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email');
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function remove(req, res) {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: 'Không tìm thấy task.' });
    res.json({ message: 'Đã xóa task.', id: task._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { list, getOne, create, update, remove, applyCompletedAt };
