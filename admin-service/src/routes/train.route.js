const express = require("express");
const { getUserContext } = require("../middlewares/getUserContext.middleware");
const { validate } = require("../middlewares/validate.middleware");
const {
  createTrainSchema,
  createRouteSchema,
} = require("../validators/admin.schema");
const {
  createTrain,
  createRoute,
  getAllTrains,
  getTrainById,
} = require("../controllers/train.controller");

const router = express.Router();

// TODO: Add train & seat management routes
router.post("/train", getUserContext, validate(createTrainSchema), createTrain);
router.get("/train", getUserContext, getAllTrains);
router.get("/train/:trainId", getUserContext, getTrainById);
router.post("/route", getUserContext, validate(createRouteSchema), createRoute);

module.exports = router;


