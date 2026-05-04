





const { Queue } = require('bullmq');
require('dotenv').config();


const redisConnection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
};


const notificationQueue = new Queue('notifications', {
  connection: redisConnection,
  defaultJobOptions: {
    
    attempts: parseInt(process.env.QUEUE_ATTEMPTS) || 3,
    backoff: {
      type: 'exponential',
      delay: parseInt(process.env.QUEUE_BACKOFF_DELAY) || 5000,
    },
    
    removeOnComplete: true,
    
    removeOnFail: false,
  },
});


notificationQueue.on('completed', (job) => {
  console.log(` Job ${job.id} completed successfully`);
});

notificationQueue.on('failed', (job, err) => {
  console.error(` Job ${job.id} failed:`, err.message);
});

notificationQueue.on('error', (err) => {
  console.error(' Queue error:', err.message);
});





const JOB_TYPES = {
  SEND_NOTIFICATION: 'send_notification',
  SEND_EMAIL: 'send_email',
  BULK_NOTIFICATION: 'bulk_notification',
};






const addNotificationJob = async (data) => {
  try {
    const job = await notificationQueue.add(
      JOB_TYPES.SEND_NOTIFICATION,
      {
        studentId: data.studentId,
        type: data.type,
        title: data.title,
        message: data.message,
        metadata: data.metadata || {},
      },
      {
        jobId: `notif:${data.studentId}:${Date.now()}`,
      }
    );
    
    console.log(` Job added to queue: ${job.id}`);
    return job;
  } catch (error) {
    console.error(' Failed to add job to queue:', error.message);
    throw error;
  }
};


const addBulkNotificationJobs = async (studentIds, notificationData) => {
  try {
    const jobs = [];
    
    for (const studentId of studentIds) {
      const job = await notificationQueue.add(
        JOB_TYPES.SEND_NOTIFICATION,
        {
          studentId,
          type: notificationData.type,
          title: notificationData.title,
          message: notificationData.message,
          metadata: notificationData.metadata || {},
        },
        {
          jobId: `bulk:${studentId}:${Date.now()}`,
        }
      );
      
      jobs.push(job);
    }
    
    console.log(` Added ${jobs.length} jobs to queue`);
    return jobs;
  } catch (error) {
    console.error(' Failed to add bulk jobs to queue:', error.message);
    throw error;
  }
};


const getJobStatus = async (jobId) => {
  try {
    const job = await notificationQueue.getJob(jobId);
    if (!job) return null;
    
    return {
      id: job.id,
      name: job.name,
      data: job.data,
      state: await job.getState(),
      progress: job.progress(),
      attempts: job.attemptsMade,
      failedReason: job.failedReason,
    };
  } catch (error) {
    console.error(' Failed to get job status:', error.message);
    return null;
  }
};


const getQueueStats = async () => {
  try {
    const counts = await notificationQueue.getJobCounts();
    return {
      active: counts.active,
      waiting: counts.waiting,
      completed: counts.completed,
      failed: counts.failed,
      delayed: counts.delayed,
    };
  } catch (error) {
    console.error(' Failed to get queue stats:', error.message);
    return null;
  }
};





const closeQueue = async () => {
  try {
    await notificationQueue.close();
    console.log(' Queue connection closed');
  } catch (error) {
    console.error(' Error closing queue:', error.message);
  }
};

module.exports = {
  notificationQueue,
  JOB_TYPES,
  addNotificationJob,
  addBulkNotificationJobs,
  getJobStatus,
  getQueueStats,
  closeQueue,
};
