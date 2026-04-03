const express = require('express');
const analytics = require('../controllers/analyticsController');

const router = express.Router();

router.get('/queries/tasks-by-user/:userId', analytics.tasksByUser);
router.get('/queries/high-priority', analytics.highPriorityTasks);
router.get('/queries/incomplete', analytics.incompleteTasks);
router.get('/queries/search-keyword', analytics.searchKeyword);
router.get('/queries/sort-by-due-date', analytics.sortByDueDateNearest);
router.get('/queries/overdue-incomplete', analytics.overdueIncomplete);
router.get('/queries/hoc-tap-high', analytics.hocTapHighPriority);
router.get('/queries/tasks-with-category-names', analytics.tasksWithCategoryNames);
router.get('/queries/count-by-status', analytics.countByStatus);
router.get('/queries/top-categories', analytics.topCategories);
router.get('/queries/completion-rate-by-user', analytics.completionRateByUser);
router.get('/queries/tasks-per-month', analytics.tasksPerMonth);
router.get('/queries/completed-after-deadline', analytics.completedAfterDeadline);
router.get('/queries/avg-completion-time', analytics.avgCompletionTime);

module.exports = router;
