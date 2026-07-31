const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');

exports.getDashboardStats = async (req, res) => {
  try {
    let projectQuery = {};
    let taskQuery = {};

    if (req.user.role !== 'admin') {
      const userProjects = await Project.find({
        $or: [{ owner: req.user._id }, { teamMembers: req.user._id }]
      }).select('_id');
      const projectIds = userProjects.map(p => p._id);
      projectQuery = { _id: { $in: projectIds } };
      taskQuery = { project: { $in: projectIds } };
    }

    const totalProjects = await Project.countDocuments(projectQuery);
    const totalTasks = await Task.countDocuments(taskQuery);
    const totalUsers = await User.countDocuments();

    // Task status breakdown
    const tasksByStatus = await Task.aggregate([
      { $match: taskQuery },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Task priority breakdown
    const tasksByPriority = await Task.aggregate([
      { $match: taskQuery },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // Project status breakdown
    const projectsByStatus = await Project.aggregate([
      { $match: projectQuery },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Recent tasks
    const recentTasks = await Task.find(taskQuery)
      .populate('assignee', 'name email avatar')
      .populate('project', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    // Overdue tasks
    const overdueTasks = await Task.countDocuments({
      ...taskQuery,
      deadline: { $lt: new Date() },
      status: { $ne: 'done' }
    });

    // My tasks (for current user)
    const myTasks = await Task.countDocuments({ assignee: req.user._id, status: { $ne: 'done' } });

    const statusMap = { todo: 0, 'in-progress': 0, review: 0, done: 0 };
    tasksByStatus.forEach(s => { statusMap[s._id] = s.count; });

    const priorityMap = { low: 0, medium: 0, high: 0, critical: 0 };
    tasksByPriority.forEach(p => { priorityMap[p._id] = p.count; });

    const projectStatusMap = { planning: 0, active: 0, 'on-hold': 0, completed: 0, cancelled: 0 };
    projectsByStatus.forEach(p => { projectStatusMap[p._id] = p.count; });

    res.json({
      success: true,
      data: {
        totalProjects,
        totalTasks,
        totalUsers,
        tasksByStatus: statusMap,
        tasksByPriority: priorityMap,
        projectsByStatus: projectStatusMap,
        recentTasks,
        overdueTasks,
        myTasks,
        completionRate: totalTasks > 0 ? Math.round((statusMap.done / totalTasks) * 100) : 0
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
