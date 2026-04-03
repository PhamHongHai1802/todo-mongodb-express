const mongoose = require('mongoose');
const Task = require('../models/Task');
const Category = require('../models/Category');

/** Lấy tất cả task của user A */
async function tasksByUser(req, res) {
  try {
    const userId = req.params.userId || req.query.userId;
    if (!userId) return res.status(400).json({ message: 'Thiếu userId.' });
    const items = await Task.find({ createdBy: new mongoose.Types.ObjectId(userId) })
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email')
      .sort({ dueDate: 1 })
      .lean();
    res.json({ count: items.length, items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Task mức ưu tiên cao */
async function highPriorityTasks(req, res) {
  try {
    const items = await Task.find({ priority: 'high' })
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email')
      .sort({ dueDate: 1 })
      .lean();
    res.json({ count: items.length, items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Task chưa hoàn thành */
async function incompleteTasks(req, res) {
  try {
    const items = await Task.find({ status: { $nin: ['completed', 'cancelled'] } })
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email')
      .sort({ dueDate: 1 })
      .lean();
    res.json({ count: items.length, items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Task chứa từ khóa (text search) */
async function searchKeyword(req, res) {
  try {
    const kw = req.query.q || 'report';
    const items = await Task.find({ $text: { $search: kw } })
      .select({ score: { $meta: 'textScore' } })
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email')
      .sort({ score: { $meta: 'textScore' } })
      .lean();
    res.json({ keyword: kw, count: items.length, items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Sắp xếp theo hạn gần nhất (dueDate tăng dần) */
async function sortByDueDateNearest(req, res) {
  try {
    const items = await Task.find()
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email')
      .sort({ dueDate: 1 })
      .lean();
    res.json({ count: items.length, items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Quá hạn nhưng chưa hoàn thành */
async function overdueIncomplete(req, res) {
  try {
    const now = new Date();
    const items = await Task.find({
      dueDate: { $lt: now },
      status: { $nin: ['completed', 'cancelled'] },
    })
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email')
      .sort({ dueDate: 1 })
      .lean();
    res.json({ count: items.length, items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Category tên "Học tập" + priority high */
async function hocTapHighPriority(req, res) {
  try {
    const cat = await Category.findOne({
      name: { $regex: /^Học tập$/i },
    }).lean();
    if (!cat) {
      return res.json({
        message: 'Chưa có category "Học tập". Tạo category trước.',
        count: 0,
        items: [],
      });
    }
    const items = await Task.find({
      category: cat._id,
      priority: 'high',
    })
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email')
      .sort({ dueDate: 1 })
      .lean();
    res.json({ category: cat.name, count: items.length, items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Task kèm tên category ($lookup) */
async function tasksWithCategoryNames(req, res) {
  try {
    const pipeline = [
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: '$cat' },
      {
        $project: {
          title: 1,
          description: 1,
          status: 1,
          priority: 1,
          dueDate: 1,
          createdAt: 1,
          updatedAt: 1,
          categoryName: '$cat.name',
          categoryId: '$cat._id',
          createdBy: 1,
        },
      },
      { $sort: { dueDate: 1 } },
    ];
    const items = await Task.aggregate(pipeline);
    res.json({ count: items.length, items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Thống kê số task theo trạng thái */
async function countByStatus(req, res) {
  try {
    const rows = await Task.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Top 3 category có nhiều task nhất */
async function topCategories(req, res) {
  try {
    const rows = await Task.aggregate([
      { $group: { _id: '$category', taskCount: { $sum: 1 } } },
      { $sort: { taskCount: -1 } },
      { $limit: 3 },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
      {
        $project: {
          categoryName: '$category.name',
          categoryId: '$_id',
          taskCount: 1,
        },
      },
    ]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Tỷ lệ hoàn thành task theo user */
async function completionRateByUser(req, res) {
  try {
    const rows = await Task.aggregate([
      {
        $group: {
          _id: '$createdBy',
          total: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          userId: '$_id',
          fullName: '$user.fullName',
          email: '$user.email',
          total: 1,
          completed: 1,
          completionRate: {
            $cond: [
              { $eq: ['$total', 0] },
              0,
              { $round: [{ $multiply: [{ $divide: ['$completed', '$total'] }, 100] }, 2] },
            ],
          },
        },
      },
      { $sort: { completionRate: -1 } },
    ]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Số task tạo theo từng tháng (nhiều nhất) */
async function tasksPerMonth(req, res) {
  try {
    const rows = await Task.aggregate([
      {
        $group: {
          _id: {
            y: { $year: '$createdAt' },
            m: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      {
        $project: {
          _id: 0,
          year: '$_id.y',
          month: '$_id.m',
          taskCount: '$count',
        },
      },
    ]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Task hoàn thành sau deadline (completedAt > dueDate) */
async function completedAfterDeadline(req, res) {
  try {
    const items = await Task.find({
      status: 'completed',
      completedAt: { $ne: null },
      $expr: { $gt: ['$completedAt', '$dueDate'] },
    })
      .populate('category', 'name slug')
      .populate('createdBy', 'fullName email')
      .sort({ dueDate: 1 })
      .lean();
    res.json({ count: items.length, items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** Thời gian trung bình hoàn thành (ms) — từ createdAt đến completedAt */
async function avgCompletionTime(req, res) {
  try {
    const rows = await Task.aggregate([
      { $match: { status: 'completed', completedAt: { $ne: null } } },
      {
        $project: {
          durationMs: { $subtract: ['$completedAt', '$createdAt'] },
        },
      },
      {
        $group: {
          _id: null,
          avgMs: { $avg: '$durationMs' },
          count: { $sum: 1 },
        },
      },
    ]);
    if (!rows.length) {
      return res.json({
        count: 0,
        avgMs: null,
        avgHours: null,
        message: 'Chưa có task completed với completedAt.',
      });
    }
    const avgMs = rows[0].avgMs;
    res.json({
      count: rows[0].count,
      avgMs: Math.round(avgMs),
      avgHours: Math.round((avgMs / 3600000) * 100) / 100,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = {
  tasksByUser,
  highPriorityTasks,
  incompleteTasks,
  searchKeyword,
  sortByDueDateNearest,
  overdueIncomplete,
  hocTapHighPriority,
  tasksWithCategoryNames,
  countByStatus,
  topCategories,
  completionRateByUser,
  tasksPerMonth,
  completedAfterDeadline,
  avgCompletionTime,
};
