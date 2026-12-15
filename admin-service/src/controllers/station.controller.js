const asyncHandler = require("../utils/asyncHandler");
const { BadRequestError } = require("../utils/error");
const stationService = require("../services/station.service");

exports.createStation = asyncHandler(async (req, res) => {
  const { name, code, city, state } = req.body;
  if (
    typeof name !== "string" ||
    typeof code !== "string" ||
    typeof city !== "string" ||
    !name.trim() ||
    !code.trim() ||
    !city.trim()
  ) {
    throw new BadRequestError("Insufficient data: name, code, and city are required");
  }

  const normalizedState =
    typeof state === "string" && state.trim() ? state.trim() : null;

  const station = await stationService.createStation({
    code: code.trim().toUpperCase(),
    name: name.trim(),
    city: city.trim(),
    ...(normalizedState !== null ? { state: normalizedState } : {}),
  });

  return res.status(201).json({
    success: true,
    message: "Station Created",
    data: station,
  });
});