const axios = require('axios');

class Logger {
  constructor(apiBaseUrl, authToken) {
    this.apiBaseUrl = apiBaseUrl;
    this.authToken = authToken;
    this.logEndpoint = `${apiBaseUrl}/evaluation-service/logs`;
  }

  async log(stack, level, packageName, message) {
    try {
      const payload = {
        stack,
        level,
        package: packageName,
        message,
      };

      const config = {
        headers: {
          Authorization: `Bearer ${this.authToken}`,
          'Content-Type': 'application/json',
        },
      };

      await axios.post(this.logEndpoint, payload, config);
    } catch (error) {
      console.error('Logging service error:', error.message);
    }
  }

  async info(packageName, message) {
    await this.log('backend', 'info', packageName, message);
  }

  async error(packageName, message) {
    await this.log('backend', 'error', packageName, message);
  }

  async warn(packageName, message) {
    await this.log('backend', 'warn', packageName, message);
  }

  async debug(packageName, message) {
    await this.log('backend', 'debug', packageName, message);
  }
}

module.exports = Logger;
