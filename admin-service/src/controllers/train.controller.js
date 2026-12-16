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

exports.createRoute = asyncHandler(async (req,res) => {
    const { trainId, stations } = req.body;

    if (!trainId || !stations)
    {
        throw new BadRequestError("Invalid Input")
    }
    if (stations.length < 2)
    {
        throw new BadRequestError("Minimum stations must be atleast 2")
    }

    const route = await trainService.createRoute({ trainId, stations });
    return res.status(200).json({
        success: true,
        message: "Route Created Successfully",
        data: route
    })
})

exports.getAllTrains = asyncHandler(async (req, res) => {
  const trains = await trainService.getAllTrains();
  return res.status(200).json({
    success: true,
    data: trains,
  });
});

exports.getTrainById = asyncHandler(async (req, res) => {
  const { trainId } = req.params;
  if (!trainId) {
    throw new BadRequestError("Train Id is missing");
  }
  const train = await trainService.getTrainById(trainId);
  return res.status(200).json({
    success: true,
    data: train,
  });
});



