





const redis = require('redis');
require('dotenv').config();


const redisClient = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  db: parseInt(process.env.REDIS_DB) || 0,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        console.log('Max Redis reconnection attempts reached');
        return new Error('Max retries reached');
      }
      return retries * 50;
    },
  },
});


redisClient.on('connect', () => {
  console.log(' Redis connection established');
});

redisClient.on('error', (err) => {
  console.error(' Redis error:', err.message);
});

redisClient.on('reconnecting', () => {
  console.warn('  Attempting to reconnect to Redis...');
});


(async () => {
  try {
    await redisClient.connect();
  } catch (error) {
    console.error(' Failed to connect to Redis:', error.message);
  }
})();






const setCache = async (key, value, ttl = 300) => {
  try {
    
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    await redisClient.setEx(key, ttl, serialized);
  } catch (error) {
    console.warn(`  Cache set failed for key ${key}:`, error.message);
  }
};


const getCache = async (key) => {
  try {
    const value = await redisClient.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.warn(`  Cache get failed for key ${key}:`, error.message);
    return null;
  }
};


const deleteCache = async (key) => {
  try {
    await redisClient.del(key);
  } catch (error) {
    console.warn(`  Cache delete failed for key ${key}:`, error.message);
  }
};


const deleteCachePattern = async (pattern) => {
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
  } catch (error) {
    console.warn(`  Cache pattern delete failed for ${pattern}:`, error.message);
  }
};


const flushCache = async () => {
  try {
    await redisClient.flushDb();
    console.log(' Cache flushed');
  } catch (error) {
    console.warn('  Cache flush failed:', error.message);
  }
};





const cacheKeys = {
  
  studentNotifications: (studentId) => `notif:student:${studentId}`,
  
  
  unreadCount: (studentId) => `unread:student:${studentId}`,
  
  
  notificationsByType: (studentId, type) => `notif:student:${studentId}:type:${type}`,
};





const testConnection = async () => {
  try {
    const result = await redisClient.ping();
    console.log(' Redis connection successful:', result);
    return true;
  } catch (error) {
    console.error(' Redis connection failed:', error.message);
    return false;
  }
};





const closeConnection = async () => {
  try {
    await redisClient.quit();
    console.log(' Redis connection closed');
  } catch (error) {
    console.error(' Error closing Redis connection:', error.message);
  }
};

module.exports = {
  redisClient,
  setCache,
  getCache,
  deleteCache,
  deleteCachePattern,
  flushCache,
  cacheKeys,
  testConnection,
  closeConnection,
};
