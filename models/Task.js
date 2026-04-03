const mongoose = require('mongoose');

const TASK_STATUS = ['pending', 'in_progress', 'completed', 'cancelled'];
const TASK_PRIORITY = ['low', 'medium', 'high'];

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    status: {
      type: String,
      enum: TASK_STATUS,
      default: 'pending',
    },
    priority: {
      type: String,
      enum: TASK_PRIORITY,
      default: 'medium',
    },
    dueDate: { type: Date, required: true },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    /** Ghi nhận khi chuyển sang completed — phục vụ thống kê & truy vấn quá hạn */
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

taskSchema.index({ title: 'text', description: 'text' });
taskSchema.index({ createdBy: 1, dueDate: 1 });
taskSchema.index({ status: 1, dueDate: 1 });

module.exports = mongoose.model('Task', taskSchema);
module.exports.TASK_STATUS = TASK_STATUS;
module.exports.TASK_PRIORITY = TASK_PRIORITY;
