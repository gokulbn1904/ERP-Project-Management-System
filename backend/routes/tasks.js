const express = require('express');
const router = express.Router();
const { getTasks, getTask, createTask, updateTask, deleteTask, addComment, logTime } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.route('/')
  .get(protect, getTasks)
  .post(protect, roleCheck('admin', 'manager'), createTask);

router.route('/:id')
  .get(protect, getTask)
  .put(protect, updateTask)
  .delete(protect, roleCheck('admin', 'manager'), deleteTask);

router.post('/:id/comments', protect, addComment);
router.put('/:id/log-time', protect, logTime);

module.exports = router;
