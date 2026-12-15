const asyncHandler = require('../utils/asyncHandler')
const { BadRequestError } = require('../utils/error')
const trainService = require('../services/train.service')
exports.createTrain = asyncHandler((async (req, res) => {
    const { trainName, trainNumber, coachName, seats } = req.body;
    if (!trainNumber || !trainName || !coachName || !seats)
    {
        throw new BadRequestError("Invalid Inputs")
    }

    if (!Array.isArray(seats) || seats.length === 0)
    {
        throw new BadRequestError("Atleast one seat must be there..")
    }

    const train = await trainService.createTrain({ trainNumber, trainName, coachName, seats });
    return res.status(200).json({
        success: true,
        message: "Train added successfully",
        data:train
    })
}))

