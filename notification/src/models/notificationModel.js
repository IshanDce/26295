
const { query } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class NotificationModel {


  static async create(notificationData) {
    const { studentId, type, title, message, metadata } = notificationData;
    const id = uuidv4();
    
    const sql = `
      INSERT INTO notifications (id, student_id, type, title, message, metadata, is_read)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, student_id, type, title, message, is_read, created_at, metadata
    `;

    const result = await query(sql, [
      id,
      studentId,
      type,
      title,
      message,
      metadata ? JSON.stringify(metadata) : null,
      false, 
    ]);

    return result.rows[0];
  }

  


  static async findByStudentId(studentId, options = {}) {
    const { limit = 20, offset = 0, type = null, isRead = null } = options;
    
    
    let whereClause = 'WHERE student_id = $1';
    let params = [studentId];
    let paramIndex = 2;

    if (type !== null) {
      whereClause += ` AND type = $${paramIndex}`;
      params.push(type);
      paramIndex++;
    }

    if (isRead !== null) {
      whereClause += ` AND is_read = $${paramIndex}`;
      params.push(isRead);
      paramIndex++;
    }

    
    const sql = `
      SELECT 
        id, 
        student_id, 
        type, 
        title, 
        message, 
        is_read, 
        created_at, 
        metadata
      FROM notifications
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    params.push(limit);
    params.push(offset);

    const result = await query(sql, params);
    return result.rows;
  }

  




  static async findById(id) {
    const sql = `
      SELECT 
        id, 
        student_id, 
        type, 
        title, 
        message, 
        is_read, 
        created_at, 
        updated_at,
        metadata
      FROM notifications
      WHERE id = $1
    `;

    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  







  static async getUnreadCount(studentId) {
    const sql = `
      SELECT COUNT(*) as count
      FROM notifications
      WHERE student_id = $1 AND is_read = FALSE
    `;

    const result = await query(sql, [studentId]);
    return parseInt(result.rows[0].count) || 0;
  }

  







  static async findUnread(studentId, limit = 20) {
    return this.findByStudentId(studentId, { 
      isRead: false, 
      limit,
      offset: 0 
    });
  }

  








  static async findByType(studentId, type, limit = 20) {
    return this.findByStudentId(studentId, { 
      type, 
      limit,
      offset: 0 
    });
  }

  
  
  

  




  static async markAsRead(notificationId) {
    const sql = `
      UPDATE notifications
      SET is_read = TRUE, updated_at = NOW()
      WHERE id = $1
      RETURNING id, student_id, is_read, updated_at
    `;

    const result = await query(sql, [notificationId]);
    return result.rows[0] || null;
  }

  




  static async markMultipleAsRead(notificationIds) {
    if (!notificationIds || notificationIds.length === 0) return 0;

    const placeholders = notificationIds.map((_, i) => `$${i + 1}`).join(',');
    const sql = `
      UPDATE notifications
      SET is_read = TRUE, updated_at = NOW()
      WHERE id IN (${placeholders})
      RETURNING id
    `;

    const result = await query(sql, notificationIds);
    return result.rowCount;
  }

  




  static async markAllAsRead(studentId) {
    const sql = `
      UPDATE notifications
      SET is_read = TRUE, updated_at = NOW()
      WHERE student_id = $1 AND is_read = FALSE
      RETURNING id
    `;

    const result = await query(sql, [studentId]);
    return result.rowCount;
  }

  
  
  

  




  static async delete(notificationId) {
    const sql = `
      DELETE FROM notifications
      WHERE id = $1
      RETURNING id
    `;

    const result = await query(sql, [notificationId]);
    return result.rowCount > 0;
  }

  






  static async deleteOlderThan(daysOld = 90) {
    const sql = `
      DELETE FROM notifications
      WHERE created_at < NOW() - INTERVAL '${daysOld} days'
      RETURNING id
    `;

    const result = await query(sql);
    return result.rowCount;
  }

  
  
  

  






  static async bulkCreate(notificationData) {
    const { studentIds, type, title, message, metadata } = notificationData;
    
    if (!studentIds || studentIds.length === 0) {
      return [];
    }

    
    
    const values = studentIds
      .map((studentId, i) => {
        const baseIndex = i * 7;
        return `($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4}, $${baseIndex + 5}, $${baseIndex + 6}, $${baseIndex + 7})`;
      })
      .join(',');

    const params = [];
    studentIds.forEach(() => {
      params.push(uuidv4(), ...studentIds.length > 0 ? [studentIds[0]] : [], type, title, message, metadata ? JSON.stringify(metadata) : null, false);
    });

    
    const createdIds = [];
    for (const studentId of studentIds) {
      const notification = await this.create({
        studentId,
        type,
        title,
        message,
        metadata,
      });
      createdIds.push(notification.id);
    }

    return createdIds;
  }

  
  
  

  




  static async getStats(studentId) {
    const sql = `
      SELECT 
        COUNT(*) as total_count,
        COUNT(CASE WHEN is_read = FALSE THEN 1 END) as unread_count,
        COUNT(CASE WHEN type = 'Placement' THEN 1 END) as placement_count,
        COUNT(CASE WHEN type = 'Event' THEN 1 END) as event_count,
        COUNT(CASE WHEN type = 'Result' THEN 1 END) as result_count,
        MAX(created_at) as last_notification_at
      FROM notifications
      WHERE student_id = $1
    `;

    const result = await query(sql, [studentId]);
    return result.rows[0];
  }

  




  static async getLatest(studentId) {
    const sql = `
      SELECT 
        id, 
        student_id, 
        type, 
        title, 
        message, 
        is_read, 
        created_at,
        metadata
      FROM notifications
      WHERE student_id = $1
      ORDER BY created_at DESC
      LIMIT 1
    `;

    const result = await query(sql, [studentId]);
    return result.rows[0] || null;
  }
}

module.exports = NotificationModel;
