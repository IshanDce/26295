const express = require('express');

function createSchedulingRoutes(schedulingController) {
  const router = express.Router();

  router.get('/vehicle-scheduling', (req, res) => {
    schedulingController.scheduleVehicles(req, res);
  });

  return router;
}

module.exports = createSchedulingRoutes;
