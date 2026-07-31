const express = require('express');
const router = express.Router();
const { getUsers, getUser, updateUserRole, deleteUser, getNotifications, markNotificationRead, markAllNotificationsRead } = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.get('/', protect, getUsers);
router.get('/notifications', protect, getNotifications);
router.put('/notifications/read-all', protect, markAllNotificationsRead);
router.put('/notifications/:notifId/read', protect, markNotificationRead);
router.get('/:id', protect, getUser);
router.put('/:id/role', protect, roleCheck('admin'), updateUserRole);
router.delete('/:id', protect, roleCheck('admin'), deleteUser);

module.exports = router;
