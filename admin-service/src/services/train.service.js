const prisma = require("../config/prisma");
const AdminProducer = require("../kafka/producer/Admin.producer");
const {
    ConflictError,
    BadRequestError,
    NotFoundError,
} = require("../utils/error");
const logger = require("../config/logger");

const createTrain = async (data) => {
    const { trainName, trainNumber, coachName, seats } = data;
    const existing = await prisma.train.findUnique({
        where: { trainNumber },
    });

    if (existing) {
        throw new ConflictError("Train already exists");
    }

    const seatNumbers = seats.map((s) => s.seatNumber);
    if (new Set(seatNumbers).size !== seatNumbers.length) {
        throw new BadRequestError("Duplicate seat numbers found");
    }

    const train = await prisma.train.create({
        data: {
            trainNumber,
            trainName,
            coachName: coachName || "AC",
            totalSeats: seats.length,
            seats: {
                create: seats.map((seat) => ({
                    seatNumber: seat.seatNumber,
                    seatType: seat.seatType,
                    price: seat.price,
                })),
            },
        },
        include: { seats: { orderBy: { seatNumber: "asc" } } },
    });

    await AdminProducer.publishTrainCreated(train).catch((err) => {
        logger.error("Failed to publish train created event to kafka", {
            error: err.message,
        });
    });

    return train;
};

const createRoute = async (data) => {
    const { trainId, stations } = data;

    // first find if train exist or not
    const train = await prisma.train.findUnique({
        where: { id: trainId },
    });

    if (!train) {
        throw new NotFoundError("Train Doesnt Exist");
    }

    const existingRoute = await prisma.route.findUnique({
        where: { trainId },
    });

    if (existingRoute) {
        throw new ConflictError("Route Already Exists");
    }
    // const uniqueStationIds = [...new Set(allStations)];

    const allStations = stations.map((s) => s.stationId);
    if (new Set(allStations).size !== stations.length) {
        throw new BadRequestError("Duplicate Stations found");
    }

    const foundStations = await prisma.station.findMany({
        where: { id: { in: allStations } },
    });

    if (foundStations.length !== allStations.length) {
        throw new NotFoundError("One or More Stations Not Found");
    }

    const sortedStations = [...stations].sort(
        (a, b) => a.sequenceNumber - b.sequenceNumber,
    );

    for (let i = 0; i < sortedStations.length; i++) {
        const currentStation = sortedStations[i];
        if (
            !Number.isInteger(currentStation.sequenceNumber) ||
            currentStation.sequenceNumber !== i + 1
        ) {
            throw new BadRequestError("Invalid Sequence Number");
        }

        if (
            i > 0 &&
            (currentStation.distanceFromOrigin ?? 0) <
            (sortedStations[i - 1].distanceFromOrigin ?? 0)
        ) {
            throw new BadRequestError(
                "Distance from origin cannot decrease along the route",
            );
        }
    }

    const route = await prisma.route.create({
        data: {
            trainId,
            routeStations: {
                create: sortedStations.map((s) => ({
                    stationId: s.stationId,
                    sequenceNumber: s.sequenceNumber,
                    arrivalTime: s.arrivalTime ?? null,
                    departureTime: s.departureTime ?? null,
                    distanceFromOrigin: s.distanceFromOrigin ?? 0,
                })),
            },
        },
        include: {
            train: {
                include: {
                    seats: { orderBy: { seatNumber: "asc" } },
                },
            },
            routeStations: {
                orderBy: { sequenceNumber: "asc" },
                include: { station: true },
            },
        },
    });

    await AdminProducer.publishRouteCreated(route).catch((err) => {
        logger.error("Failed to publish route created event to kafka", {
            error: err.message,
        });
    });
    return route;
};
const getAllTrains = async () => {
    return prisma.train.findMany({
        include: {
            seats: { orderBy: { seatNumber: "asc" } },
            route: {
                include: {
                    routeStations: {
                        include: { station: true },
                        orderBy: { sequenceNumber: "asc" },
                    },
                },
            },
        },
        orderBy: { trainNumber: "asc" },
    });
};

const getTrainById = async (id) => {
    const train = await prisma.train.findUnique({
        where: { id },
        include: {
            seats: { orderBy: { seatNumber: "asc" } },
            route: {
                include: {
                    routeStations: {
                        include: { station: true },
                        orderBy: { sequenceNumber: "asc" },
                    },
                },
            },
        },
    });
    if (!train) throw new NotFoundError("Train not found");
    return train;
};
module.exports = { createTrain, createRoute, getAllTrains, getTrainById };