const express = require('express');
const { requireAuth } = require('../middlewares/auth.middleware');
const { ipRateLimit, endpointRateLimit, combinedRateLimit } = require('../middlewares/rateLimiting.middleware');
const { createProxy } = require('../services/proxy');
const { config } = require('../config');

const router = express.Router();

const userServiceProxy = createProxy('userService', config.SERVICES.USER_SERVICE_URL);

// public route
router.post('/users/auth/send-otp', userServiceProxy);
router.post('/useauthrs/auth/verify-otp', userServiceProxy);
router.post('/users/login', endpointRateLimit(100, 900000), userServiceProxy) // 100 req per 15 min
router.post('/users/auth/google-auth', endpointRateLimit(100, 900000), userServiceProxy) // 100 req per 15 min
router.post('/users/auth/refresh', endpointRateLimit(100, 900000), userServiceProxy) // 100 req per 15 min

// private route
router.get('/users/user/get-profile', requireAuth, combinedRateLimit(), userServiceProxy);


router.post('admins/stations/station', requireAuth, combinedRateLimit(), adminServiceProxy);
router.post(
  "admins/trains/train",
  requireAuth,
  combinedRateLimit(),
  adminServiceProxy,
);


// health route
router.get('/gateway/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: "Api Gateway is Healthy",
        timestamp: new Date().toString()
    })
})

module.exports = router;

