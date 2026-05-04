





const NotificationModel = require('../models/notificationModel');
const { 
  getCache, 
  setCache, 
  deleteCache,
  deleteCachePattern,
  cacheKeys 
} = require('../config/redis');
const { 
  addNotificationJob, 
  addBulkNotificationJobs 
} = require('../config/bullQueue');

class NotificationService {
  
  
  

  










  static async getNotifications(studentId, options = {}) {
    const { limit = 20, offset = 0, type = null, isRead = null } = options;
    
    
    const cacheKey = `notif:student:${studentId}:limit:${limit}:offset:${offset}:type:${type}:read:${isRead}`;

    
    if (process.env.ENABLE_CACHING === 'true') {
      const cached = await getCache(cacheKey);
      if (cached) {
        console.log(` Cache HIT for ${cacheKey}`);
        return cached;
      }
      console.log(` Cache MISS for ${cacheKey}`);
    }

    
    
    const notifications = await NotificationModel.findByStudentId(
      studentId,
      { limit, offset, type, isRead }
    );

    
    if (process.env.ENABLE_CACHING === 'true' && notifications.length > 0) {
      const CACHE_TTL = parseInt(process.env.CACHE_TTL_NOTIFICATIONS) || 600;
      await setCache(cacheKey, notifications, CACHE_TTL);
    }

    return notifications;
  }

  







  static async getUnreadNotifications(studentId, limit = 20) {
    return this.getNotifications(studentId, {
      limit,
      offset: 0,
      isRead: false,
    });
  }

  







  static async getUnreadCount(studentId) {
    const cacheKey = cacheKeys.unreadCount(studentId);

    
    if (process.env.ENABLE_CACHING === 'true') {
      const cached = await getCache(cacheKey);
      if (cached !== null) {
        console.log(` Cache HIT for unread count: ${cached}`);
        return cached;
      }
    }

    
    const count = await NotificationModel.getUnreadCount(studentId);

    
    if (process.env.ENABLE_CACHING === 'true') {
      const CACHE_TTL = parseInt(process.env.CACHE_TTL_UNREAD_COUNT) || 300;
      await setCache(cacheKey, count, CACHE_TTL);
    }

    return count;
  }

  






  static async getNotificationsByType(studentId, type, limit = 20) {
    const validTypes = ['Placement', 'Event', 'Result'];
    if (!validTypes.includes(type)) {
      throw new Error(`Invalid notification type: ${type}`);
    }

    return this.getNotifications(studentId, {
      limit,
      offset: 0,
      type,
    });
  }

  
  
  

  







  static async markAsRead(notificationId, studentId) {
    const notification = await NotificationModel.markAsRead(notificationId);

    if (notification) {
      
      if (process.env.ENABLE_CACHING === 'true') {
        await this.invalidateStudentCache(studentId);
      }
    }

    return notification;
  }

  




  static async markAllAsRead(studentId) {
    const count = await NotificationModel.markAllAsRead(studentId);

    
    if (process.env.ENABLE_CACHING === 'true') {
      await this.invalidateStudentCache(studentId);
    }

    return count;
  }

  





  static async markMultipleAsRead(notificationIds, studentId) {
    const count = await NotificationModel.markMultipleAsRead(notificationIds);

    
    if (process.env.ENABLE_CACHING === 'true') {
      await this.invalidateStudentCache(studentId);
    }

    return count;
  }

  
  
  

  









  static async sendNotification(notificationData) {
    
    const { studentId, type, title, message, metadata } = notificationData;
    const validTypes = ['Placement', 'Event', 'Result'];

    if (!validTypes.includes(type)) {
      throw new Error(`Invalid notification type: ${type}`);
    }

    if (!studentId || !title || !message) {
      throw new Error('Missing required fields: studentId, title, message');
    }

    
    if (process.env.ENABLE_QUEUE === 'true') {
      try {
        const job = await addNotificationJob({
          studentId,
          type,
          title,
          message,
          metadata,
        });

        
        if (process.env.ENABLE_CACHING === 'true') {
          await this.invalidateStudentCache(studentId);
        }

        return {
          success: true,
          jobId: job.id,
          message: 'Notification queued for processing',
        };
      } catch (error) {
        console.error(' Queue error, falling back to direct insertion:', error.message);
        
      }
    }

    
    const notification = await NotificationModel.create(notificationData);

    
    if (process.env.ENABLE_CACHING === 'true') {
      await this.invalidateStudentCache(studentId);
    }

    return {
      success: true,
      notification,
      message: 'Notification created successfully',
    };
  }

  










  static async sendBulkNotification(studentIds, notificationData) {
    if (!studentIds || studentIds.length === 0) {
      throw new Error('No student IDs provided');
    }

    const { type, title, message, metadata } = notificationData;
    const validTypes = ['Placement', 'Event', 'Result'];

    if (!validTypes.includes(type)) {
      throw new Error(`Invalid notification type: ${type}`);
    }

    
    if (process.env.ENABLE_QUEUE === 'true') {
      try {
        const jobs = await addBulkNotificationJobs(studentIds, {
          type,
          title,
          message,
          metadata,
        });

        
        if (process.env.ENABLE_CACHING === 'true') {
          for (const studentId of studentIds) {
            await this.invalidateStudentCache(studentId);
          }
        }

        return {
          success: true,
          totalJobs: jobs.length,
          message: `${jobs.length} notifications queued for delivery`,
        };
      } catch (error) {
        console.error(' Bulk queue error:', error.message);
        throw error;
      }
    }

    
    const createdIds = await NotificationModel.bulkCreate({
      studentIds,
      type,
      title,
      message,
      metadata,
    });

    
    if (process.env.ENABLE_CACHING === 'true') {
      for (const studentId of studentIds) {
        await this.invalidateStudentCache(studentId);
      }
    }

    return {
      success: true,
      createdCount: createdIds.length,
      message: `${createdIds.length} notifications created successfully`,
    };
  }

  




  static async getNotification(notificationId) {
    return await NotificationModel.findById(notificationId);
  }

  





  static async deleteNotification(notificationId, studentId) {
    const success = await NotificationModel.delete(notificationId);

    
    if (success && process.env.ENABLE_CACHING === 'true') {
      await this.invalidateStudentCache(studentId);
    }

    return success;
  }

  




  static async getStats(studentId) {
    return await NotificationModel.getStats(studentId);
  }

  
  
  

  








  static calculatePriorityScore(notification) {
    const typeWeights = {
      'Placement': 3,
      'Result': 2,
      'Event': 1,
    };

    const baseScore = typeWeights[notification.type] || 0;
    
    
    const ageInHours = (Date.now() - new Date(notification.created_at).getTime()) / (1000 * 60 * 60);
    const recencyBoost = Math.exp(-ageInHours / 24); 
    
    return baseScore * (1 + recencyBoost);
  }

  








  static async getPriorityInbox(studentId, topN = 10) {
    
    const notifications = await this.getUnreadNotifications(studentId, 50);

    
    const prioritized = notifications.map(notif => ({
      ...notif,
      priorityScore: this.calculatePriorityScore(notif),
    }));

    
    prioritized.sort((a, b) => b.priorityScore - a.priorityScore);

    
    return prioritized.slice(0, topN);
  }

  
  
  

  





  static async invalidateStudentCache(studentId) {
    try {
      
      await deleteCachePattern(`notif:student:${studentId}:*`);
      await deleteCache(cacheKeys.unreadCount(studentId));
      console.log(` Cache invalidated for student ${studentId}`);
    } catch (error) {
      console.error(`  Cache invalidation error for student ${studentId}:`, error.message);
    }
  }
}

module.exports = NotificationService;
