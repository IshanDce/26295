





require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');


const { testConnection, closeConnection } = require('./src/config/database');
const { redisClient } = require('./src/config/redis');


const notificationRoutes = require('./src/routes/notificationRoutes');


const { 
  createRateLimiter, 
  notFoundHandler 
} = require('./src/middleware/authMiddleware');
const { errorHandler, asyncHandler } = require('./src/utils/errorHandler');
const { morganLogger } = require('./src/utils/logger');





const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

console.log(`

   Campus Notification Microservice            
   Environment: ${NODE_ENV.toUpperCase()}                        
   Port: ${PORT}                                   

`);






app.use(helmet());


app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));


app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));


if (NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}


app.use(morganLogger);


if (process.env.ENABLE_RATE_LIMITING === 'true') {
  const rateLimiter = createRateLimiter({
    maxRequests: 100,
    windowMs: 60000, 
  });
  app.use(rateLimiter);
  console.log(' Rate limiting enabled');
}





app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Notification service is running',
    environment: NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

app.get('/status', async (req, res) => {
  try {
    
    const dbStatus = await testConnection();
    
    
    const redisOk = redisClient && !redisClient.disconnected;

    res.status(200).json({
      success: true,
      status: 'healthy',
      database: dbStatus ? 'connected' : 'disconnected',
      redis: redisOk ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});





app.use('/api/v1', notificationRoutes);






app.use(notFoundHandler);


app.use(errorHandler);





const server = app.listen(PORT, async () => {
  try {
    
    console.log('\n Testing database connection...');
    await testConnection();
    console.log(' Database connected');

    
    if (process.env.ENABLE_CACHING === 'true') {
      console.log(' Testing Redis connection...');
      if (redisClient && !redisClient.disconnected) {
        console.log(' Redis connected');
      } else {
        console.warn('  Redis not connected (caching disabled)');
      }
    }

    console.log(`

    Server Started Successfully!             
   ${NODE_ENV.toUpperCase()} Mode                                 
   URL: http:
   API: http:
   Status: http:


 Quick Start:
   1. Migrate database:  npm run migrate
   2. Seed data:         npm run seed
   3. Start worker:      npm run worker (in another terminal)
   4. Test API:          curl http:
    `);
  } catch (error) {
    console.error(' Failed to start server:', error.message);
    process.exit(1);
  }
});





async function gracefulShutdown(signal) {
  console.log(`\n ${signal} received - shutting down gracefully...`);

  server.close(async () => {
    console.log(' HTTP server closed');

    try {
      await closeConnection();
      console.log(' Database connection closed');
    } catch (error) {
      console.error('  Error closing database:', error.message);
    }

    if (redisClient) {
      try {
        await redisClient.quit();
        console.log(' Redis connection closed');
      } catch (error) {
        console.error('  Error closing Redis:', error.message);
      }
    }

    console.log(' Process exited cleanly');
    process.exit(0);
  });

  
  setTimeout(() => {
    console.error(' Forced exit after 30 seconds');
    process.exit(1);
  }, 30000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (error) => {
  console.error(' Uncaught Exception:', error.message);
  console.error(error.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error(' Unhandled Rejection:', reason);
  process.exit(1);
});

module.exports = app;
