const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');

// @desc    Get all projects
// @route   GET /api/projects
// @access  Private
exports.getProjects = async (req, res) => {
  try {
    let query = {};
    
    // Admins see all projects, others see only their projects
    if (req.user.role !== 'admin') {
      query = {
        $or: [
          { owner: req.user._id },
          { teamMembers: req.user._id }
        ]
      };
    }

    const projects = await Project.find(query)
      .populate('owner', 'name email role avatar')
      .populate('teamMembers', 'name email role avatar')
      .sort({ createdAt: -1 });

    // Get task counts for each project
    const projectsWithCounts = await Promise.all(
      projects.map(async (project) => {
        const taskCounts = await Task.aggregate([
          { $match: { project: project._id } },
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 }
            }
          }
        ]);

        const counts = {
          total: 0,
          todo: 0,
          'in-progress': 0,
          review: 0,
          done: 0
        };

        taskCounts.forEach(tc => {
          counts[tc._id] = tc.count;
          counts.total += tc.count;
        });

        return {
          ...project.toObject(),
          taskCounts: counts
        };
      })
    );

    res.json({ success: true, data: projectsWithCounts });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get single project
// @route   GET /api/projects/:id
// @access  Private
exports.getProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email role avatar')
      .populate('teamMembers', 'name email role avatar');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check access
    if (req.user.role !== 'admin') {
      const isMember = project.teamMembers.some(
        m => m._id.toString() === req.user._id.toString()
      );
      const isOwner = project.owner._id.toString() === req.user._id.toString();
      
      if (!isMember && !isOwner) {
        return res.status(403).json({ message: 'Not authorized to view this project' });
      }
    }

    // Get tasks for this project
    const tasks = await Task.find({ project: project._id })
      .populate('assignee', 'name email role avatar')
      .populate('createdBy', 'name email')
      .sort({ order: 1, createdAt: -1 });

    res.json({ success: true, data: { ...project.toObject(), tasks } });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create project
// @route   POST /api/projects
// @access  Private (Admin, Manager)
exports.createProject = async (req, res) => {
  try {
    const { name, description, deadline, status, priority, teamMembers, tags, budget } = req.body;

    const project = await Project.create({
      name,
      description,
      deadline,
      status: status || 'planning',
      priority: priority || 'medium',
      owner: req.user._id,
      teamMembers: teamMembers || [],
      tags: tags || [],
      budget: budget || 0
    });

    await project.populate('owner', 'name email role avatar');
    await project.populate('teamMembers', 'name email role avatar');

    // Send notifications to team members
    if (teamMembers && teamMembers.length > 0) {
      await User.updateMany(
        { _id: { $in: teamMembers } },
        {
          $push: {
            notifications: {
              message: `You have been added to project "${name}"`,
              type: 'info',
              link: `/projects/${project._id}`
            }
          }
        }
      );
    }

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('project:created', project);
    }

    res.status(201).json({ success: true, data: project });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private (Admin, Manager, Owner)
exports.updateProject = async (req, res) => {
  try {
    let project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check authorization
    if (req.user.role === 'developer' && project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this project' });
    }

    project = await Project.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    })
      .populate('owner', 'name email role avatar')
      .populate('teamMembers', 'name email role avatar');

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('project:updated', project);
    }

    res.json({ success: true, data: project });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private (Admin, Owner)
exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check authorization
    if (req.user.role !== 'admin' && project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this project' });
    }

    // Delete all tasks in this project
    await Task.deleteMany({ project: req.params.id });

    await Project.findByIdAndDelete(req.params.id);

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('project:deleted', { projectId: req.params.id });
    }

    res.json({ success: true, message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
