import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { taskAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function TaskDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [task, setTask] = useState(null)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadTask()
  }, [id])

  const loadTask = async () => {
    try {
      const res = await taskAPI.getOne(id)
      setTask(res.data.data)
      setComments(res.data.data.comments || [])
    } catch (err) {
      setError('Failed to load task')
    } finally {
      setLoading(false)
    }
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    try {
      await taskAPI.addComment(id, { text: newComment })
      setNewComment('')
      await loadTask()
    } catch (err) {
      setError('Failed to add comment')
    }
  }

  const handleStatusChange = async (newStatus) => {
    try {
      await taskAPI.update(id, { status: newStatus })
      await loadTask()
    } catch (err) {
      setError('Failed to update task')
    }
  }

  const handleLogTime = async (hours) => {
    try {
      await taskAPI.logTime(id, { hours })
      await loadTask()
    } catch (err) {
      setError('Failed to log time')
    }
  }

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>
  if (!task) return <div className="error">Task not found</div>

  return (
    <div className="page fade-in">
      <button className="btn btn-secondary btn-sm" style={{marginBottom: '20px'}} onClick={() => navigate(-1)}>← Back</button>

      <div className="page-header">
        <div>
          <h1 className="page-title">{task.title}</h1>
        </div>
        <div style={{display: 'flex', gap: '8px'}}>
          <span className={`badge badge-${task.priority === 'high' ? 'red' : 'blue'}`}>{task.priority}</span>
          <span className="badge badge-gray">{task.status}</span>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="grid-2">
        <div style={{display: 'flex', flexDirection: 'column', gap: '32px'}}>
          <div className="card">
            <div className="card-header"><div className="card-title">Description</div></div>
            <div className="card-body">
              <p style={{color: 'var(--text-secondary)', lineHeight: '1.6'}}>{task.description || 'No description provided'}</p>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><div className="card-title">Update Status</div></div>
            <div className="card-body">
              <select 
                value={task.status} 
                onChange={(e) => handleStatusChange(e.target.value)}
                style={{width: '100%'}}
              >
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><div className="card-title">Comments ({comments.length})</div></div>
            <div className="card-body">
              <div style={{display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px'}}>
                {comments.map(comment => (
                  <div key={comment._id} style={{background: 'var(--bg-glass)', padding: '16px', borderRadius: '8px', border: '1px solid var(--border-glass)'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '8px'}}>
                      <strong style={{color: 'var(--text-primary)'}}>{comment.author.name}</strong>
                      <span style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>{new Date(comment.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p style={{color: 'var(--text-secondary)'}}>{comment.text}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddComment} style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment..."
                  required
                  style={{width: '100%', minHeight: '80px'}}
                />
                <button type="submit" className="btn btn-primary" style={{alignSelf: 'flex-end'}}>Comment</button>
              </form>
            </div>
          </div>
        </div>

        <div style={{display: 'flex', flexDirection: 'column', gap: '32px'}}>
          <div className="card">
            <div className="card-header"><div className="card-title">Task Details</div></div>
            <div className="card-body" style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
              <div style={{display: 'flex', justifyContent: 'space-between'}}>
                <span style={{color: 'var(--text-muted)'}}>Project</span>
                <strong style={{color: 'var(--text-primary)'}}>{task.project.name}</strong>
              </div>
              <div style={{display: 'flex', justifyContent: 'space-between'}}>
                <span style={{color: 'var(--text-muted)'}}>Assignee</span>
                <strong style={{color: 'var(--text-primary)'}}>{task.assignee?.name || 'Unassigned'}</strong>
              </div>
              <div style={{display: 'flex', justifyContent: 'space-between'}}>
                <span style={{color: 'var(--text-muted)'}}>Created By</span>
                <strong style={{color: 'var(--text-primary)'}}>{task.createdBy.name}</strong>
              </div>
              <div style={{display: 'flex', justifyContent: 'space-between'}}>
                <span style={{color: 'var(--text-muted)'}}>Deadline</span>
                <strong style={{color: 'var(--text-primary)'}}>{task.deadline ? new Date(task.deadline).toLocaleDateString() : 'No deadline'}</strong>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><div className="card-title">Time Tracking</div></div>
            <div className="card-body">
              <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '12px'}}>
                <span style={{color: 'var(--text-muted)'}}>Estimated</span>
                <strong style={{color: 'var(--text-primary)'}}>{task.estimatedHours}h</strong>
              </div>
              <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '24px'}}>
                <span style={{color: 'var(--text-muted)'}}>Logged</span>
                <strong style={{color: 'var(--text-primary)'}}>{task.loggedHours}h</strong>
              </div>
              
              <div style={{display: 'flex', gap: '8px'}}>
                <input type="number" min="0.5" step="0.5" placeholder="Hours" id="hours-input" style={{flex: 1}} />
                <button onClick={() => {
                  const hours = parseFloat(document.getElementById('hours-input').value)
                  if (hours > 0) {
                    handleLogTime(hours)
                    document.getElementById('hours-input').value = ''
                  }
                }} className="btn btn-secondary">Log Time</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
