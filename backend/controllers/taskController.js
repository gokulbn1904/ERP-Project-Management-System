const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const Comment = require('../models/Comment');

// @desc    Get tasks (optionally filtered by project)
// @route   GET /api/tasks
// @access  Private
exports.getTasks = async (req, res) => {
  try {
    let query = {};

    if (req.query.project) {
      query.project = req.query.project;
    }

    if (req.query.status) {
      query.status = req.query.status;
    }

    if (req.query.priority) {
      query.priority = req.query.priority;
    }

    if (req.query.assignee) {
      query.assignee = req.query.assignee;
    }

    // Non-admins only see tasks from their projects
    if (req.user.role !== 'admin') {
      const userProjects = await Project.find({
        $or: [
          { owner: req.user._id },
          { teamMembers: req.user._id }
        ]
      }).select('_id');

      const projectIds = userProjects.map(p => p._id);
      query.project = query.project 
        ? { $in: [query.project].filter(id => projectIds.map(String).includes(String(id))) }
        : { $in: projectIds };
    }

    const tasks = await Task.find(query)
      .populate('assignee', 'name email role avatar')
      .populate('createdBy', 'name email')
      .populate('project', 'name status')
      .sort({ order: 1, createdAt: -1 });

    res.json({ success: true, data: tasks });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
exports.getTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignee', 'name email role avatar')
      .populate('createdBy', 'name email avatar')
      .populate('project', 'name status teamMembers owner');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Get comments
    const comments = await Comment.find({ task: task._id })
      .populate('author', 'name email avatar role')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { ...task.toObject(), comments } });
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create task
// @route   POST /api/tasks
// @access  Private (Admin, Manager)
exports.createTask = async (req, res) => {
  try {
    const { title, description, status, priority, project, assignee, deadline, tags, estimatedHours } = req.body;

    // Verify project exists
    const projectDoc = await Project.findById(project);
    if (!projectDoc) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const task = await Task.create({
      title,
      description,
      status: status || 'todo',
      priority: priority || 'medium',
      project,
      assignee: assignee || null,
      createdBy: req.user._id,
      deadline,
      tags: tags || [],
      estimatedHours: estimatedHours || 0
    });

    await task.populate('assignee', 'name email role avatar');
    await task.populate('createdBy', 'name email');
    await task.populate('project', 'name status');

    // Send notification to assignee
    if (assignee) {
      await User.findByIdAndUpdate(assignee, {
        $push: {
          notifications: {
            message: `You have been assigned task "${title}" in project "${projectDoc.name}"`,
            type: 'info',
            link: `/projects/${project}`
          }
        }
      });
    }

    // Update project progress
    await updateProjectProgress(project);

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('task:created', task);
    }

    res.status(201).json({ success: true, data: task });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
exports.updateTask = async (req, res) => {
  try {
    let task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const oldStatus = task.status;

    task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    })
      .populate('assignee', 'name email role avatar')
      .populate('createdBy', 'name email')
      .populate('project', 'name status');

    // Send notification if status changed
    if (req.body.status && req.body.status !== oldStatus && task.assignee) {
      await User.findByIdAndUpdate(task.assignee._id, {
        $push: {
          notifications: {
            message: `Task "${task.title}" status changed to "${req.body.status}"`,
            type: 'success',
            link: `/projects/${task.project._id}`
          }
        }
      });
    }

    // Update project progress
    await updateProjectProgress(task.project._id);

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('task:updated', task);
    }

    res.json({ success: true, data: task });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin, Manager, Creator)
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const projectId = task.project;

    // Delete associated comments
    await Comment.deleteMany({ task: task._id });
    await Task.findByIdAndDelete(req.params.id);

    // Update project progress
    await updateProjectProgress(projectId);

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('task:deleted', { taskId: req.params.id, projectId });
    }

    res.json({ success: true, message: 'Task deleted' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add comment to task
// @route   POST /api/tasks/:id/comments
// @access  Private
exports.addComment = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const comment = await Comment.create({
      text: req.body.text,
      task: task._id,
      author: req.user._id
    });

    await comment.populate('author', 'name email avatar role');

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('comment:created', { taskId: task._id, comment });
    }

    res.status(201).json({ success: true, data: comment });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Log time on task
// @route   PUT /api/tasks/:id/log-time
// @access  Private
exports.logTime = async (req, res) => {
  try {
    const { hours } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.loggedHours = (task.loggedHours || 0) + hours;
    await task.save();

    await task.populate('assignee', 'name email role avatar');
    await task.populate('project', 'name status');

    res.json({ success: true, data: task });
  } catch (error) {
    console.error('Log time error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Helper function to update project progress
async function updateProjectProgress(projectId) {
  try {
    const tasks = await Task.find({ project: projectId });
    if (tasks.length === 0) {
      await Project.findByIdAndUpdate(projectId, { progress: 0 });
      return;
    }

    const doneTasks = tasks.filter(t => t.status === 'done').length;
    const progress = Math.round((doneTasks / tasks.length) * 100);
    
    await Project.findByIdAndUpdate(projectId, { progress });
  } catch (error) {
    console.error('Update progress error:', error);
  }
}
