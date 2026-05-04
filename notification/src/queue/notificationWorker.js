





const { Worker } = require('bullmq');
const NotificationModel = require('../models/notificationModel');
const { deleteCache } = require('../config/redis');
const { cacheKeys } = require('../config/redis');
require('dotenv').config();


const redisConnection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
};






const emailService = {
  



  async sendEmail(studentId, title, message) {
    
    await new Promise(resolve => setTimeout(resolve, 500));

    console.log(` [Mock Email] Sent to student ${studentId}`);
    console.log(`   Subject: ${title}`);
    console.log(`   Message: ${message.substring(0, 100)}...`);

    
    
    
    
    
    
    

    return true;
  },
};





const notificationWorker = new Worker('notifications', async (job) => {
  try {
    console.log(`\n  Processing job: ${job.id}`);
    console.log(`   Type: ${job.name}`);
    console.log(`   Data: ${JSON.stringify(job.data)}`);

    const { studentId, type, title, message, metadata } = job.data;

    
    if (!studentId || !type || !title || !message) {
      throw new Error('Invalid notification data');
    }

    
    console.log(` Saving to database...`);
    const notification = await NotificationModel.create({
      studentId,
      type,
      title,
      message,
      metadata,
    });

    console.log(` Notification saved: ${notification.id}`);

    
    if (process.env.ENABLE_EMAIL === 'true') {
      try {
        console.log(` Sending email...`);
        await emailService.sendEmail(studentId, title, message);
        console.log(` Email sent successfully`);
      } catch (emailError) {
        console.warn(`  Email sending failed (non-critical): ${emailError.message}`);
        
      }
    }

    
    console.log(` Invalidating cache...`);
    await deleteCache(cacheKeys.unreadCount(studentId));
    await deleteCache(cacheKeys.studentNotifications(studentId));

    console.log(` Job completed successfully!\n`);

    return {
      success: true,
      notificationId: notification.id,
      message: 'Notification processed and delivered',
    };
  } catch (error) {
    console.error(` Job processing error: ${error.message}`);
    console.error(`   Stack: ${error.stack}`);

    
    throw error;
  }
}, {
  connection: redisConnection,
  concurrency: parseInt(process.env.QUEUE_CONCURRENCY) || 5, 
});





notificationWorker.on('completed', (job, result) => {
  console.log(` [COMPLETED] Job ${job.id}: ${result.message}`);
});

notificationWorker.on('failed', (job, err) => {
  console.error(` [FAILED] Job ${job.id}`);
  console.error(`   Error: ${err.message}`);
  console.error(`   Attempt: ${job.attemptsMade} of ${job.opts.attempts}`);
});

notificationWorker.on('error', (err) => {
  console.error(` [WORKER ERROR]:`, err.message);
});

notificationWorker.on('stalled', (jobId) => {
  console.warn(`  [STALLED] Job ${jobId} seems to be stalled`);
});

notificationWorker.on('active', (job) => {
  console.log(`▶  [ACTIVE] Processing job ${job.id}`);
});

notificationWorker.on('progress', (job, progress) => {
  console.log(` [PROGRESS] Job ${job.id}: ${progress}%`);
});





process.on('SIGTERM', async () => {
  console.log('\n SIGTERM received - shutting down gracefully...');
  try {
    await notificationWorker.close();
    console.log(' Worker closed successfully');
    process.exit(0);
  } catch (error) {
    console.error(' Error closing worker:', error.message);
    process.exit(1);
  }
});

process.on('SIGINT', async () => {
  console.log('\n SIGINT received - shutting down gracefully...');
  try {
    await notificationWorker.close();
    console.log(' Worker closed successfully');
    process.exit(0);
  } catch (error) {
    console.error(' Error closing worker:', error.message);
    process.exit(1);
  }
});





console.log(`

   Campus Notification Worker Starting...      
   Environment: ${process.env.NODE_ENV || 'development'}                    
   Queue: notifications                        
   Concurrency: ${process.env.QUEUE_CONCURRENCY || 5}                           
   Max Retries: ${process.env.QUEUE_ATTEMPTS || 3}                            

`);

console.log(' Worker is ready to process notifications!\n');


module.exports = notificationWorker;
