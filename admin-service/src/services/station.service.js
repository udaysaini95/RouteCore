const prisma = require("../config/prisma");
const { ConflictError } = require("../utils/error");
const logger = require("../config/logger");
const adminProducer = require("../kafka/producer/Admin.producer");

const createStation = async (data) => {
  const { code, name } = data;

  const existingStation = await prisma.station.findFirst({
    where: {
      OR: [{ code }, { name }],
    },
  });

  if (existingStation) {
    throw new ConflictError("Station already exists");
  }

  const station = await prisma.station.create({
    data,
  });

  logger.info("Station Created", { id: station.id, code: station.code });

  await adminProducer.publishStationCreated(station).catch((err) => {
    logger.error("Failed to publish station created event", {
      error: err.message,
    });
  });

  return station;
};

module.exports = { createStation };