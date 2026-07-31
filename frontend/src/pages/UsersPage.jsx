import React, { useState, useEffect } from 'react'
import { userAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { user: currentUser } = useAuth()

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      const res = await userAPI.getAll()
      setUsers(res.data.data)
    } catch (err) {
      setError('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  const handleRoleChange = async (userId, newRole) => {
    try {
      await userAPI.updateRole(userId, newRole)
      await loadUsers()
    } catch (err) {
      setError('Failed to update user role')
    }
  }

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure?')) {
      try {
        await userAPI.delete(userId)
        await loadUsers()
      } catch (err) {
        setError('Failed to delete user')
      }
    }
  }

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-desc">Manage system users and their roles</p>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-body table-container" style={{padding: 0}}>
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Department</th>
                <th>Phone</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user._id}>
                  <td>
                    <div className="user-card" style={{padding: 0, background: 'transparent'}}>
                      <div className="user-avatar" style={{width: '36px', height: '36px', fontSize: '0.85rem'}}>
                        {user.name?.charAt(0) || '?'}
                      </div>
                      <div className="user-info">
                        <div className="user-name" style={{fontSize: '0.9rem'}}>{user.name}</div>
                        <div style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    {currentUser?.role === 'admin' ? (
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user._id, e.target.value)}
                        style={{width: 'auto', padding: '6px 10px'}}
                      >
                        <option value="developer">Developer</option>
                        <option value="manager">Manager</option>
                        <option value="admin">Admin</option>
                      </select>
                    ) : (
                      <span className={`badge badge-${user.role === 'admin' ? 'red' : user.role === 'manager' ? 'yellow' : 'blue'}`}>
                        {user.role}
                      </span>
                    )}
                  </td>
                  <td>{user.department || '-'}</td>
                  <td>{user.phone || '-'}</td>
                  <td>
                    {currentUser?.role === 'admin' && user._id !== currentUser._id && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteUser(user._id)}
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
