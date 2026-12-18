const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const { config } = require("./config");
const logger = require("./config/logger");

const { corsMiddleware } = require("./middlewares/cors.middleware");
const errorHandler = require("./middlewares/error.middleware");
const { reqLogger } = require("./middlewares/req.middleware");
const { internalAuth } = require("./middlewares/internalAuth.middleware");
const {
  requestContextMiddleware,
} = require("../../shared/utils/requestContext");

const stationRoutes = require("./routes/station.route");
const trainRoutes = require("./routes/train.route");
const scheduleRoutes = require("./routes/schedule.route");

const app = express();

app.use(helmet());
app.use(corsMiddleware);
app.use(requestContextMiddleware);
app.use(reqLogger);
app.use(cookieParser());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Hello from index.js of admin-service");
});

app.get("/health", (req, res) => {
  res.status(200).json({ message: "ok" });
});

app.use("/stations", internalAuth, stationRoutes);
app.use("/trains", internalAuth, trainRoutes);
app.use("/schedule", internalAuth, scheduleRoutes);

app.use(errorHandler);

const startServer = async () => {
  try {
    app.listen(config.PORT, (err) => {
      if (err) {
        logger.error("Failed to Start Service", err);
        process.exit(1);
      }
      logger.info(
        `${config.SERVICE_NAME} is running on http://localhost:${config.PORT}`,
      );
    });
  } catch (error) {
    logger.error("Failed to Start Service", error);
    process.exit(1);
  }
};

startServer();
