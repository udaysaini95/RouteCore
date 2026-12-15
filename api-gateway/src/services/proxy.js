const logger = require("../config/logger");
const { ServiceUnavailableError, GatewayTimeoutError } = require("../utils/error");
const axios = require("axios");
const { config } = require("../config")

// 1 implementing circuit breaker class
class CircuitBreaker {
  constructor(serviceName, threshold = config.CIRCUIT_BREAKER_THRESHOLD, timeout = config.CIRCUIT_BREAKER_TIMEOUT) {
    this.serviceName = serviceName;
    this.failureCount = 0;
    this.threshold = threshold;
    this.timeout = timeout;
    this.state = "CLOSED"; // closed,open,half-open
    this.nextAttempt = Date.now();
  }

  async execute(request) {
    if (this.state == "OPEN") {
      if (Date.now() < this.nextAttempt) {
        throw new ServiceUnavailableError(`Service ${this.serviceName} is temporarily Unavailable. Circuit Breaker is Open`)
      }

      // else try to close the circuit
      this.state = "HALF_OPEN";
      logger.info(`Circuit breaker HALF_OPEN for service ${this.serviceName}`);
    }
    try {
      const response = await request();
      this.onSuccess();
      return response;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  async onSuccess() {
    this.failureCount = 0;
    if (this.state == "HALF_OPEN") {
      this.state = "CLOSED";
      logger.info(`Circuit Breaker closed for service ${this.serviceName}`);
    }
  }

  async onFailure() {
    this.failureCount++;
    if (this.failureCount >= this.threshold) {
      this.state = "OPEN";
      this.nextAttempt = Date.now() + this.timeout;
      logger.info(`Circuit Breaker OPEN for ${this.serviceName}`);
    }
  }

  getState() {
    return {
      service: this.serviceName,
      state: this.state,
      failureCount: this.failureCount,
      nextAttempt: this.nextAttempt
    }
  }
}

// circuit breaker for each service
const circuitBreakers = {
  userService: new CircuitBreaker('user-service'),
  bookingService: new CircuitBreaker('booking-service'),
  searchService: new CircuitBreaker('search-service'),
  adminService: new CircuitBreaker('admin-service'),
}

// 2 Forwarding request to down streamservices
async function forwardRequest(serviceUrl, path, method, data, headers, circuitBreaker) {
  const url = `${serviceUrl}${path}`;

  const requestConfig = {
    method,
    url,
    timeout: config.SERVICE_TIMEOUT_MS,
    headers: {
      ...headers,
      host: undefined,
      "content-length": undefined,
    },

    // Important: Don't validate status, let service response through
    validateStatus: () => true,
    maxRedirects: 5,
  };

  if (method !== "GET" && method !== "DELETE" && data) {
    requestConfig.data = data;
  }

  if ((method === "GET" || method === "DELETE") && data) {
    requestConfig.params = data;
  }

  logger.debug(`Forwarding ${method} ${url}`, {
    headers: requestConfig.headers,
    hasData: !!data,
    timeout: config.SERVICE_TIMEOUT_MS,
  });

  try {
    const response = await circuitBreaker.execute(() => axios(requestConfig));

    logger.debug(`Response from ${url}:`, {
      status: response.status,
      statusText: response.statusText,
    });

    return {
      status: response.status,
      data: response.data,
      headers: response.headers,
    };
  } catch (err) {
    logger.error(`Error forwarding to ${serviceUrl}:`, {
      message: err.message,
      code: err.code,
      url: url,
      method: method,
      timeout: config.SERVICE_TIMEOUT_MS,
    });

    if (err.code === "ECONNABORTED" || err.code === "ETIMEDOUT") {
      throw new GatewayTimeoutError(
        `Request to ${serviceUrl} timed out after ${config.SERVICE_TIMEOUT_MS}ms`,
      );
    }

    if (err.code === "ECONNREFUSED") {
      throw new ServiceUnavailableError(
        `Cannot connect to ${serviceUrl}. Service may be down.`,
      );
    }
    if (err.response) {
      logger.error(`Service error from ${serviceUrl}:`, {
        status: err.response.status,
        data: err.response.data,
      });

      return {
        status: err.response.status,
        data: err.response.data,
        headers: err.response.headers,
      };
    }

    // Network error or service down
    logger.error(`Network error while calling ${serviceUrl}:`, err.message);
    throw new ServiceUnavailableError(
      `Service temporarily unavailable: ${err.message}`,
    );
  }
}


// 3 proxy middleware factory

function createProxy(serviceName, serviceUrl, options = {}) {
  const { pathPrefix = "/api/v1", useInternalKey = false } = options;
  const circuitBreaker = circuitBreakers[serviceName];

  if (!circuitBreaker) {
    throw new Error(`No Circuit Breaker found for service:${serviceName}`);
  }

  return async (req, res, next) => {
    try {
      const pathParts = req.path.split("/").filter(Boolean);
      const targetPath = pathParts.slice(1).join("/");
      const servicePath = `${pathPrefix}/${targetPath}`;

      const forwardHeaders = { ...req.headers };
      if (useInternalKey) {
        forwardHeaders["x-internal-service-key"] = config.INTERNAL_SERVICE_KEY;
      }

      const result = await forwardRequest(
        serviceUrl,
        servicePath + (req.url.includes("?") ? req.url.substring(req.url.indexOf("?")) : ""),
        req.method,
        req.body,
        forwardHeaders,
        circuitBreaker
      );

      const excludeHeaders = [
        "connection",
        "keep-alive",
        "transfer-encoding",
        "host",
      ];

      Object.keys(result.headers).forEach((key) => {
        if (!excludeHeaders.includes(key.toLowerCase())) {
          res.setHeader(key, result.headers[key]);
        }
      });
      res.status(result.status).json(result.data);
    } catch (error) {
      next(error);
    }
  };
}

function getCircuitBreakerStatus() {
  return Object.values(circuitBreakers).map((cb) => cb.getState());
}

module.exports = {
  createProxy,
  CircuitBreaker,
  circuitBreakers,
  getCircuitBreakerStatus,
};


