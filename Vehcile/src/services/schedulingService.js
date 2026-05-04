const KnapsackSolver = require('../utils/knapsack');

class SchedulingService {
  constructor(logger) {
    this.logger = logger;
  }

  async scheduleVehicles(depots, vehicles) {
    try {
      await this.logger.info(
        'SchedulingService',
        `Starting scheduling for ${depots.length} depots with ${vehicles.length} vehicles`
      );

      const results = [];
      const errors = [];

      const sortedDepots = [...depots].sort((a, b) => a.id - b.id);

      for (const depot of sortedDepots) {
        try {
          const depotResult = await this.scheduleDepot(depot, vehicles);
          results.push(depotResult);
        } catch (error) {
          const errorMsg = `Error scheduling depot ${depot.id}: ${error.message}`;
          errors.push({ depotId: depot.id, error: error.message });
          await this.logger.error('SchedulingService', errorMsg);
          results.push({
            depotId: depot.id,
            totalDuration: 0,
            totalImpact: 0,
            selectedTasks: [],
            error: error.message,
          });
        }
      }

      await this.logger.info(
        'SchedulingService',
        `Scheduling completed for ${results.length} depots (${errors.length} errors)`
      );

      return results;
    } catch (error) {
      await this.logger.error(
        'SchedulingService',
        `Scheduling failed: ${error.message}`
      );
      throw error;
    }
  }

  async scheduleDepot(depot, vehicles) {
    try {
      const depotId = depot.id;
      const capacity = depot.mechanicHours;

      await this.logger.info(
        'SchedulingService',
        `Solving knapsack for depot ${depotId} with capacity ${capacity}`
      );

      const items = vehicles.map((vehicle) => ({
        id: vehicle.TaskID,
        weight: vehicle.Duration,
        value: vehicle.Impact,
      }));

      const solution = KnapsackSolver.solve(items, capacity);

      await this.logger.info(
        'SchedulingService',
        `Knapsack solved for depot ${depotId}: ${solution.selectedIds.length} tasks selected, total impact ${solution.totalValue}`
      );

      return {
        depotId,
        totalDuration: solution.totalWeight,
        totalImpact: solution.totalValue,
        selectedTasks: solution.selectedIds,
      };
    } catch (error) {
      await this.logger.error(
        'SchedulingService',
        `Depot scheduling error: ${error.message}`
      );
      throw error;
    }
  }
}

module.exports = SchedulingService;
