const { AsyncLocalStorage } = require("async_hooks");
const crypto = require("crypto");

const storage = new AsyncLocalStorage();

/**
 * Attaches a per-request correlation ID to AsyncLocalStorage and response headers.
 */
function requestContextMiddleware(req, res, next) {
  const correlationId =
    req.headers["x-correlation-id"] || crypto.randomUUID();
  res.setHeader("x-correlation-id", correlationId);
  storage.run({ correlationId }, next);
}

function getCorrelationId() {
  return storage.getStore()?.correlationId;
}

/**
 * Builds Kafka message headers carrying the active correlation ID if present.
 */
function kafkaHeaders() {
  const correlationId = getCorrelationId();
  return correlationId ? { "x-correlation-id": correlationId } : {};
}

module.exports = {
  requestContextMiddleware,
  getCorrelationId,
  kafkaHeaders,
};
