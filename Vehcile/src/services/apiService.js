const axios = require('axios');
const Logger = require('../utils/logger');

class ApiService {
  constructor(apiBaseUrl, authToken, logger) {
    this.apiBaseUrl = apiBaseUrl;
    this.authToken = authToken;
    this.logger = logger;
  }

  async fetchDepots() {
    try {
      await this.logger.info('ApiService', 'Starting depot data fetch');

      const url = `${this.apiBaseUrl}/evaluation-service/depots`;
      const config = {
        headers: {
          Authorization: `Bearer ${this.authToken}`,
        },
      };

      const response = await axios.get(url, config);
      const rawDepots = response.data.depots || [];
      const depots = rawDepots.map(depot => ({
        id: depot.ID,
        mechanicHours: depot.MechanicHours,
      }));

      await this.logger.info(
        'ApiService',
        `Successfully fetched ${depots.length} depots`
      );

      return depots;
    } catch (error) {
      const errorMessage = `Failed to fetch depots: ${error.message}`;
      await this.logger.error('ApiService', errorMessage);
      throw new Error(errorMessage);
    }
  }

  async fetchVehicles() {
    try {
      await this.logger.info('ApiService', 'Starting vehicle data fetch');

      const url = `${this.apiBaseUrl}/evaluation-service/vehicles`;
      const config = {
        headers: {
          Authorization: `Bearer ${this.authToken}`,
        },
      };

      const response = await axios.get(url, config);
      const vehicles = response.data.vehicles || [];

      vehicles.sort((a, b) => a.TaskID.localeCompare(b.TaskID));

      await this.logger.info(
        'ApiService',
        `Successfully fetched ${vehicles.length} vehicles`
      );

      return vehicles;
    } catch (error) {
      const errorMessage = `Failed to fetch vehicles: ${error.message}`;
      await this.logger.error('ApiService', errorMessage);
      throw new Error(errorMessage);
    }
  }

  async fetchAllData() {
    try {
      const [depots, vehicles] = await Promise.all([
        this.fetchDepots(),
        this.fetchVehicles(),
      ]);

      return { depots, vehicles };
    } catch (error) {
      await this.logger.error('ApiService', `Data fetch failed: ${error.message}`);
      throw error;
    }
  }
}

module.exports = ApiService;
