import React, { useState, useEffect } from 'react'
import { dashboardAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const res = await dashboardAPI.getStats()
      setStats(res.data.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load stats')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="loading-container"><div className="spinner"></div><p style={{color: 'var(--text-muted)'}}>Loading dashboard...</p></div>
  if (error) return <div className="error">{error}</div>

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-desc">Overview of your projects and tasks.</p>
        </div>
      </div>
      
      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-icon blue">📊</div>
          <p className="stat-value">{stats?.totalProjects || 0}</p>
          <h3 className="stat-label">TOTAL PROJECTS</h3>
        </div>
        
        <div className="stat-card green">
          <div className="stat-icon green">📝</div>
          <p className="stat-value">{stats?.totalTasks || 0}</p>
          <h3 className="stat-label">TOTAL TASKS</h3>
        </div>
        
        <div className="stat-card purple">
          <div className="stat-icon purple">👤</div>
          <p className="stat-value">{stats?.myTasks || 0}</p>
          <h3 className="stat-label">MY TASKS</h3>
        </div>
        
        <div className="stat-card cyan">
          <div className="stat-icon cyan">✅</div>
          <p className="stat-value">{stats?.completionRate || 0}%</p>
          <h3 className="stat-label">COMPLETION RATE</h3>
        </div>
        
        <div className="stat-card red">
          <div className="stat-icon red">⏰</div>
          <p className="stat-value">{stats?.overdueTasks || 0}</p>
          <h3 className="stat-label">OVERDUE TASKS</h3>
        </div>
        
        <div className="stat-card yellow">
          <div className="stat-icon yellow">👥</div>
          <p className="stat-value">{stats?.totalUsers || 0}</p>
          <h3 className="stat-label">TOTAL USERS</h3>
        </div>
      </div>

      <div className="grid-2" style={{marginBottom: '32px'}}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">Tasks by Status</div>
          </div>
          <div className="card-body">
            <div className="status-bars">
              {Object.entries(stats?.tasksByStatus || {}).map(([status, count]) => (
                <div key={status} className="status-bar" style={{marginBottom: '16px'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '8px'}}>
                    <span className="status-label" style={{fontSize: '0.85rem', textTransform: 'capitalize'}}>{status}</span>
                    <span className="count" style={{fontWeight: '700'}}>{count}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{width: `${Math.min(count * 10, 100)}%`, background: getStatusColor(status)}}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Tasks by Priority</div>
          </div>
          <div className="card-body">
            <div className="priority-bars">
              {Object.entries(stats?.tasksByPriority || {}).map(([priority, count]) => (
                <div key={priority} className="priority-bar" style={{marginBottom: '16px'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '8px'}}>
                    <span className="priority-label" style={{fontSize: '0.85rem', textTransform: 'capitalize'}}>{priority}</span>
                    <span className="count" style={{fontWeight: '700'}}>{count}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{width: `${Math.min(count * 10, 100)}%`, background: getPriorityColor(priority)}}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">Recent Tasks</div>
        </div>
        <div className="card-body" style={{padding: '0'}}>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                </tr>
              </thead>
              <tbody>
                {(stats?.recentTasks || []).map(task => (
                  <tr key={task._id}>
                    <td><div style={{fontWeight: '600'}}>{task.title}</div></td>
                    <td>{task.project?.name}</td>
                    <td><span className={`badge badge-${getStatusBadge(task.status)}`}>{task.status}</span></td>
                    <td><span className={`badge badge-${getPriorityBadge(task.priority)}`}>{task.priority}</span></td>
                    <td>
                      <div className="user-card" style={{padding: 0, background: 'transparent'}}>
                        <div className="user-avatar" style={{width: '28px', height: '28px', fontSize: '0.7rem'}}>
                          {task.assignee?.name?.charAt(0) || '?'}
                        </div>
                        <div className="user-info">
                          <div className="user-name" style={{fontSize: '0.85rem'}}>{task.assignee?.name || 'Unassigned'}</div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

function getStatusColor(status) {
  const colors = {
    'todo': 'var(--text-muted)',
    'in-progress': 'var(--accent-blue)',
    'review': 'var(--accent-yellow)',
    'done': 'var(--accent-green)'
  }
  return colors[status] || 'var(--text-muted)'
}

function getStatusBadge(status) {
  const badges = {
    'todo': 'gray',
    'in-progress': 'blue',
    'review': 'yellow',
    'done': 'green'
  }
  return badges[status] || 'gray'
}

function getPriorityColor(priority) {
  const colors = {
    'low': 'var(--accent-green)',
    'medium': 'var(--accent-yellow)',
    'high': 'var(--accent-purple)',
    'critical': 'var(--accent-red)'
  }
  return colors[priority] || 'var(--text-muted)'
}

function getPriorityBadge(priority) {
  const badges = {
    'low': 'green',
    'medium': 'yellow',
    'high': 'purple',
    'critical': 'red'
  }
  return badges[priority] || 'gray'
}
