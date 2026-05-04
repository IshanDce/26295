require('dotenv').config();
const express = require('express');
const Logger = require('./utils/logger');
const ApiService = require('./services/apiService');
const SchedulingService = require('./services/schedulingService');
const SchedulingController = require('./controllers/schedulingController');
const createSchedulingRoutes = require('./routes/schedulingRoutes');

class App {
  constructor() {
    this.app = express();
    this.initializeServices();
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  initializeServices() {
    const apiBaseUrl = process.env.API_BASE_URL || 'http://20.207.122.201';
    const authToken = process.env.AUTH_TOKEN || 'default-token';

    this.logger = new Logger(apiBaseUrl, authToken);

    this.apiService = new ApiService(apiBaseUrl, authToken, this.logger);
    this.schedulingService = new SchedulingService(this.logger);

    this.schedulingController = new SchedulingController(
      this.apiService,
      this.schedulingService,
      this.logger
    );
  }

  setupMiddleware() {
    this.app.use(express.json());

    this.app.use(async (req, res, next) => {
      try {
        await this.logger.info(
          'Express',
          `${req.method} ${req.path} - Request received`
        );
      } catch (error) {
        console.error('Logging middleware error:', error.message);
      }
      next();
    });
  }

  setupRoutes() {
    const schedulingRoutes = createSchedulingRoutes(this.schedulingController);
    this.app.use('/', schedulingRoutes);

    this.app.get('/health', (req, res) => {
      res.status(200).json({ status: 'OK' });
    });
  }

  setupErrorHandling() {
    this.app.use((req, res) => {
      res.status(404).json({
        error: 'Endpoint not found',
        path: req.path,
      });
    });

    this.app.use(async (err, req, res, next) => {
      try {
        await this.logger.error('Express', `Unhandled error: ${err.message}`);
      } catch (logError) {
        console.error('Error logging failed:', logError.message);
      }

      res.status(500).json({
        error: 'Internal server error',
        message: err.message,
      });
    });
  }

  /**
   * Start the server
   */
  start() {
    const port = process.env.PORT || 3000;
    this.app.listen(port, async () => {
      console.log(`Vehicle Maintenance Scheduler running on port ${port}`);
      try {
        await this.logger.info(
          'App',
          `Server started on port ${port}`
        );
      } catch (error) {
        console.error('Startup logging error:', error.message);
      }
    });
  }
}

// Start the application
const app = new App();
app.start();

module.exports = app;
