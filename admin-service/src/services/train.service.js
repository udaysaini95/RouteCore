const prisma = require('../config/prisma');
const AdminProducer = require('../kafka/producer/Admin.producer');
const { ConflictError, BadRequestError } = require('../utils/error');
const logger = require('../config/logger')


const createTrain = async (data) => {
    const {trainName, trainNumber, coachName, seats} = data;
    const existing = await prisma.train.findUnique({
        where:{trainNumber}
    })

    if (existing)
    {
        throw new ConflictError("Train already exists");
    }

    const seatNumbers = seats.map((s) => s.seatNumber);
    if (new Set(seatNumbers).size !== seatNumbers.length)
    {
        throw new BadRequestError("Duplicate seat numbers found")
    }

    const train = await prisma.train.create({
        data: {
            trainNumber,
            trainName,
            coachName: coachName || 'AC',
            totalSeats: seats.length,
            seats: {
                create: seats.map((seat) => ({
                    seatNumber: seat.seatNumber,
                    seatType: seat.seatType,
                    price:seat.price,
                }))
            }
        },
        include: { seats: { orderBy: { seatNumber: 'asc' } } }
    })

    await AdminProducer.publishTrainCreated(train).catch((err) => {
        logger.error('Failed to publish train created event to kafka', { error: err.message });
    })

    return train;
}

module.exports = { createTrain };