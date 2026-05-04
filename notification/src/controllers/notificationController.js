





const NotificationService = require('../services/notificationService');

class NotificationController {
  
  
  
  

  










  static async getNotifications(req, res) {
    try {
      const studentId = req.params.studentId || req.user?.id;
      if (!studentId) {
        return res.status(400).json({
          success: false,
          message: 'Student ID required',
        });
      }

      
      let { limit, offset, type, isRead } = req.query;

      limit = Math.min(parseInt(limit) || 20, 100); 
      offset = Math.max(parseInt(offset) || 0, 0);   

      
      if (type && !['Placement', 'Event', 'Result'].includes(type)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid type. Must be one of: Placement, Event, Result',
        });
      }

      
      if (isRead !== undefined && isRead !== 'true' && isRead !== 'false') {
        return res.status(400).json({
          success: false,
          message: 'isRead must be "true" or "false"',
        });
      }

      
      const isReadBool = isRead === 'true' ? true : isRead === 'false' ? false : null;

      
      const notifications = await NotificationService.getNotifications(
        parseInt(studentId),
        {
          limit,
          offset,
          type: type || null,
          isRead: isReadBool,
        }
      );

      
      const unreadCount = await NotificationService.getUnreadCount(parseInt(studentId));

      res.status(200).json({
        success: true,
        data: {
          notifications,
          pagination: {
            limit,
            offset,
            totalUnread: unreadCount,
          },
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error(' Error fetching notifications:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch notifications',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }

  
  
  
  

  









  static async getUnreadCount(req, res) {
    try {
      const studentId = req.params.studentId || req.user?.id;
      if (!studentId) {
        return res.status(400).json({
          success: false,
          message: 'Student ID required',
        });
      }

      const count = await NotificationService.getUnreadCount(parseInt(studentId));

      res.status(200).json({
        success: true,
        data: {
          studentId: parseInt(studentId),
          unreadCount: count,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error(' Error fetching unread count:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch unread count',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }

  
  
  
  

  












  static async getPriorityInbox(req, res) {
    try {
      const studentId = req.params.studentId || req.user?.id;
      if (!studentId) {
        return res.status(400).json({
          success: false,
          message: 'Student ID required',
        });
      }

      let topN = Math.min(parseInt(req.query.topN) || 10, 50); 
      topN = Math.max(topN, 1); 

      const priorityNotifications = await NotificationService.getPriorityInbox(
        parseInt(studentId),
        topN
      );

      res.status(200).json({
        success: true,
        data: {
          studentId: parseInt(studentId),
          topN,
          notifications: priorityNotifications,
          message: 'Notifications sorted by priority and recency',
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error(' Error fetching priority inbox:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch priority inbox',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }

  
  
  
  

  









  static async markAsRead(req, res) {
    try {
      const { id } = req.params;
      const { studentId } = req.body;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Notification ID is required',
        });
      }

      const notification = await NotificationService.markAsRead(id, studentId);

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found',
        });
      }

      res.status(200).json({
        success: true,
        data: {
          notification,
          message: 'Notification marked as read',
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error(' Error marking notification as read:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to mark notification as read',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }

  
  
  
  

  
















  static async sendNotification(req, res) {
    try {
      const { studentId, studentIds, type, title, message, metadata } = req.body;

      
      if (!type || !title || !message) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: type, title, message',
        });
      }

      if (!studentId && (!studentIds || studentIds.length === 0)) {
        return res.status(400).json({
          success: false,
          message: 'Either studentId or studentIds array is required',
        });
      }

      
      if (studentId) {
        const result = await NotificationService.sendNotification({
          studentId,
          type,
          title,
          message,
          metadata,
        });

        return res.status(201).json({
          success: true,
          data: result,
          timestamp: new Date().toISOString(),
        });
      }

      
      if (studentIds && studentIds.length > 0) {
        
        if (studentIds.length > 10000) {
          return res.status(400).json({
            success: false,
            message: 'Maximum 10,000 students per bulk request',
          });
        }

        const result = await NotificationService.sendBulkNotification(
          studentIds,
          {
            type,
            title,
            message,
            metadata,
          }
        );

        return res.status(201).json({
          success: true,
          data: result,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error(' Error sending notification:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to send notification',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }

  
  
  
  

  




  static async deleteNotification(req, res) {
    try {
      const { id } = req.params;
      const { studentId } = req.body;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Notification ID is required',
        });
      }

      const success = await NotificationService.deleteNotification(id, studentId);

      if (!success) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found',
        });
      }

      res.status(200).json({
        success: true,
        data: {
          message: 'Notification deleted successfully',
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error(' Error deleting notification:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to delete notification',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }

  
  
  

  




  static async getStats(req, res) {
    try {
      const studentId = req.params.studentId || req.user?.id;
      if (!studentId) {
        return res.status(400).json({
          success: false,
          message: 'Student ID required',
        });
      }

      const stats = await NotificationService.getStats(parseInt(studentId));

      res.status(200).json({
        success: true,
        data: stats,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error(' Error fetching stats:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch statistics',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }

  




  static async markAllAsRead(req, res) {
    try {
      const { studentId } = req.body;

      if (!studentId) {
        return res.status(400).json({
          success: false,
          message: 'Student ID required',
        });
      }

      const count = await NotificationService.markAllAsRead(studentId);

      res.status(200).json({
        success: true,
        data: {
          updatedCount: count,
          message: `Marked ${count} notifications as read`,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error(' Error marking all as read:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to mark notifications as read',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }
}

module.exports = NotificationController;
