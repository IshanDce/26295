




const fs = require('fs');
const path = require('path');


const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}





const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
};

const LEVEL_NAMES = {
  0: 'ERROR',
  1: 'WARN',
  2: 'INFO',
  3: 'DEBUG',
};





class Logger {
  constructor(options = {}) {
    this.minLevel = options.minLevel || LOG_LEVELS[process.env.LOG_LEVEL || 'INFO'];
    this.colors = options.colors !== false; 
    this.useFile = options.useFile !== false; 
    this.filename = options.filename || path.join(logsDir, 'app.log');
  }

  
  static colors = {
    ERROR: '\x1b[31m', 
    WARN: '\x1b[33m',  
    INFO: '\x1b[36m',  
    DEBUG: '\x1b[90m', 
    RESET: '\x1b[0m',  
  };

  


  static getTimestamp() {
    return new Date().toISOString();
  }

  


  formatMessage(level, message, meta = '') {
    const timestamp = Logger.getTimestamp();
    const levelName = LEVEL_NAMES[level];
    const color = this.colors ? Logger.colors[levelName] : '';
    const reset = this.colors ? Logger.colors.RESET : '';

    return {
      formatted: `${color}[${timestamp}] [${levelName}]${reset} ${message}${meta}`,
      plaintext: `[${timestamp}] [${levelName}] ${message}${meta}`,
    };
  }

  


  writeToFile(plaintext) {
    if (!this.useFile) return;

    try {
      fs.appendFileSync(this.filename, plaintext + '\n', 'utf8');
    } catch (error) {
      console.error('Failed to write to log file:', error.message);
    }
  }

  


  log(level, message, meta = null) {
    if (level > this.minLevel) return;

    const meta_str = meta ? ` ${JSON.stringify(meta)}` : '';
    const { formatted, plaintext } = this.formatMessage(level, message, meta_str);

    
    console.log(formatted);

    
    this.writeToFile(plaintext);
  }

  


  error(message, meta = null) {
    this.log(LOG_LEVELS.ERROR, message, meta);
  }

  


  warn(message, meta = null) {
    this.log(LOG_LEVELS.WARN, message, meta);
  }

  


  info(message, meta = null) {
    this.log(LOG_LEVELS.INFO, message, meta);
  }

  


  debug(message, meta = null) {
    this.log(LOG_LEVELS.DEBUG, message, meta);
  }
}





let loggerInstance = null;




function getLogger(options = {}) {
  if (!loggerInstance) {
    loggerInstance = new Logger(options);
  }
  return loggerInstance;
}









const morganLogger = (req, res, next) => {
  const logger = getLogger();
  const startTime = Date.now();

  
  const originalEnd = res.end;
  res.end = function(...args) {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    const method = req.method;
    const path = req.originalUrl;

    const logMsg = `${method} ${path} - ${statusCode} (${duration}ms)`;
    
    if (statusCode >= 500) {
      logger.error(logMsg);
    } else if (statusCode >= 400) {
      logger.warn(logMsg);
    } else {
      logger.info(logMsg);
    }

    originalEnd.apply(res, args);
  };

  next();
};





module.exports = {
  Logger,
  getLogger,
  LOG_LEVELS,
  morganLogger,
  
  error: (msg, meta) => getLogger().error(msg, meta),
  warn: (msg, meta) => getLogger().warn(msg, meta),
  info: (msg, meta) => getLogger().info(msg, meta),
  debug: (msg, meta) => getLogger().debug(msg, meta),
};
