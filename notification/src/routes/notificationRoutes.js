
const express = require('express');
const NotificationController = require('../controllers/notificationController');

const router = express.Router();


router.get('/notifications', NotificationController.getNotifications);





router.get('/notifications/unread-count', NotificationController.getUnreadCount);






router.get('/notifications/priority', NotificationController.getPriorityInbox);






router.get('/notifications/:studentId', NotificationController.getNotifications);





router.get('/notifications/:studentId/stats', NotificationController.getStats);





router.get('/notifications/:studentId/priority', NotificationController.getPriorityInbox);






router.patch('/notifications/:id/read', NotificationController.markAsRead);







router.post('/notifications', NotificationController.sendNotification);






router.delete('/notifications/:id', NotificationController.deleteNotification);





router.patch('/notifications-mark-all-read', NotificationController.markAllAsRead);









router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Notification service is running',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
