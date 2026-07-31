import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { projectAPI, taskAPI, userAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function ProjectDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    assignee: '',
    deadline: ''
  })

  useEffect(() => {
    loadProject()
    loadUsers()
  }, [id])

  const loadProject = async () => {
    try {
      const res = await projectAPI.getOne(id)
      setProject(res.data.data)
      setTasks(res.data.data.tasks || [])
    } catch (err) {
      setError('Failed to load project')
    } finally {
      setLoading(false)
    }
  }

  const loadUsers = async () => {
    try {
      const res = await userAPI.getAll()
      setUsers(res.data.data)
    } catch (err) {
      console.error('Failed to load users')
    }
  }

  const handleTaskSubmit = async (e) => {
    e.preventDefault()
    try {
      await taskAPI.create({
        ...taskForm,
        project: id,
        createdBy: user._id
      })
      await loadProject()
      setTaskForm({
        title: '',
        description: '',
        priority: 'medium',
        assignee: '',
        deadline: ''
      })
      setShowTaskForm(false)
    } catch (err) {
      setError('Failed to create task')
    }
  }

  const handleDeleteTask = async (taskId) => {
    if (window.confirm('Delete this task?')) {
      try {
        await taskAPI.delete(taskId)
        await loadProject()
      } catch (err) {
        setError('Failed to delete task')
      }
    }
  }

  const handleUpdateProjectStatus = async (newStatus) => {
    try {
      await projectAPI.update(id, { status: newStatus })
      await loadProject()
    } catch (err) {
      setError('Failed to update project')
    }
  }

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>
  if (!project) return <div className="error">Project not found</div>

  const filteredTasks = filter === 'all' ? tasks : tasks.filter(t => t.status === filter)

  return (
    <div className="page fade-in">
      <button className="btn btn-secondary btn-sm" style={{marginBottom: '20px'}} onClick={() => navigate(-1)}>← Back</button>
      
      <div className="page-header">
        <div>
          <h1 className="page-title">{project.name}</h1>
          <p className="page-desc">{project.description}</p>
        </div>
        
        <div style={{display: 'flex', gap: '16px', alignItems: 'center'}}>
          <div className="status-selector">
            <span style={{marginRight: '8px', fontSize: '0.85rem', color: 'var(--text-muted)'}}>Status:</span>
            <select value={project.status} onChange={(e) => handleUpdateProjectStatus(e.target.value)} style={{width: 'auto'}}>
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="on-hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      <div className="stats-grid" style={{marginBottom: '32px'}}>
        <div className="stat-card blue">
          <h3 className="stat-label">OWNER</h3>
          <p className="stat-value" style={{fontSize: '1.5rem'}}>{project.owner.name}</p>
        </div>
        <div className="stat-card purple">
          <h3 className="stat-label">PRIORITY</h3>
          <p className="stat-value" style={{fontSize: '1.5rem', textTransform: 'capitalize'}}>{project.priority}</p>
        </div>
        <div className="stat-card green">
          <h3 className="stat-label">PROGRESS</h3>
          <p className="stat-value" style={{fontSize: '1.5rem'}}>{project.progress}%</p>
        </div>
        <div className="stat-card yellow">
          <h3 className="stat-label">DEADLINE</h3>
          <p className="stat-value" style={{fontSize: '1.5rem'}}>{new Date(project.deadline).toLocaleDateString()}</p>
        </div>
      </div>

      <div className="card" style={{marginBottom: '32px'}}>
        <div className="card-header"><div className="card-title">Team Members</div></div>
        <div className="card-body">
          <div style={{display: 'flex', flexWrap: 'wrap', gap: '16px'}}>
            {(project.teamMembers || []).map(member => (
              <div key={member._id} className="user-card" style={{background: 'var(--bg-glass)', minWidth: '200px'}}>
                <div className="user-avatar">{member.name.charAt(0).toUpperCase()}</div>
                <div className="user-info">
                  <div className="user-name">{member.name}</div>
                  <div className="user-role" style={{textTransform: 'capitalize'}}>{member.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">Tasks ({filteredTasks.length})</div>
          {(user?.role === 'admin' || project.owner._id === user?._id) && (
            <button className="btn btn-primary btn-sm" onClick={() => setShowTaskForm(!showTaskForm)}>
              {showTaskForm ? 'Cancel' : '+ Add Task'}
            </button>
          )}
        </div>

        <div className="card-body">
          {showTaskForm && (
          <form className="task-form" onSubmit={handleTaskSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Task Title *</label>
                <input
                  type="text"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({...taskForm, title: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Assignee</label>
                <select value={taskForm.assignee} onChange={(e) => setTaskForm({...taskForm, assignee: e.target.value})}>
                  <option value="">Unassigned</option>
                  {users.map(u => (
                    <option key={u._id} value={u._id}>{u.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                value={taskForm.description}
                onChange={(e) => setTaskForm({...taskForm, description: e.target.value})}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Priority</label>
                <select value={taskForm.priority} onChange={(e) => setTaskForm({...taskForm, priority: e.target.value})}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div className="form-group">
                <label>Deadline</label>
                <input
                  type="date"
                  value={taskForm.deadline}
                  onChange={(e) => setTaskForm({...taskForm, deadline: e.target.value})}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{marginTop: '16px'}}>Create Task</button>
          </form>
        )}

        <div style={{display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap'}}>
          <button className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('all')}>All</button>
          <button className={`btn btn-sm ${filter === 'todo' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('todo')}>To Do</button>
          <button className={`btn btn-sm ${filter === 'in-progress' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('in-progress')}>In Progress</button>
          <button className={`btn btn-sm ${filter === 'review' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('review')}>Review</button>
          <button className={`btn btn-sm ${filter === 'done' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('done')}>Done</button>
        </div>

        <div className="grid-2">
          {filteredTasks.length === 0 ? (
            <p className="empty-state">No tasks in this status</p>
          ) : (
            filteredTasks.map(task => (
              <div key={task._id} className="project-card">
                <div className="project-card-header">
                  <div className="project-card-name">{task.title}</div>
                </div>
                
                <p className="project-card-desc">{task.description}</p>
                
                <div className="project-card-meta">
                  <span className={`badge badge-${task.priority === 'high' ? 'red' : 'blue'}`}>{task.priority}</span>
                  <span className="badge badge-gray">{task.status}</span>
                  <span>👤 {task.assignee?.name || 'Unassigned'}</span>
                  {task.deadline && <span>📅 {new Date(task.deadline).toLocaleDateString()}</span>}
                </div>

                <div style={{display: 'flex', gap: '8px', marginTop: '16px'}}>
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/tasks/${task._id}`)}>View</button>
                  {(user?.role === 'admin' || task.createdBy._id === user?._id) && (
                    <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTask(task._id)}>Delete</button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
        </div>
      </div>
    </div>
  )
}
