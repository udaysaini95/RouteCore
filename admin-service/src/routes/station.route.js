const express = require('express');

const { getUserContext } = require('../middlewares/getUserContext.middleware');
const { internalAuth } = require('../middlewares/internalAuth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  createStationSchema,
  listStationsQuerySchema,
} = require('../validators/admin.schema');
const {
  createStation,
  getAllStations,
  getStationById,
  getStationByIdInternal,
} = require('../controllers/station.controller');

const router = express.Router();

router.get(
    "/station/internal/:stationId",
    internalAuth,
    getStationByIdInternal,
);

router.get(
    "/station",
    getUserContext,
    validate(listStationsQuerySchema, "query"),
    getAllStations,
);
router.get("/station/:stationId", getUserContext, getStationById);
router.post(
  "/station",
  getUserContext,
  validate(createStationSchema),
  createStation,
);

module.exports = router;

