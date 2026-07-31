const express = require('express');
const router = express.Router();
const { getProjects, getProject, createProject, updateProject, deleteProject } = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.route('/')
  .get(protect, getProjects)
  .post(protect, roleCheck('admin', 'manager'), createProject);

router.route('/:id')
  .get(protect, getProject)
  .put(protect, roleCheck('admin', 'manager'), updateProject)
  .delete(protect, roleCheck('admin', 'manager'), deleteProject);

module.exports = router;
