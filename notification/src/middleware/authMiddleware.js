





const { createUnauthorizedError } = require('../utils/errorHandler');














const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new Error('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7); 

    
    if (!token || token.length < 10) {
      throw new Error('Invalid token format');
    }

    
    
    

    
    req.token = token;

    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Authentication failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};









const requireAdmin = (req, res, next) => {
  try {
    
    const adminToken = req.headers['x-admin-token'];
    const expectedAdminToken = process.env.ADMIN_TOKEN;

    if (!adminToken || adminToken !== expectedAdminToken) {
      return res.status(403).json({
        success: false,
        message: 'Admin access required',
      });
    }

    next();
  } catch (error) {
    res.status(403).json({
      success: false,
      message: 'Authorization failed',
    });
  }
};









const validateStudentId = (req, res, next) => {
  const studentId = req.params.studentId || req.body.studentId;

  if (!studentId || isNaN(studentId) || studentId <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid student ID',
    });
  }

  next();
};









const createRateLimiter = (options = {}) => {
  const maxRequests = options.maxRequests || 100;
  const windowMs = options.windowMs || 60000; 
  const store = new Map();

  return (req, res, next) => {
    const key = req.ip || req.connection.remoteAddress;
    const now = Date.now();

    
    if (!store.has(key)) {
      store.set(key, []);
    }

    const timestamps = store.get(key);

    
    const recentTimestamps = timestamps.filter(t => now - t < windowMs);

    if (recentTimestamps.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil((recentTimestamps[0] + windowMs - now) / 1000),
      });
    }

    
    recentTimestamps.push(now);
    store.set(key, recentTimestamps);

    
    if (store.size > 10000) {
      const oldestKey = store.keys().next().value;
      store.delete(oldestKey);
    }

    next();
  };
};








const validateQueryParams = (requiredParams = []) => {
  return (req, res, next) => {
    const missing = [];

    for (const param of requiredParams) {
      if (!req.query[param]) {
        missing.push(param);
      }
    }

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required query parameters: ${missing.join(', ')}`,
      });
    }

    next();
  };
};








const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.path}`,
  });
};

module.exports = {
  authenticate,
  requireAdmin,
  validateStudentId,
  createRateLimiter,
  validateQueryParams,
  notFoundHandler,
};
