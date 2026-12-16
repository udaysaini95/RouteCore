const { z } = require("zod");

const createStationSchema = z.object({
  name: z.string().trim().min(1, "Station name is required"),
  code: z
    .string()
    .trim()
    .min(2, "Station code must be at least 2 characters")
    .max(10, "Station code must be at most 10 characters")
    .transform((v) => v.toUpperCase()),
  city: z.string().trim().min(1, "City is required"),
  state: z.string().trim().min(1).nullable().optional(),
});

const listStationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().optional(),
});

const seatSchema = z.object({
  seatNumber: z.number().int().positive("seatNumber must be a positive integer"),
  seatType: z.enum(["LOWER", "MIDDLE", "UPPER", "SIDE_LOWER", "SIDE_UPPER"]),
  price: z.number().nonnegative("price must be non-negative"),
});

const createTrainSchema = z.object({
  trainNumber: z.string().trim().min(1, "trainNumber is required"),
  trainName: z.string().trim().min(1, "trainName is required"),
  coachName: z.string().trim().min(1).default("AC"),
  seats: z.array(seatSchema).min(1, "Atleast one seat must be there.."),
});

const routeStationSchema = z.object({
  stationId: z.string().uuid("stationId must be a valid UUID"),
  sequenceNumber: z.number().int().min(1, "sequenceNumber must be >= 1"),
  arrivalTime: z.string().trim().nullable().optional(),
  departureTime: z.string().trim().nullable().optional(),
  distanceFromOrigin: z.number().min(0).default(0),
});

const createRouteSchema = z.object({
  trainId: z.string().uuid("trainId must be a valid UUID"),
  stations: z
    .array(routeStationSchema)
    .min(2, "Minimum stations must be atleast 2"),
});

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const createScheduleSchema = z.object({
  trainId: z.string().uuid("trainId must be a valid UUID"),
  departureDate: z
    .string()
    .regex(dateRegex, "Invalid departure date format. Use YYYY-MM-DD"),
});

const listSchedulesQuerySchema = z.object({
  trainId: z.string().uuid("trainId must be a valid UUID").optional(),
  status: z.enum(["ACTIVE", "CANCELLED"]).optional(),
  date: z
    .string()
    .regex(dateRegex, "Invalid date format. Use YYYY-MM-DD")
    .optional(),
});

module.exports = {
  createStationSchema,
  listStationsQuerySchema,
  createTrainSchema,
  createRouteSchema,
  createScheduleSchema,
  listSchedulesQuerySchema,
};
