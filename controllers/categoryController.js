const Category = require('../models/Category');

function slugify(name) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

async function list(req, res) {
  try {
    const filter = {};
    if (req.query.createdBy) filter.createdBy = req.query.createdBy;
    const categories = await Category.find(filter).sort({ name: 1 });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function getOne(req, res) {
  try {
    const c = await Category.findById(req.params.id);
    if (!c) return res.status(404).json({ message: 'Không tìm thấy category.' });
    res.json(c);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function create(req, res) {
  try {
    const { name, createdBy } = req.body;
    if (!name) return res.status(400).json({ message: 'Thiếu name.' });
    const owner = createdBy || req.userId;
    const slug = slugify(name);
    const category = await Category.create({
      name: name.trim(),
      slug,
      createdBy: owner,
    });
    res.status(201).json(category);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Đã có category cùng tên cho user này.' });
    }
    res.status(500).json({ message: err.message });
  }
}

async function update(req, res) {
  try {
    const { name } = req.body;
    const c = await Category.findById(req.params.id);
    if (!c) return res.status(404).json({ message: 'Không tìm thấy category.' });
    if (name) {
      c.name = name.trim();
      c.slug = slugify(name);
    }
    await c.save();
    res.json(c);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Trùng tên category.' });
    }
    res.status(500).json({ message: err.message });
  }
}

async function remove(req, res) {
  try {
    const Task = require('../models/Task');
    const count = await Task.countDocuments({ category: req.params.id });
    if (count > 0) {
      return res.status(400).json({
        message: `Không thể xóa: còn ${count} task thuộc category này.`,
      });
    }
    const c = await Category.findByIdAndDelete(req.params.id);
    if (!c) return res.status(404).json({ message: 'Không tìm thấy category.' });
    res.json({ message: 'Đã xóa category.', id: c._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { list, getOne, create, update, remove };
