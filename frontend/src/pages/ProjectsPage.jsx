import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { projectAPI, userAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function ProjectsPage() {
  const [projects, setProjects] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    deadline: '',
    priority: 'medium',
    teamMembers: []
  })
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    loadProjects()
    loadUsers()
  }, [])

  const loadProjects = async () => {
    try {
      const res = await projectAPI.getAll()
      setProjects(res.data.data)
    } catch (err) {
      setError('Failed to load projects')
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

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await projectAPI.create(formData)
      await loadProjects()
      setFormData({
        name: '',
        description: '',
        deadline: '',
        priority: 'medium',
        teamMembers: []
      })
      setShowForm(false)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create project')
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await projectAPI.delete(id)
        await loadProjects()
      } catch (err) {
        setError('Failed to delete project')
      }
    }
  }

  const handleTeamMembersChange = (userId) => {
    setFormData(prev => ({
      ...prev,
      teamMembers: prev.teamMembers.includes(userId)
        ? prev.teamMembers.filter(id => id !== userId)
        : [...prev.teamMembers, userId]
    }))
  }

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-desc">Manage all system projects</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'manager') && (
          <button className={`btn ${showForm ? 'btn-secondary' : 'btn-primary'}`} onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : '+ New Project'}
          </button>
        )}
      </div>

      {error && <div className="error">{error}</div>}

      {showForm && (
        <div className="card" style={{marginBottom: '32px'}}>
          <div className="card-header"><div className="card-title">Create New Project</div></div>
          <div className="card-body">
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Project Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Deadline *</label>
                  <input
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => setFormData({...formData, deadline: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select value={formData.priority} onChange={(e) => setFormData({...formData, priority: e.target.value})}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Team Members</label>
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px'}}>
                  {users.map(u => (
                    <label key={u._id} style={{display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer'}}>
                      <input
                        type="checkbox"
                        checked={formData.teamMembers.includes(u._id)}
                        onChange={() => handleTeamMembersChange(u._id)}
                      />
                      <span style={{fontSize: '0.85rem'}}>{u.name} ({u.role})</span>
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{marginTop: '16px'}}>Create Project</button>
            </form>
          </div>
        </div>
      )}

      <div className="grid-3">
        {projects.length === 0 ? (
          <p className="empty-state">No projects yet. Create one to get started!</p>
        ) : (
          projects.map(project => (
            <div key={project._id} className="project-card">
              <div className="project-card-header">
                <div className="project-card-name">{project.name}</div>
                <span className={`badge badge-${project.status === 'completed' ? 'green' : project.status === 'active' ? 'blue' : 'gray'}`}>
                  {project.status}
                </span>
              </div>
              
              <p className="project-card-desc">{project.description}</p>
              
              <div className="project-card-meta">
                <div className="meta-item" style={{width: '100%'}}>
                  <span className="label">Progress:</span>
                  <div className="progress-bar" style={{flex: 1, margin: '0 8px'}}>
                    <div className="progress-fill" style={{width: `${project.progress}%`}}></div>
                  </div>
                  <span className="value">{project.progress}%</span>
                </div>
                
                <div className="meta-item">
                  <span className="label">Tasks:</span>
                  <span className="value">
                    {project.taskCounts?.total || 0} total
                  </span>
                </div>

                <div className="meta-item">
                  <span className="label">Deadline:</span>
                  <span className="value">{new Date(project.deadline).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="team-avatars">
                {(project.teamMembers || []).slice(0, 3).map(member => (
                  <div key={member._id} className="team-avatar" title={member.name}>
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                ))}
                {project.teamMembers?.length > 3 && <div className="team-avatar">+{project.teamMembers.length - 3}</div>}
              </div>

              <div style={{display: 'flex', gap: '8px', marginTop: '20px'}}>
                <button className="btn btn-secondary btn-sm" style={{flex: 1, justifyContent: 'center'}} onClick={() => navigate(`/projects/${project._id}`)}>
                  View
                </button>
                {(user?.role === 'admin' || project.owner._id === user?._id) && (
                  <button className="btn btn-danger btn-sm" style={{flex: 1, justifyContent: 'center'}} onClick={() => handleDelete(project._id)}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
