class SchedulingController {
  constructor(apiService, schedulingService, logger) {
    this.apiService = apiService;
    this.schedulingService = schedulingService;
    this.logger = logger;
  }

  async scheduleVehicles(req, res) {
    try {
      await this.logger.info(
        'SchedulingController',
        'Vehicle scheduling request started'
      );

      const { depots, vehicles } = await this.apiService.fetchAllData();

      if (!depots || depots.length === 0) {
        await this.logger.warn(
          'SchedulingController',
          'No depots found in API response'
        );
        return res.status(400).json({
          error: 'No depots available',
          results: [],
        });
      }

      if (!vehicles || vehicles.length === 0) {
        await this.logger.warn(
          'SchedulingController',
          'No vehicles found in API response'
        );
        return res.status(400).json({
          error: 'No vehicles available',
          results: [],
        });
      }

      const results = await this.schedulingService.scheduleVehicles(
        depots,
        vehicles
      );

      await this.logger.info(
        'SchedulingController',
        `Successfully scheduled vehicles for ${results.length} depots`
      );

      return res.status(200).json({
        results,
      });
    } catch (error) {
      await this.logger.error(
        'SchedulingController',
        `Scheduling request failed: ${error.message}`
      );

      return res.status(500).json({
        error: 'Internal server error',
        message: error.message,
        results: [],
      });
    }
  }
}

module.exports = SchedulingController;
