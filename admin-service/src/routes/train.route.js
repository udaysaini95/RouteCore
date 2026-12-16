const express = require("express");
const { getUserContext } = require("../middlewares/getUserContext.middleware");
const { createTrain, createRoute } = require("../controllers/train.controller");

const router = express.Router();

// TODO: Add train & seat management routes
router.post("/train", getUserContext, createTrain);
router.post("/route", getUserContext, createRoute);

module.exports = router;


