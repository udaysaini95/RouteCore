const express = require('express');
const { requireAuth } = require('../middlewares/auth.middleware');
const { ipRateLimit, endpointRateLimit, combinedRateLimit } = require('../middlewares/rateLimiting.middleware');
const { createProxy } = require('../services/proxy');
const { config } = require('../config');

const router = express.Router();

const userServiceProxy = createProxy('userService', config.SERVICES.USER_SERVICE_URL);
const searchServiceProxy = createProxy(
  'searchService',
  config.SERVICES.SEARCH_SERVICE_URL,
  { pathPrefix: '' }
);
const adminServiceProxy = createProxy(
  'adminService',
  config.SERVICES.ADMIN_SERVICE_URL,
  { pathPrefix: '', useInternalKey: true }
);
// public route
router.post('/users/auth/send-otp', userServiceProxy);
router.post('/users/auth/verify-otp', userServiceProxy);
router.post('/users/auth/login', endpointRateLimit(100, 900000), userServiceProxy) // 100 req per 15 min
router.post('/users/auth/google', endpointRateLimit(100, 900000), userServiceProxy) // 100 req per 15 min
router.get('/users/auth/refresh', endpointRateLimit(100, 900000), userServiceProxy) // 100 req per 15 min

// public search routes
router.get('/search/trains', ipRateLimit(), searchServiceProxy);
router.get('/search/autocomplete', ipRateLimit(), searchServiceProxy);
router.get('/search/debug/stations', ipRateLimit(), searchServiceProxy);
router.get('/search/debug/trains', ipRateLimit(), searchServiceProxy);

// private route
router.get('/users/user/get-profile', requireAuth, combinedRateLimit(), userServiceProxy);


router.post('/admins/stations/station', requireAuth, combinedRateLimit(), adminServiceProxy);
router.post(
  '/admins/trains/train',
  requireAuth,
  combinedRateLimit(),
  adminServiceProxy,
);
router.post(
  "/admins/trains/route",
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

